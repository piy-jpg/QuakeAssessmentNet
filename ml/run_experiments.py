#!/usr/bin/env python3
"""
QuakeAssessmentNet - Multi-Fraction Research Benchmarking Orchestrator
Executes systematic comparisons across:
- Models: Supervised Baseline, Pseudo-Labeling, Mean Teacher, QuakeAssessmentNet
- Labeled Fractions: 5%, 10%, 20%, 100%
Outputs structured CSV, JSON, and comparison charts.
"""

import argparse
import csv
import json
import os
import sys
from pathlib import Path
import torch

from ml.src.evaluation.metrics import plot_model_comparison, plot_fraction_comparison


def get_default_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def parse_args():
    parser = argparse.ArgumentParser(description="Run QuakeAssessmentNet Research Benchmark Suite")
    parser.add_argument("--fractions", nargs="+", default=["5%", "10%", "20%", "100%"], help="Fractions to evaluate")
    parser.add_argument("--epochs", type=int, default=5, help="Training epochs per experiment")
    parser.add_argument("--batch_size", type=int, default=32, help="Batch size")
    parser.add_argument("--device", type=str, default=None, help="Device")
    parser.add_argument("--experiments_dir", type=str, default=None, help="Root experiments folder")
    parser.add_argument("--quick", action="store_true", help="Quick mode with reduced epochs for rapid verification")
    return parser.parse_args()


def run_benchmark(fractions, epochs: int, batch_size: int, device: torch.device, exp_dir: Path):
    exp_dir.mkdir(parents=True, exist_ok=True)
    all_results = {}
    csv_rows = []

    models_to_test = [
        ("Supervised Baseline", "ml.train_supervised"),
        ("Pseudo-Labeling", "ml.train_pseudo_label"),
        ("Mean Teacher", "ml.train_mean_teacher"),
        ("QuakeAssessmentNet", "ml.train_quakeassessmentnet"),
    ]

    print(f"==================================================")
    print(f"Starting Multi-Model Multi-Fraction Benchmark")
    print(f"Fractions: {fractions}")
    print(f"Models: {[m[0] for m in models_to_test]}")
    print(f"Device: {device} | Epochs per run: {epochs} | Batch: {batch_size}")
    print(f"==================================================")

    # Dictionary for fraction comparison line chart: fraction -> {model_name: f1}
    fraction_f1_data = {f: {} for f in fractions}
    model_metrics_at_10pct = {}

    import subprocess

    for frac in fractions:
        all_results[frac] = {}
        for model_name, module_name in models_to_test:
            run_key = f"{model_name.lower().replace(' ', '_').replace('-', '_')}_{frac}"
            run_output_dir = exp_dir / run_key
            run_output_dir.mkdir(parents=True, exist_ok=True)

            print(f"\n>>> Running {model_name} on {frac} labeled data...")
            cmd = [
                sys.executable,
                "-m", module_name,
                "--labeled_fraction", frac,
                "--epochs", str(epochs),
                "--batch_size", str(batch_size),
                "--output_dir", str(run_output_dir),
                "--device", str(device),
            ]

            env = os.environ.copy()
            env["PYTHONPATH"] = "."
            env["MPLCONFIGDIR"] = "/tmp/mpl"

            res = subprocess.run(cmd, env=env, capture_output=True, text=True)
            if res.returncode != 0:
                print(f"ERROR running {model_name} on {frac}:")
                print(res.stderr[-1000:] if len(res.stderr) > 1000 else res.stderr)
                continue

            test_metrics_path = run_output_dir / "test_metrics.json"
            if test_metrics_path.exists():
                with open(test_metrics_path, "r") as f:
                    metrics = json.load(f)

                all_results[frac][model_name] = metrics
                fraction_f1_data[frac][model_name] = metrics.get("f1", 0.0)

                if frac == "10%":
                    model_metrics_at_10pct[model_name] = {
                        "f1": metrics.get("f1", 0.0),
                        "accuracy": metrics.get("accuracy", 0.0),
                        "roc_auc": metrics.get("roc_auc", 0.0),
                    }

                csv_rows.append({
                    "Model": model_name,
                    "Labeled Fraction": frac,
                    "Accuracy": metrics.get("accuracy", 0.0),
                    "F1 Score": metrics.get("f1", 0.0),
                    "Precision": metrics.get("precision", 0.0),
                    "Recall": metrics.get("recall", 0.0),
                    "ROC-AUC": metrics.get("roc_auc", 0.0),
                    "PR-AUC": metrics.get("pr_auc", 0.0),
                    "Latency (ms)": metrics.get("latency_ms_per_image", 0.0),
                })
                print(f"  --> {model_name} ({frac}): F1={metrics.get('f1', 0.0):.4f}, Acc={metrics.get('accuracy', 0.0):.4f}, AUC={metrics.get('roc_auc', 0.0):.4f}")

    # Save summary JSON
    summary_json_path = exp_dir / "benchmark_summary.json"
    with open(summary_json_path, "w") as f:
        json.dump(all_results, f, indent=2)

    # Save summary CSV
    summary_csv_path = exp_dir / "model_comparison.csv"
    if csv_rows:
        with open(summary_csv_path, "w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=list(csv_rows[0].keys()))
            writer.writeheader()
            writer.writerows(csv_rows)

    # Generate benchmark visualization plots
    if fraction_f1_data and any(len(v) > 0 for v in fraction_f1_data.values()):
        plot_fraction_comparison(
            fraction_data=fraction_f1_data,
            save_path=exp_dir / "fraction_comparison.png",
            title="Model F1-Score Across Labeled Data Fractions",
        )

    if model_metrics_at_10pct:
        plot_model_comparison(
            models_metrics=model_metrics_at_10pct,
            save_path=exp_dir / "model_benchmark_bar.png",
            title="Model Benchmark Comparison at 10% Labeled Data",
        )

    print(f"\n==================================================")
    print(f"Multi-Model Benchmark Complete!")
    print(f"Summary JSON : {summary_json_path}")
    print(f"Summary CSV  : {summary_csv_path}")
    print(f"Charts saved in: {exp_dir}")
    print(f"==================================================")


def main():
    args = parse_args()
    device = torch.device(args.device) if args.device else get_default_device()
    exp_dir = Path(args.experiments_dir) if args.experiments_dir else (
        Path(__file__).resolve().parent / "experiments"
    )
    epochs = 2 if args.quick else args.epochs
    run_benchmark(args.fractions, epochs, args.batch_size, device, exp_dir)


if __name__ == "__main__":
    main()
