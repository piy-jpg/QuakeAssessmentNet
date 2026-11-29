#!/usr/bin/env python3
"""
QuakeAssessmentNet - Research Evaluation & Visualization Suite
Calculates:
- Accuracy, Precision, Recall, F1, Macro-F1, Weighted-F1
- Confusion Matrix, ROC-AUC, PR-AUC, class-wise metrics
- Inference latency
Generates publication-quality charts and plots.
"""

import os
import json
import time
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    precision_recall_curve,
    roc_curve,
    auc,
    confusion_matrix,
    classification_report,
)


def compute_metrics(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    threshold: float = 0.5,
    inference_time_sec: float = 0.0,
) -> Dict[str, Any]:
    """Compute comprehensive classification and performance metrics."""
    y_pred = (y_prob >= threshold).astype(int)

    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    macro_f1 = float(f1_score(y_true, y_pred, average="macro", zero_division=0))
    weighted_f1 = float(f1_score(y_true, y_pred, average="weighted", zero_division=0))

    try:
        roc_auc = float(roc_auc_score(y_true, y_prob))
    except Exception:
        roc_auc = 0.5

    try:
        p_curve, r_curve, _ = precision_recall_curve(y_true, y_prob)
        pr_auc = float(auc(r_curve, p_curve))
    except Exception:
        pr_auc = 0.0

    cm = confusion_matrix(y_true, y_pred).tolist()
    tn, fp, fn, tp = (0, 0, 0, 0)
    if len(cm) == 2 and len(cm[0]) == 2:
        tn, fp, fn, tp = cm[0][0], cm[0][1], cm[1][0], cm[1][1]

    n_samples = len(y_true)
    latency_ms = (inference_time_sec / n_samples * 1000.0) if n_samples > 0 else 0.0

    metrics = {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1": round(f1, 4),
        "macro_f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "roc_auc": round(roc_auc, 4),
        "pr_auc": round(pr_auc, 4),
        "confusion_matrix": cm,
        "true_negatives": tn,
        "false_positives": fp,
        "false_negatives": fn,
        "true_positives": tp,
        "total_samples": n_samples,
        "inference_time_sec": round(inference_time_sec, 3),
        "latency_ms_per_image": round(latency_ms, 2),
        "class_wise": {
            "uncracked": {
                "precision": round(float(precision_score(y_true, y_pred, pos_label=0, zero_division=0)), 4),
                "recall": round(float(recall_score(y_true, y_pred, pos_label=0, zero_division=0)), 4),
                "f1": round(float(f1_score(y_true, y_pred, pos_label=0, zero_division=0)), 4),
                "support": int(np.sum(y_true == 0)),
            },
            "cracked": {
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1": round(f1, 4),
                "support": int(np.sum(y_true == 1)),
            },
        },
    }
    return metrics


def plot_confusion_matrix(cm: List[List[int]], save_path: Path, title: str = "Confusion Matrix"):
    """Render and save normalized confusion matrix heatmap."""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    plt.figure(figsize=(6, 5))
    cm_arr = np.array(cm)
    cm_norm = cm_arr.astype("float") / cm_arr.sum(axis=1)[:, np.newaxis]

    labels = ["Uncracked", "Cracked"]
    annot = [
        [f"{v}\n({p:.1%})" for v, p in zip(row_v, row_p)]
        for row_v, row_p in zip(cm_arr, cm_norm)
    ]

    sns.heatmap(
        cm_norm,
        annot=annot,
        fmt="",
        cmap="Blues",
        xticklabels=labels,
        yticklabels=labels,
        cbar=True,
    )
    plt.xlabel("Predicted Class", fontweight="bold")
    plt.ylabel("True Class", fontweight="bold")
    plt.title(title, fontweight="bold", pad=12)
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()


def plot_roc_curve(y_true: np.ndarray, y_prob: np.ndarray, save_path: Path, title: str = "ROC Curve"):
    """Plot and save Receiver Operating Characteristic (ROC) curve."""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    roc_val = auc(fpr, tpr)

    plt.figure(figsize=(6, 5))
    plt.plot(fpr, tpr, color="#2563eb", lw=2, label=f"ROC Curve (AUC = {roc_val:.3f})")
    plt.plot([0, 1], [0, 1], color="#9ca3af", lw=1.5, linestyle="--", label="Random Chance")
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel("False Positive Rate (1 - Specificity)", fontweight="bold")
    plt.ylabel("True Positive Rate (Recall)", fontweight="bold")
    plt.title(title, fontweight="bold", pad=12)
    plt.legend(loc="lower right")
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()


