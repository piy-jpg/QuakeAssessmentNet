#!/usr/bin/env python3
"""
QuakeAssessmentNet - Proposed Hybrid Semi-Supervised Model
Combines:
1. Student-Teacher EMA Architecture
2. Consistency Regularization on Perturbed Views (Weak -> Teacher, Strong -> Student)
3. Confidence-Masked Pseudo-Labeling filtered via Teacher Confidence Threshold tau
"""

from typing import Tuple, Dict, Any, Optional
import torch
import torch.nn as nn
import torch.nn.functional as F

from ml.src.semi_supervised.mean_teacher import MeanTeacher, sigmoid_rampup
from ml.src.semi_supervised.pseudo_label import PseudoLabeler


class QuakeAssessmentNetModel(nn.Module):
    """
    QuakeAssessmentNet orchestrator:
    Binds the Student network, EMA Teacher network, Consistency Regularizer,
    and Confidence-Masked Pseudo-Labeler into an integrated training module.
    """
    def __init__(
        self,
        student_model: nn.Module,
        teacher_model: nn.Module,
        ema_decay: float = 0.999,
        confidence_threshold: float = 0.90,
        consistency_weight: float = 2.0,
        pseudo_weight: float = 1.0,
        rampup_epochs: int = 5,
        pos_weight: Optional[torch.Tensor] = None,
    ):
        super().__init__()
        self.mean_teacher = MeanTeacher(
            student_model=student_model,
            teacher_model=teacher_model,
            ema_decay=ema_decay,
            consistency_weight=consistency_weight,
            rampup_epochs=rampup_epochs,
        )
        self.pseudo_labeler = PseudoLabeler(
            confidence_threshold=confidence_threshold,
            loss_weight=pseudo_weight,
        )
        self.bce_supervised = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

    @property
    def student(self) -> nn.Module:
        return self.mean_teacher.student

    @property
    def teacher(self) -> nn.Module:
        return self.mean_teacher.teacher

    def update_teacher(self, global_step: Optional[int] = None):
        self.mean_teacher.update_teacher(global_step)

    def forward_inference(self, x: torch.Tensor, use_teacher: bool = True) -> torch.Tensor:
        """Use teacher or student for evaluation / deployment."""
        model = self.teacher if use_teacher else self.student
        return model(x)

    def compute_step_loss(
        self,
        labeled_images: torch.Tensor,
        labeled_targets: torch.Tensor,
        unlabeled_weak: Optional[torch.Tensor],
        unlabeled_strong: Optional[torch.Tensor],
        current_epoch: int,
    ) -> Tuple[torch.Tensor, Dict[str, float]]:
        """
        Compute total joint loss:
        L_total = L_sup + lambda_cons * L_cons + lambda_pseudo * L_pseudo
        """
        # 1. Supervised Loss on Labeled Data
        student_labeled_logits = self.student(labeled_images)
        loss_sup = self.bce_supervised(student_labeled_logits, labeled_targets)

        loss_cons = torch.tensor(0.0, device=labeled_images.device)
        loss_pseudo = torch.tensor(0.0, device=labeled_images.device)
        accepted_pseudo_count = 0
        acceptance_rate = 0.0

        w_cons = self.mean_teacher.get_consistency_weight(current_epoch)
        w_pseudo = self.pseudo_labeler.loss_weight * sigmoid_rampup(current_epoch, self.mean_teacher.rampup_epochs)

        # 2. Semi-Supervised Losses on Unlabeled Data (if available)
        if unlabeled_weak is not None and unlabeled_strong is not None:
            # Teacher inference on weak perturbation (no gradients)
            with torch.no_grad():
                teacher_unlabeled_logits = self.teacher(unlabeled_weak)

            # Student inference on strong perturbation
            student_unlabeled_logits = self.student(unlabeled_strong)

            # Consistency loss
            loss_cons = self.mean_teacher.compute_consistency_loss(
                student_logits=student_unlabeled_logits,
                teacher_logits=teacher_unlabeled_logits,
            )

            # Confidence-Masked Pseudo-Labeling (using Teacher's confident logits as targets)
            loss_pseudo, pstats = self.pseudo_labeler.compute_loss(
                unlabeled_logits=student_unlabeled_logits,
                target_logits=teacher_unlabeled_logits,
            )
            accepted_pseudo_count = pstats["batch_accepted"]
            acceptance_rate = pstats["acceptance_rate"]

        total_loss = loss_sup + (w_cons * loss_cons) + (w_pseudo * loss_pseudo)

        step_metrics = {
            "loss_total": float(total_loss.item()),
            "loss_supervised": float(loss_sup.item()),
            "loss_consistency": float(loss_cons.item()) if isinstance(loss_cons, torch.Tensor) else float(loss_cons),
            "loss_pseudo": float(loss_pseudo.item()) if isinstance(loss_pseudo, torch.Tensor) else float(loss_pseudo),
            "consistency_weight": float(w_cons),
            "pseudo_weight": float(w_pseudo),
            "accepted_pseudo_labels": accepted_pseudo_count,
            "pseudo_acceptance_rate": acceptance_rate,
        }

        return total_loss, step_metrics
