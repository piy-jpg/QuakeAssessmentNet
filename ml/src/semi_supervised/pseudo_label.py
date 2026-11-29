#!/usr/bin/env python3
"""
QuakeAssessmentNet - Confidence-Thresholded Pseudo-Labeling Module
Applies a confidence threshold tau to filter reliable predictions on unlabeled images.
"""

from typing import Tuple, Dict, Any, Optional
import torch
import torch.nn as nn
import torch.nn.functional as F


class PseudoLabeler:
    """
    Confidence-Thresholded Pseudo-Label generator and loss computer.
    """
    def __init__(self, confidence_threshold: float = 0.90, loss_weight: float = 1.0):
        self.threshold = confidence_threshold
        self.loss_weight = loss_weight
        self.bce_loss = nn.BCEWithLogitsLoss(reduction="none")
        self.stats = {
            "total_unlabeled": 0,
            "accepted_pseudo_labels": 0,
            "accepted_cracked": 0,
            "accepted_uncracked": 0,
            "avg_confidence": 0.0,
        }

    def reset_stats(self):
        self.stats = {
            "total_unlabeled": 0,
            "accepted_pseudo_labels": 0,
            "accepted_cracked": 0,
            "accepted_uncracked": 0,
            "avg_confidence": 0.0,
        }

    def compute_loss(
        self,
        unlabeled_logits: torch.Tensor,
        target_logits: Optional[torch.Tensor] = None,
    ) -> Tuple[torch.Tensor, Dict[str, Any]]:
        """
        Compute confidence-masked pseudo-label loss.
        If target_logits is provided (e.g. from Teacher), use it to generate pseudo-labels;
        otherwise use unlabeled_logits (standard self-training pseudo-labeling).
        """
        eval_logits = target_logits.detach() if target_logits is not None else unlabeled_logits.detach()
        probs = torch.sigmoid(eval_logits)

        # Confidence mask: confident if prob >= tau or (1 - prob) >= tau
        cracked_mask = probs >= self.threshold
        uncracked_mask = (1.0 - probs) >= self.threshold
        valid_mask = cracked_mask | uncracked_mask

        # Hard pseudo labels (0 or 1)
        pseudo_labels = cracked_mask.float()

        batch_size = eval_logits.shape[0]
        num_accepted = int(valid_mask.sum().item())
        num_cracked = int(cracked_mask.sum().item())
        num_uncracked = int(uncracked_mask.sum().item())

        self.stats["total_unlabeled"] += batch_size
        self.stats["accepted_pseudo_labels"] += num_accepted
        self.stats["accepted_cracked"] += num_cracked
        self.stats["accepted_uncracked"] += num_uncracked

        if num_accepted > 0:
            sample_losses = self.bce_loss(unlabeled_logits, pseudo_labels)
            loss = (sample_losses * valid_mask.float()).sum() / max(1.0, float(num_accepted))
            loss = loss * self.loss_weight
        else:
            loss = torch.tensor(0.0, device=unlabeled_logits.device, requires_grad=True)

        batch_stats = {
            "batch_unlabeled": batch_size,
            "batch_accepted": num_accepted,
            "batch_cracked": num_cracked,
            "batch_uncracked": num_uncracked,
            "acceptance_rate": (num_accepted / batch_size) if batch_size > 0 else 0.0,
        }

        return loss, batch_stats