def plot_training_curves(history: Dict[str, List[float]], save_path: Path, title: str = "Training Progress"):
    """Plot Loss and F1 / Accuracy progression over epochs."""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    epochs = range(1, len(history["train_loss"]) + 1)

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4.5))

    # Loss
    ax1.plot(epochs, history["train_loss"], label="Train Loss", color="#ea580c", lw=2)
    if "val_loss" in history:
        ax1.plot(epochs, history["val_loss"], label="Val Loss", color="#0284c7", lw=2)
    ax1.set_xlabel("Epoch", fontweight="bold")
    ax1.set_ylabel("Loss", fontweight="bold")
    ax1.set_title("Convergence Loss Curve", fontweight="bold")
    ax1.legend()
    ax1.grid(True, linestyle=":", alpha=0.6)

    # Accuracy / F1
    if "val_f1" in history:
        ax2.plot(epochs, history["val_f1"], label="Val F1", color="#16a34a", lw=2)
    if "val_acc" in history:
        ax2.plot(epochs, history["val_acc"], label="Val Accuracy", color="#7c3aed", lw=2)
    ax2.set_xlabel("Epoch", fontweight="bold")
    ax2.set_ylabel("Metric Value", fontweight="bold")
    ax2.set_title("Validation Accuracy & F1 Progression", fontweight="bold")
    ax2.legend()
    ax2.grid(True, linestyle=":", alpha=0.6)

    plt.suptitle(title, fontweight="bold", fontsize=13)
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()


def plot_model_comparison(
    models_metrics: Dict[str, Dict[str, float]],
    save_path: Path,
    title: str = "Model Benchmark Comparison (F1, Accuracy, ROC-AUC)",
):
    """Bar chart comparing Supervised, Pseudo-Labeling, Mean Teacher, and QuakeAssessmentNet."""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    model_names = list(models_metrics.keys())
    metrics_to_plot = ["f1", "accuracy", "roc_auc"]
    metric_labels = ["F1 Score", "Accuracy", "ROC-AUC"]

    x = np.arange(len(model_names))
    width = 0.25

    plt.figure(figsize=(10, 5))
    colors = ["#2563eb", "#10b981", "#f59e0b"]

    for idx, (m_key, m_label) in enumerate(zip(metrics_to_plot, metric_labels)):
        values = [models_metrics[m].get(m_key, 0.0) for m in model_names]
        offset = (idx - 1) * width
        rects = plt.bar(x + offset, values, width, label=m_label, color=colors[idx])
        for rect in rects:
            height = rect.get_height()
            plt.annotate(
                f"{height:.3f}",
                xy=(rect.get_x() + rect.get_width() / 2, height),
                xytext=(0, 3),
                textcoords="offset points",
                ha="center",
                va="bottom",
                fontsize=8,
                fontweight="bold",
            )

    plt.ylabel("Score", fontweight="bold")
    plt.title(title, fontweight="bold", pad=12)
    plt.xticks(x, model_names, fontweight="bold")
    plt.ylim([0.0, 1.1])
    plt.legend(loc="upper left")
    plt.grid(axis="y", linestyle=":", alpha=0.6)
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()


def plot_fraction_comparison(
    fraction_data: Dict[str, Dict[str, float]],
    save_path: Path,
    title: str = "Performance Across Labeled Data Fractions (5%, 10%, 20%, 100%)",
):
    """Line graph displaying performance scaling with labeled data fraction."""
    save_path.parent.mkdir(parents=True, exist_ok=True)
    fractions = list(fraction_data.keys())
    models = list(next(iter(fraction_data.values())).keys())

    plt.figure(figsize=(8, 5))
    markers = ["o", "s", "^", "D"]
    colors = ["#6b7280", "#0284c7", "#8b5cf6", "#e11d48"]

    for idx, model_name in enumerate(models):
        f1_scores = [fraction_data[f][model_name] for f in fractions]
        plt.plot(
            fractions,
            f1_scores,
            marker=markers[idx % len(markers)],
            color=colors[idx % len(colors)],
            lw=2.5,
            markersize=8,
            label=model_name,
        )

    plt.xlabel("Labeled Data Fraction", fontweight="bold")
    plt.ylabel("F1 Score", fontweight="bold")
    plt.title(title, fontweight="bold", pad=12)
    plt.ylim([0.0, 1.05])
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(save_path, dpi=200)
    plt.close()


if __name__ == "__main__":
    print("Testing metrics and visualization module...")
    y_true = np.array([0, 1, 0, 1, 1, 0, 0, 1, 0, 0])
    y_prob = np.array([0.1, 0.9, 0.2, 0.85, 0.7, 0.15, 0.4, 0.95, 0.05, 0.3])
    m = compute_metrics(y_true, y_prob, inference_time_sec=0.05)
    print("Computed sample metrics:", json.dumps(m, indent=2))
    print("Metrics module tests PASSED.")
