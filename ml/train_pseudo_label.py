#!/usr/bin/env python3
"""
QuakeAssessmentNet - Model B: Pseudo-Labeling Training Script
Trains on labeled data and iteratively incorporates high-confidence predictions on unlabeled data.
"""

import argparse
import json
import random
from pathlib import Path
import numpy as np
import torch
import torch.nn as nn
from torch.optim import AdamW, lr_scheduler

from ml.src.models.resnet import build_model
from ml.src.data.dataset import load_dataset_splits
from ml.src.semi_supervised.pseudo_label import PseudoLabeler
from ml.src.training.trainer import UnifiedTrainer
from ml.src.evaluation.metrics import plot_confusion_matrix


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Train Pseudo-Labeling Model")
    parser.add_argument("--dataset", type=str, default="sdnet", help="Dataset name")
    parser.add_argument("--labeled_fraction", type=str, default="10%", help="Labeled fraction e.g. 5%, 10%, 20%")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--epochs", type=int, default=10, help="Maximum training epochs")
    parser.add_argument("--lr", type=float, default=2e-4, help="Learning rate")
    parser.add_argument("--confidence_threshold", type=float, default=0.90, help="Confidence threshold tau")
    parser.add_argument("--pseudo_weight", type=float, default=0.5, help="Loss weight for pseudo-labels")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    parser.add_argument("--device", type=str, default=None, help="Device")
    parser.add_argument("--image_size", type=int, default=224, help="Image size")
    parser.add_argument("--output_dir", type=str, default=None, help="Output directory")
    parser.add_argument("--num_workers", type=int, default=0, help="DataLoader workers")
    return parser.parse_args()


def format_fraction(frac_str: str) -> str:
    if frac_str.endswith("%"):
        return frac_str
    try:
        val = float(frac_str)
        if val <= 1.0:
            return f"{int(round(val * 100))}%"
        return f"{int(round(val))}%"
    except Exception:
        return frac_str


def main():
    args = parse_args()
    frac_key = format_fraction(args.labeled_fraction)

    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    device = torch.device(args.device) if args.device else get_default_device()
    print(f"==================================================")
    print(f"QuakeAssessmentNet - Model B: Pseudo-Labeling")
    print(f"Dataset: {args.dataset.upper()} | Labeled Fraction: {frac_key}")
    print(f"Threshold tau: {args.confidence_threshold} | Pseudo Weight: {args.pseudo_weight}")
    print(f"Device: {device} | Batch Size: {args.batch_size} | Epochs: {args.epochs}")
    print(f"==================================================")

    output_dir = Path(args.output_dir) if args.output_dir else (
        Path(__file__).resolve().parent / "experiments" / f"pseudo_label_{frac_key}"
    )
    output_dir.mkdir(parents=True, exist_ok=True)

    loaders = load_dataset_splits(
        labeled_fraction=frac_key,
        image_size=args.image_size,
        batch_size=args.batch_size,
        num_workers=args.num_workers,
    )
    print(f"Labeled: {loaders['labeled_count']} | Unlabeled: {loaders['unlabeled_count']}")

    model = build_model(num_classes=1, pretrained=True, dropout_rate=0.3, device=device)
    pseudo_labeler = PseudoLabeler(
        confidence_threshold=args.confidence_threshold,
        loss_weight=args.pseudo_weight,
    )

    pos_weight = 4.0
    trainer = UnifiedTrainer(
        model=model,
        model_name=f"Pseudo_Labeling_{frac_key}",
        device=device,
        output_dir=output_dir,
        learning_rate=args.lr,
        max_epochs=args.epochs,
        patience=4,
        pos_weight=pos_weight,
    )

    def train_step_fn(epoch: int):
        model.train()
        total_loss = 0.0
        total_accepted = 0
        labeled_iter = iter(loaders["labeled_loader"])
        unlabeled_iter = iter(loaders["unlabeled_loader"]) if loaders["unlabeled_loader"] else None

        n_batches = len(loaders["labeled_loader"])
        for _ in range(n_batches):
            try:
                l_batch = next(labeled_iter)
            except StopIteration:
                labeled_iter = iter(loaders["labeled_loader"])
                l_batch = next(labeled_iter)

            images_l = l_batch["image"].to(device)
            labels_l = l_batch["label"].to(device)

            trainer.optimizer.zero_grad()

            # Supervised loss
            logits_l = model(images_l)
            loss_sup = trainer.criterion(logits_l, labels_l)

            # Pseudo-label loss on unlabeled images
            loss_pseudo = torch.tensor(0.0, device=device)
            if unlabeled_iter is not None:
                try:
                    u_batch = next(unlabeled_iter)
                except StopIteration:
                    unlabeled_iter = iter(loaders["unlabeled_loader"])
                    u_batch = next(unlabeled_iter)

                images_u = u_batch["image_weak"].to(device) if "image_weak" in u_batch else u_batch["image"].to(device)
                logits_u = model(images_u)
                loss_pseudo, pstats = pseudo_labeler.compute_loss(logits_u)
                total_accepted += pstats["batch_accepted"]

            loss = loss_sup + loss_pseudo
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), max_norm=5.0)
            trainer.optimizer.step()

            total_loss += loss.item()

        return total_loss / max(1, n_batches), total_accepted

    results = trainer.run_training_loop(
        train_step_fn=train_step_fn,
        val_loader=loaders["val_loader"],
    )

    print("\nEvaluating best Pseudo-Labeling checkpoint on held-out test split...")
    best_checkpoint = torch.load(output_dir / "checkpoints" / "best_model.pt", map_location=device)
    model.load_state_dict(best_checkpoint["state_dict"])
    test_loss, test_metrics = trainer.evaluate(loaders["test_loader"])

    print(f"--- TEST SET EVALUATION ({frac_key}) ---")
    print(f"Test Accuracy : {test_metrics['accuracy']:.4f}")
    print(f"Test F1 Score : {test_metrics['f1']:.4f}")
    print(f"Test Precision: {test_metrics['precision']:.4f}")
    print(f"Test Recall   : {test_metrics['recall']:.4f}")
    print(f"Test ROC-AUC  : {test_metrics['roc_auc']:.4f}")

    with open(output_dir / "test_metrics.json", "w") as f:
        json.dump(test_metrics, f, indent=2)

    plot_confusion_matrix(
        test_metrics["confusion_matrix"],
        output_dir / "test_confusion_matrix.png",
        title=f"Pseudo-Labeling ({frac_key}) Test Confusion Matrix",
    )

    print(f"Pseudo-Labeling training complete. Artifacts saved in: {output_dir}")
    return test_metrics


if __name__ == "__main__":
    main()
