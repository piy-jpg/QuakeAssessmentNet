#!/usr/bin/env python3
"""
QuakeAssessmentNet - Standalone Model Evaluation Script
Evaluates any saved checkpoint on the held-out test split and generates metrics and plots.
"""

import argparse
import json
from pathlib import Path
import numpy as np
import torch

from ml.src.models.resnet import build_model
from ml.src.data.dataset import load_dataset_splits
from ml.src.evaluation.metrics import (
    compute_metrics,
    plot_confusion_matrix,
    plot_roc_curve,
)


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Evaluate QuakeAssessmentNet Checkpoint")
    parser.add_argument("--checkpoint", type=str, required=True, help="Path to checkpoint .pt file")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--device", type=str, default=None, help="Device")
    parser.add_argument("--output_dir", type=str, default=None, help="Output directory for plots")
    return parser.parse_args()


def evaluate_checkpoint(checkpoint_path: Path, output_dir: Path, device: torch.device, batch_size: int = 32):
    output_dir.mkdir(parents=True, exist_ok=True)
    print(f"Loading checkpoint: {checkpoint_path}")
    checkpoint = torch.load(checkpoint_path, map_location=device)

    model = build_model(num_classes=1, pretrained=False, device=device)
    state_dict = checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint
    model.load_state_dict(state_dict)
    model.eval()

    loaders = load_dataset_splits(labeled_fraction="100%", batch_size=batch_size)
    test_loader = loaders["test_loader"]

    all_labels = []
    all_probs = []
    import time
    start_t = time.time()

    with torch.no_grad():
        for batch in test_loader:
            images = batch["image"].to(device)
            labels = batch["label"].to(device)

            logits = model(images)
            probs = torch.sigmoid(logits).cpu().numpy()
            all_probs.extend(probs.flatten().tolist())
            all_labels.extend(labels.cpu().numpy().flatten().tolist())

    elapsed_t = time.time() - start_t
    metrics = compute_metrics(
        y_true=np.array(all_labels),
        y_prob=np.array(all_probs),
        inference_time_sec=elapsed_t,
    )

    print(f"Test Accuracy : {metrics['accuracy']:.4f}")
    print(f"Test F1 Score : {metrics['f1']:.4f}")
    print(f"Test Precision: {metrics['precision']:.4f}")
    print(f"Test Recall   : {metrics['recall']:.4f}")
    print(f"Test ROC-AUC  : {metrics['roc_auc']:.4f}")

    metrics_file = output_dir / "eval_metrics.json"
    with open(metrics_file, "w") as f:
        json.dump(metrics, f, indent=2)

    plot_confusion_matrix(
        metrics["confusion_matrix"],
        output_dir / "eval_confusion_matrix.png",
        title="Test Set Confusion Matrix",
    )
    plot_roc_curve(
        np.array(all_labels),
        np.array(all_probs),
        output_dir / "eval_roc_curve.png",
        title="Test Set ROC Curve",
    )

    print(f"Evaluation complete. Saved to: {output_dir}")
    return metrics


def main():
    args = parse_args()
    device = torch.device(args.device) if args.device else get_default_device()
    ckpt_path = Path(args.checkpoint)
    out_dir = Path(args.output_dir) if args.output_dir else ckpt_path.parent
    evaluate_checkpoint(ckpt_path, out_dir, device, batch_size=args.batch_size)


if __name__ == "__main__":
    main()
