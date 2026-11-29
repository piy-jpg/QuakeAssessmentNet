#!/usr/bin/env python3
"""
QuakeAssessmentNet - ResNet-18 Backbone and Classifier Architecture
"""

from typing import Optional, Tuple
import torch
import torch.nn as nn
from torchvision.models import resnet18, ResNet18_Weights


class QuakeResNet18(nn.Module):
    """
    ResNet-18 backbone with transfer learning for structural crack inspection.
    Supports binary classification (default) and multi-class classification.
    Equipped with gradient hooks for Grad-CAM on layer4.
    """
    def __init__(
        self,
        num_classes: int = 1,
        pretrained: bool = True,
        dropout_rate: float = 0.3,
    ):
        super().__init__()
        self.num_classes = num_classes

        weights = ResNet18_Weights.IMAGENET1K_V1 if pretrained else None
        base_model = resnet18(weights=weights)

        # Retain convolutional layers up through layer4 and avgpool
        self.conv1 = base_model.conv1
        self.bn1 = base_model.bn1
        self.relu = base_model.relu
        self.maxpool = base_model.maxpool

        self.layer1 = base_model.layer1
        self.layer2 = base_model.layer2
        self.layer3 = base_model.layer3
        self.layer4 = base_model.layer4

        self.avgpool = base_model.avgpool

        in_features = base_model.fc.in_features  # 512 for resnet18
        self.classifier = nn.Sequential(
            nn.Dropout(p=dropout_rate),
            nn.Linear(in_features, num_classes)
        )

        # Grad-CAM storage variables
        self.gradients: Optional[torch.Tensor] = None
        self.activations: Optional[torch.Tensor] = None

    def activations_hook(self, grad: torch.Tensor):
        self.gradients = grad

    def forward_features(self, x: torch.Tensor) -> torch.Tensor:
        """Extract spatial feature map from layer4 and register gradient hook."""
        x = self.conv1(x)
        x = self.bn1(x)
        x = self.relu(x)
        x = self.maxpool(x)

        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)

        if x.requires_grad:
            x.register_hook(self.activations_hook)
        self.activations = x

        return x

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        features = self.forward_features(x)
        pooled = self.avgpool(features)
        flattened = torch.flatten(pooled, 1)
        logits = self.classifier(flattened)
        if self.num_classes == 1:
            return logits.squeeze(-1)
        return logits

    def get_activations_gradient(self) -> Optional[torch.Tensor]:
        return self.gradients

    def get_activations(self) -> Optional[torch.Tensor]:
        return self.activations

    def predict_with_uncertainty(self, x: torch.Tensor, num_passes: int = 10) -> Tuple[float, float, float]:
        """
        Runs Monte Carlo Dropout passes to calculate predictive mean and epistemic uncertainty.
        Returns: (mean_probability, variance, std_dev)
        """
        self.eval()
        # Explicitly keep dropout active in classifier head
        for m in self.classifier.modules():
            if isinstance(m, nn.Dropout):
                m.train()

        probs = []
        with torch.no_grad():
            for _ in range(num_passes):
                logits = self.forward(x)
                if logits.ndim > 0:
                    prob = torch.sigmoid(logits[0]).item()
                else:
                    prob = torch.sigmoid(logits).item()
                probs.append(prob)

        # Restore eval mode
        self.eval()

        mean_p = float(sum(probs) / len(probs))
        variance = float(sum((p - mean_p) ** 2 for p in probs) / len(probs))
        std_dev = float(variance ** 0.5)
        return round(mean_p, 4), round(variance, 6), round(std_dev, 4)


def build_model(
    num_classes: int = 1,
    pretrained: bool = True,
    dropout_rate: float = 0.3,
    device: Optional[torch.device] = None,
) -> QuakeResNet18:
    """Factory to instantiate and initialize the vision model."""
    model = QuakeResNet18(
        num_classes=num_classes,
        pretrained=pretrained,
        dropout_rate=dropout_rate
    )
    if device is not None:
        model = model.to(device)
    return model


if __name__ == "__main__":
    print("Testing QuakeResNet18 architecture...")
    model = build_model(num_classes=1, pretrained=False)
    dummy_input = torch.randn(2, 3, 224, 224, requires_grad=True)
    out = model(dummy_input)
    print(f"Output shape for binary logits: {out.shape}")
    loss = out.sum()
    loss.backward()
    grads = model.get_activations_gradient()
    acts = model.get_activations()
    print(f"Layer4 activations shape: {acts.shape}, gradients shape: {grads.shape}")
    print("QuakeResNet18 architecture tests PASSED.")
