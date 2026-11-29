#!/usr/bin/env python3
"""
QuakeAssessmentNet - Unified Training Engine
Supports Supervised Baseline, Pseudo-Labeling, Mean Teacher, and QuakeAssessmentNet.
Manages optimizers, learning-rate scheduling, early stopping, and checkpoint serialization.
"""

import os
import json
import time
from pathlib import Path
from typing import Dict, Any, Optional, Callable, Tuple

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torch.optim import AdamW, lr_scheduler

from ml.src.evaluation.metrics import compute_metrics, plot_training_curves, plot_confusion_matrix, plot_roc_curve


class UnifiedTrainer:
    def __init__(
        self,
        model: nn.Module,
        model_name: str,
        device: torch.device,
        output_dir: Path,
        learning_rate: float = 1e-4,
        weight_decay: float = 1e-4,
        max_epochs: int = 15,
        patience: int = 4,
        pos_weight: float = 1.0,
    ):
        self.model = model.to(device)
        self.model_name = model_name
        self.device = device
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.checkpoints_dir = self.output_dir / "checkpoints"
        self.checkpoints_dir.mkdir(parents=True, exist_ok=True)

        self.max_epochs = max_epochs
        self.patience = patience
        self.pos_weight = torch.tensor([pos_weight], device=device)

        # Standard supervised criterion
        self.criterion = nn.BCEWithLogitsLoss(pos_weight=self.pos_weight)

        # Optimizer targeting trainable parameters
        trainable_params = [p for p in self.model.parameters() if p.requires_grad]
        self.optimizer = AdamW(trainable_params, lr=learning_rate, weight_decay=weight_decay)
        self.scheduler = lr_scheduler.CosineAnnealingLR(self.optimizer, T_max=max_epochs, eta_min=1e-6)

        self.history = {
            "train_loss": [],
            "val_loss": [],
            "val_f1": [],
            "val_acc": [],
            "epochs": [],
            "learning_rates": [],
            "pseudo_labels_accepted": [],
        }

        self.best_val_f1 = -1.0
        self.best_epoch = -1
        self.patience_counter = 0

    def train_epoch_supervised(self, loader: DataLoader) -> float:
        self.model.train()
        total_loss = 0.0
        n_batches = len(loader)

        for batch in loader:
            images = batch["image"].to(self.device)
            labels = batch["label"].to(self.device)

            self.optimizer.zero_grad()
            logits = self.model(images)
            loss = self.criterion(logits, labels)
            loss.backward()
            nn.utils.clip_grad_norm_(self.model.parameters(), max_norm=5.0)
            self.optimizer.step()

            total_loss += loss.item()

        return total_loss / max(1, n_batches)

    def evaluate(self, loader: DataLoader, inference_model: Optional[nn.Module] = None) -> Tuple[float, Dict[str, Any]]:
        eval_model = inference_model if inference_model is not None else self.model
        eval_model.eval()

        total_loss = 0.0
        all_labels = []
        all_probs = []

        start_time = time.time()
        with torch.no_grad():
            for batch in loader:
                images = batch["image"].to(self.device)
                labels = batch["label"].to(self.device)

                logits = eval_model(images)
                loss = self.criterion(logits, labels)
                total_loss += loss.item()

                probs = torch.sigmoid(logits).cpu().numpy()
                all_probs.extend(probs.flatten().tolist())
                all_labels.extend(labels.cpu().numpy().flatten().tolist())

        elapsed_time = time.time() - start_time
        metrics = compute_metrics(
            y_true=np.array(all_labels),
            y_prob=np.array(all_probs),
            inference_time_sec=elapsed_time,
        )
        avg_loss = total_loss / max(1, len(loader))
        return avg_loss, metrics

    def save_checkpoint(self, filename: str, is_best: bool = False, extra_meta: Optional[Dict] = None):
        checkpoint_path = self.checkpoints_dir / filename
        state = {
            "model_name": self.model_name,
            "state_dict": self.model.state_dict(),
            "best_val_f1": self.best_val_f1,
            "best_epoch": self.best_epoch,
            "history": self.history,
            "extra_meta": extra_meta or {},
        }
        torch.save(state, checkpoint_path)
        if is_best:
            best_path = self.checkpoints_dir / "best_model.pt"
            torch.save(state, best_path)

    def run_training_loop(
        self,
        train_step_fn: Callable[[int], Tuple[float, int]],
        val_loader: DataLoader,
        inference_model: Optional[nn.Module] = None,
    ) -> Dict[str, Any]:
        """
        Generic multi-epoch training orchestrator supporting early stopping.
        `train_step_fn(epoch)` executes one epoch of training and returns (train_loss, accepted_pseudo_count).
        """
        print(f"[{self.model_name}] Starting training for {self.max_epochs} epochs on device: {self.device}")

        for epoch in range(1, self.max_epochs + 1):
            epoch_start = time.time()
            train_loss, accepted_pseudos = train_step_fn(epoch)

            # Evaluate on validation split
            val_loss, val_metrics = self.evaluate(val_loader, inference_model=inference_model)
            current_lr = self.optimizer.param_groups[0]["lr"]
            self.scheduler.step()

            # Track history
            self.history["train_loss"].append(round(train_loss, 4))
            self.history["val_loss"].append(round(val_loss, 4))
            self.history["val_f1"].append(round(val_metrics["f1"], 4))
            self.history["val_acc"].append(round(val_metrics["accuracy"], 4))
            self.history["epochs"].append(epoch)
            self.history["learning_rates"].append(round(current_lr, 6))
            self.history["pseudo_labels_accepted"].append(accepted_pseudos)

            epoch_dur = time.time() - epoch_start
            print(
                f"[{self.model_name}] Epoch {epoch:02d}/{self.max_epochs:02d} | "
                f"Train Loss: {train_loss:.4f} | Val Loss: {val_loss:.4f} | "
                f"Val F1: {val_metrics['f1']:.4f} (Acc: {val_metrics['accuracy']:.4f}) | "
                f"Pseudo Accepted: {accepted_pseudos} | Time: {epoch_dur:.1f}s"
            )

            # Check if this is the best epoch
            if val_metrics["f1"] > self.best_val_f1:
                self.best_val_f1 = val_metrics["f1"]
                self.best_epoch = epoch
                self.patience_counter = 0
                self.save_checkpoint("best_model.pt", is_best=True, extra_meta=val_metrics)
                print(f"  --> Saved new best checkpoint at epoch {epoch} (Val F1: {self.best_val_f1:.4f})")
            else:
                self.patience_counter += 1
                if self.patience_counter >= self.patience:
                    print(f"[{self.model_name}] Early stopping triggered at epoch {epoch} (Patience={self.patience}).")
                    break

        # Save final latest model
        self.save_checkpoint("latest_model.pt", is_best=False)

        # Save training history JSON
        with open(self.output_dir / "training_history.json", "w") as f:
            json.dump(self.history, f, indent=2)

        # Plot training curves
        plot_training_curves(
            self.history,
            self.output_dir / "training_curves.png",
            title=f"{self.model_name} Training Progression",
        )

        return {
            "best_val_f1": self.best_val_f1,
            "best_epoch": self.best_epoch,
            "history": self.history,
        }
