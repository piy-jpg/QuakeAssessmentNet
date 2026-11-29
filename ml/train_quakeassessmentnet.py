#!/usr/bin/env python3
"""
QuakeAssessmentNet - Model D: Proposed QuakeAssessmentNet Training Script
Integrates Teacher-Student EMA Consistency Regularization with Confidence-Masked Pseudo-Labeling.
"""

import argparse
import json
import random
from pathlib import Path
import numpy as np
import torch
import torch.nn as nn

from ml.src.models.resnet import build_model
from ml.src.data.dataset import load_dataset_splits
from ml.src.semi_supervised.quakeassessmentnet import QuakeAssessmentNetModel
from ml.src.training.trainer import UnifiedTrainer
from ml.src.evaluation.metrics import plot_confusion_matrix, plot_roc_curve


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Train Proposed QuakeAssessmentNet Model")
    parser.add_argument("--dataset", type=str, default="sdnet", help="Dataset name")
    parser.add_argument("--labeled_fraction", type=str, default="10%", help="Labeled fraction e.g. 5%, 10%, 20%")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--epochs", type=int, default=10, help="Maximum training epochs")
    parser.add_argument("--lr", type=float, default=2e-4, help="Learning rate")
    parser.add_argument("--confidence_threshold", type=float, default=0.90, help="Confidence threshold tau")
    parser.add_argument("--consistency_weight", type=float, default=2.0, help="Consistency loss weight")
    parser.add_argument("--pseudo_weight", type=float, default=0.75, help="Pseudo-label loss weight")
    parser.add_argument("--ema_decay", type=float, default=0.999, help="Teacher EMA decay rate")
    parser.add_argument("--rampup_epochs", type=int, default=5, help="Consistency & pseudo rampup epochs")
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
    print(f"QuakeAssessmentNet - Model D: Proposed QuakeAssessmentNet")
    print(f"Dataset: {args.dataset.upper()} | Labeled Fraction: {frac_key}")
    print(f"Threshold tau: {args.confidence_threshold} | Consistency W: {args.consistency_weight} | Pseudo W: {args.pseudo_weight}")
    print(f"EMA Decay: {args.ema_decay} | Device: {device} | Batch: {args.batch_size} | Epochs: {args.epochs}")
    print(f"==================================================")

    output_dir = Path(args.output_dir) if args.output_dir else (
        Path(__file__).resolve().parent / "experiments" / f"quakeassessmentnet_{frac_key}"
    )
    output_dir.mkdir(parents=True, exist_ok=True)

    loaders = load_dataset_splits(
        labeled_fraction=frac_key,
        image_size=args.image_size,
        batch_size=args.batch_size,
        num_workers=args.num_workers,
    )

    student = build_model(num_classes=1, pretrained=True, dropout_rate=0.3, device=device)
    teacher = build_model(num_classes=1, pretrained=True, dropout_rate=0.0, device=device)

    pos_weight = torch.tensor([4.0], device=device)
    q_model = QuakeAssessmentNetModel(
        student_model=student,
        teacher_model=teacher,
        ema_decay=args.ema_decay,
        confidence_threshold=args.confidence_threshold,
        consistency_weight=args.consistency_weight,
        pseudo_weight=args.pseudo_weight,
        rampup_epochs=args.rampup_epochs,
        pos_weight=pos_weight,
    )

    trainer = UnifiedTrainer(
        model=student,
        model_name=f"QuakeAssessmentNet_{frac_key}",
        device=device,
        output_dir=output_dir,
        learning_rate=args.lr,
        max_epochs=args.epochs,
        patience=4,
        pos_weight=4.0,
    )

    global_step = 0

    def train_step_fn(epoch: int):
        nonlocal global_step
        student.train()
        teacher.eval()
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

            un_weak = None
            un_strong = None
            if unlabeled_iter is not None:
                try:
                    u_batch = next(unlabeled_iter)
                except StopIteration:
                    unlabeled_iter = iter(loaders["unlabeled_loader"])
                    u_batch = next(unlabeled_iter)
                un_weak = u_batch["image_weak"].to(device)
                un_strong = u_batch["image_strong"].to(device)

            trainer.optimizer.zero_grad()
            step_loss, step_metrics = q_model.compute_step_loss(
                labeled_images=images_l,
                labeled_targets=labels_l,
                unlabeled_weak=un_weak,
                unlabeled_strong=un_strong,
                current_epoch=epoch,
            )

            step_loss.backward()
            nn.utils.clip_grad_norm_(student.parameters(), max_norm=5.0)
            trainer.optimizer.step()

            # EMA update teacher
            global_step += 1
            q_model.update_teacher(global_step)

            total_loss += step_loss.item()
            total_accepted += step_metrics["accepted_pseudo_labels"]

        return total_loss / max(1, n_batches), total_accepted

    # Validate using the EMA Teacher
    results = trainer.run_training_loop(
        train_step_fn=train_step_fn,
        val_loader=loaders["val_loader"],
        inference_model=teacher,
    )

    # Save best Teacher checkpoint
    teacher_state = {
        "model_name": f"QuakeAssessmentNet_{frac_key}",
        "state_dict": teacher.state_dict(),
        "student_state_dict": student.state_dict(),
        "best_val_f1": trainer.best_val_f1,
        "best_epoch": trainer.best_epoch,
        "history": trainer.history,
        "config": vars(args),
    }
    torch.save(teacher_state, output_dir / "checkpoints" / "best_model.pt")

    print("\nEvaluating best QuakeAssessmentNet model on held-out test split...")
    test_loss, test_metrics = trainer.evaluate(loaders["test_loader"], inference_model=teacher)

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
        title=f"QuakeAssessmentNet ({frac_key}) Test Confusion Matrix",
    )

    print(f"QuakeAssessmentNet training complete. Artifacts saved in: {output_dir}")
    return test_metrics


if __name__ == "__main__":
    main()
