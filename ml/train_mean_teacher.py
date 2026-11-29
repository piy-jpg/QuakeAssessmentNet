#!/usr/bin/env python3
"""
QuakeAssessmentNet - Model C: Mean Teacher Training Script
Implements Student-Teacher EMA architecture with perturbation consistency regularization.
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
from ml.src.semi_supervised.mean_teacher import MeanTeacher
from ml.src.training.trainer import UnifiedTrainer
from ml.src.evaluation.metrics import plot_confusion_matrix


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Train Mean Teacher Model")
    parser.add_argument("--dataset", type=str, default="sdnet", help="Dataset name")
    parser.add_argument("--labeled_fraction", type=str, default="10%", help="Labeled fraction e.g. 5%, 10%, 20%")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--epochs", type=int, default=10, help="Maximum training epochs")
    parser.add_argument("--lr", type=float, default=2e-4, help="Learning rate")
    parser.add_argument("--ema_decay", type=float, default=0.999, help="Teacher EMA decay")
    parser.add_argument("--consistency_weight", type=float, default=2.0, help="Max consistency weight")
    parser.add_argument("--rampup_epochs", type=int, default=5, help="Rampup duration for consistency loss")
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
    print(f"QuakeAssessmentNet - Model C: Mean Teacher")
    print(f"Dataset: {args.dataset.upper()} | Labeled Fraction: {frac_key}")
    print(f"EMA Decay: {args.ema_decay} | Consistency Weight: {args.consistency_weight}")
    print(f"Device: {device} | Batch Size: {args.batch_size} | Epochs: {args.epochs}")
    print(f"==================================================")

    output_dir = Path(args.output_dir) if args.output_dir else (
        Path(__file__).resolve().parent / "experiments" / f"mean_teacher_{frac_key}"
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

    mean_teacher = MeanTeacher(
        student_model=student,
        teacher_model=teacher,
        ema_decay=args.ema_decay,
        consistency_weight=args.consistency_weight,
        rampup_epochs=args.rampup_epochs,
    )

    pos_weight = 4.0
    trainer = UnifiedTrainer(
        model=student,
        model_name=f"Mean_Teacher_{frac_key}",
        device=device,
        output_dir=output_dir,
        learning_rate=args.lr,
        max_epochs=args.epochs,
        patience=4,
        pos_weight=pos_weight,
    )

    global_step = 0

    def train_step_fn(epoch: int):
        nonlocal global_step
        student.train()
        teacher.eval()
        total_loss = 0.0

        labeled_iter = iter(loaders["labeled_loader"])
        unlabeled_iter = iter(loaders["unlabeled_loader"]) if loaders["unlabeled_loader"] else None
        n_batches = len(loaders["labeled_loader"])

        w_cons = mean_teacher.get_consistency_weight(epoch)

        for _ in range(n_batches):
            try:
                l_batch = next(labeled_iter)
            except StopIteration:
                labeled_iter = iter(loaders["labeled_loader"])
                l_batch = next(labeled_iter)

            images_l = l_batch["image"].to(device)
            labels_l = l_batch["label"].to(device)

            trainer.optimizer.zero_grad()
            logits_l = student(images_l)
            loss_sup = trainer.criterion(logits_l, labels_l)

            loss_cons = torch.tensor(0.0, device=device)
            if unlabeled_iter is not None:
                try:
                    u_batch = next(unlabeled_iter)
                except StopIteration:
                    unlabeled_iter = iter(loaders["unlabeled_loader"])
                    u_batch = next(unlabeled_iter)

                img_weak = u_batch["image_weak"].to(device)
                img_strong = u_batch["image_strong"].to(device)

                with torch.no_grad():
                    teacher_logits = teacher(img_weak)
                student_logits = student(img_strong)

                loss_cons = mean_teacher.compute_consistency_loss(student_logits, teacher_logits)

            loss = loss_sup + (w_cons * loss_cons)
            loss.backward()
            nn.utils.clip_grad_norm_(student.parameters(), max_norm=5.0)
            trainer.optimizer.step()

            # EMA update teacher
            global_step += 1
            mean_teacher.update_teacher(global_step)

            total_loss += loss.item()

        return total_loss / max(1, n_batches), 0

    # Validate using the EMA Teacher network
    results = trainer.run_training_loop(
        train_step_fn=train_step_fn,
        val_loader=loaders["val_loader"],
        inference_model=teacher,
    )

    # Save teacher model checkpoint as best
    teacher_state = {
        "model_name": f"Mean_Teacher_{frac_key}",
        "state_dict": teacher.state_dict(),
        "student_state_dict": student.state_dict(),
        "best_val_f1": trainer.best_val_f1,
        "best_epoch": trainer.best_epoch,
        "history": trainer.history,
    }
    torch.save(teacher_state, output_dir / "checkpoints" / "best_model.pt")

    print("\nEvaluating best Mean Teacher model on held-out test split...")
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
        title=f"Mean Teacher ({frac_key}) Test Confusion Matrix",
    )

    print(f"Mean Teacher training complete. Artifacts saved in: {output_dir}")
    return test_metrics


if __name__ == "__main__":
    main()
