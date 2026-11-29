#!/usr/bin/env python3
"""
QuakeAssessmentNet - Mean Teacher Semi-Supervised Learning Framework
Implements Student-Teacher EMA updates, weak/strong perturbation consistency, and ramp-up scheduling.
"""

from typing import Tuple, Dict, Any, Optional
import math
import torch
import torch.nn as nn
import torch.nn.functional as F


def sigmoid_rampup(current: int, rampup_length: int) -> float:
    """Exponential rampup from 0 to 1 over rampup_length steps/epochs."""
    if rampup_length == 0:
        return 1.0
    current_val = min(max(float(current), 0.0), float(rampup_length))
    phase = 1.0 - current_val / float(rampup_length)
    return float(math.exp(-5.0 * phase * phase))


class MeanTeacher(nn.Module):
    """
    Mean Teacher wrapper managing Student network, Teacher network, and EMA updates.
    """
    def __init__(
        self,
        student_model: nn.Module,
        teacher_model: nn.Module,
        ema_decay: float = 0.999,
        consistency_weight: float = 2.0,
        rampup_epochs: int = 5,
    ):
        super().__init__()
        self.student = student_model
        self.teacher = teacher_model
        self.ema_decay = ema_decay
        self.max_consistency_weight = consistency_weight
        self.rampup_epochs = rampup_epochs

        # Initialize teacher weights to match student exactly
        for param_t, param_s in zip(self.teacher.parameters(), self.student.parameters()):
            param_t.data.copy_(param_s.data)
            param_t.requires_grad = False  # Teacher is updated solely via EMA

        self.mse_loss = nn.MSELoss()

    def update_teacher(self, global_step: Optional[int] = None):
        """EMA update: theta_T = alpha * theta_T + (1 - alpha) * theta_S"""
        # Optional dynamic alpha rampup for early steps
        alpha = self.ema_decay
        if global_step is not None and global_step < 1000:
            alpha = min(self.ema_decay, 1.0 - (1.0 / (global_step + 1)))

        for param_t, param_s in zip(self.teacher.parameters(), self.student.parameters()):
            param_t.data.mul_(alpha).add_(param_s.data, alpha=(1.0 - alpha))

    def get_consistency_weight(self, current_epoch: int) -> float:
        """Calculate ramped-up consistency loss multiplier."""
        return self.max_consistency_weight * sigmoid_rampup(current_epoch, self.rampup_epochs)

    def compute_consistency_loss(
        self,
        student_logits: torch.Tensor,
        teacher_logits: torch.Tensor,
    ) -> torch.Tensor:
        """
        Consistency loss between student probabilities (under strong augmentation)
        and teacher probabilities (under weak augmentation).
        """
        student_probs = torch.sigmoid(student_logits)
        teacher_probs = torch.sigmoid(teacher_logits.detach())
        return self.mse_loss(student_probs, teacher_probs)
