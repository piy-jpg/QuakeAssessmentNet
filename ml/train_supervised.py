#!/usr/bin/env python3
"""
QuakeAssessmentNet - Model A: Supervised ResNet-18 Baseline Training Script
"""

import argparse
import json
import os
import random
from pathlib import Path
import numpy as np
import torch

from ml.src.models.resnet import build_model
from ml.src.data.dataset import load_dataset_splits
from ml.src.training.trainer import UnifiedTrainer
from ml.src.evaluation.metrics import plot_confusion_matrix, plot_roc_curve


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Train Supervised ResNet-18 Baseline")
    parser.add_argument("--dataset", type=str, default="sdnet", help="Dataset name")
    parser.add_argument("--labeled_fraction", type=str, default="10%", help="e.g. 5%, 10%, 20%, 100% or 0.10")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--epochs", type=int, default=10, help="Maximum training epochs")
    parser.add_argument("--lr", type=float, default=2e-4, help="Learning rate")
    parser.add_argument("--weight_decay", type=float, default=1e-4, help="Weight decay")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    parser.add_argument("--device", type=str, default=None, help="Device: cuda, mps, or cpu")
    parser.add_argument("--image_size", type=int, default=224, help="Input image dimension")
    parser.add_argument("--output_dir", type=str, default=None, help="Output directory")
    parser.add_argument("--num_workers", type=int, default=0, help="DataLoader worker processes")
    parser.add_argument("--pilot", action="store_true", help="Run quick pilot verification mode (fewer steps)")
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

    # Set seeds for reproducibility
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    device = torch.device(args.device) if args.device else get_default_device()
    print(f"==================================================")
    print(f"QuakeAssessmentNet - Model A: Supervised Baseline")
    print(f"Dataset: {args.dataset.upper()} | Labeled Fraction: {frac_key}")
    print(f"Device: {device} | Batch Size: {args.batch_size} | Epochs: {args.epochs}")
    print(f"==================================================")

    output_dir = Path(args.output_dir) if args.output_dir else (
        Path(__file__).resolve().parent / "experiments" / f"supervised_{frac_key}"
    )
    output_dir.mkdir(parents=True, exist_ok=True)

    # Load dataset splits
    loaders = load_dataset_splits(
        labeled_fraction=frac_key,
        image_size=args.image_size,
        batch_size=args.batch_size,
        num_workers=args.num_workers,
    )
    print(f"Labeled training samples: {loaders['labeled_count']}")
    print(f"Validation samples: {loaders['val_count']}, Test samples: {loaders['test_count']}")

    # Build model
    model = build_model(num_classes=1, pretrained=True, dropout_rate=0.3, device=device)

    # Pos weight for class imbalance (~15% cracked vs ~85% uncracked => ~5.6 ratio)
    pos_weight = 4.0

    trainer = UnifiedTrainer(
        model=model,
        model_name=f"Supervised_Baseline_{frac_key}",
        device=device,
        output_dir=output_dir,
        learning_rate=args.lr,
        weight_decay=args.weight_decay,
        max_epochs=args.epochs,
        patience=4,
        pos_weight=pos_weight,
    )

    def train_step_fn(epoch: int):
        train_loss = trainer.train_epoch_supervised(loaders["labeled_loader"])
        return train_loss, 0

    results = trainer.run_training_loop(
        train_step_fn=train_step_fn,
        val_loader=loaders["val_loader"],
    )

    # Load best checkpoint and evaluate on Test Split
    print("\nEvaluating best checkpoint on held-out test split...")
    best_checkpoint = torch.load(output_dir / "checkpoints" / "best_model.pt", map_location=device)
    model.load_state_dict(best_checkpoint["state_dict"])
    test_loss, test_metrics = trainer.evaluate(loaders["test_loader"])

    print(f"--- TEST SET EVALUATION ({frac_key}) ---")
    print(f"Test Accuracy : {test_metrics['accuracy']:.4f}")
    print(f"Test F1 Score : {test_metrics['f1']:.4f}")
    print(f"Test Precision: {test_metrics['precision']:.4f}")
    print(f"Test Recall   : {test_metrics['recall']:.4f}")
    print(f"Test ROC-AUC  : {test_metrics['roc_auc']:.4f}")
    print(f"Test PR-AUC   : {test_metrics['pr_auc']:.4f}")
    print(f"Confusion Matrix: {test_metrics['confusion_matrix']}")

    # Save test metrics
    with open(output_dir / "test_metrics.json", "w") as f:
        json.dump(test_metrics, f, indent=2)

    # Plot test confusion matrix and ROC curve
    plot_confusion_matrix(
        test_metrics["confusion_matrix"],
        output_dir / "test_confusion_matrix.png",
        title=f"Supervised ResNet-18 ({frac_key}) Test Confusion Matrix",
    )

    print(f"Supervised training and evaluation complete. Artifacts saved in: {output_dir}")
    return test_metrics


if __name__ == "__main__":
    main()
