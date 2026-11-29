#!/usr/bin/env python3
"""
QuakeAssessmentNet - Grad-CAM Visual Explainability Engine
Generates Class Activation Maps for ResNet-18 layer4 to highlight structural damage areas.
"""

from typing import Tuple, Optional
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
import matplotlib.cm as cm

DISCLAIMER_TEXT = (
    "RESPONSIBLE USE NOTICE: Grad-CAM highlights visual regions that statistically influenced "
    "the deep learning model's prediction. It does not constitute geotechnical or structural "
    "engineering certification. A certified professional structural engineer must perform on-site physical evaluation."
)

class GradCAM:
    """
    Grad-CAM implementation for QuakeResNet18.
    """
    def __init__(self, model: torch.nn.Module, device: torch.device):
        self.model = model
        self.device = device
        self.model.eval()

    def generate_heatmap(
        self,
        input_tensor: torch.Tensor,
        target_class: Optional[int] = None,
    ) -> Tuple[np.ndarray, float, float]:
        """
        Generate raw Grad-CAM heatmap array of shape (H, W) in [0, 1].
        Returns:
            heatmap (np.ndarray): 2D float array in [0, 1]
            prob (float): predicted probability of cracked (class 1)
            logit (float): raw output logit
        """
        self.model.zero_grad()
        if input_tensor.dim() == 3:
            input_tensor = input_tensor.unsqueeze(0)

        input_tensor = input_tensor.to(self.device).requires_grad_(True)

        logits = self.model(input_tensor)
        if logits.dim() == 0 or (logits.dim() == 1 and logits.shape[0] == 1):
            logit = logits.squeeze()
            prob = torch.sigmoid(logit).item()
            target_score = logit
        else:
            prob_dist = torch.softmax(logits, dim=-1)
            idx = target_class if target_class is not None else torch.argmax(logits, dim=-1).item()
            prob = prob_dist[0, idx].item()
            target_score = logits[0, idx]

        target_score.backward(retain_graph=True)

        gradients = self.model.get_activations_gradient()
        activations = self.model.get_activations()

        if gradients is None or activations is None:
            raise RuntimeError("Activations or gradients not captured. Ensure forward_features was invoked.")

        # Global average pooling on gradients across spatial dimensions (H, W)
        pooled_gradients = torch.mean(gradients, dim=[0, 2, 3])

        # Weight activations by pooled gradients
        for i in range(activations.shape[1]):
            activations[:, i, :, :] *= pooled_gradients[i]

        heatmap = torch.mean(activations, dim=1).squeeze()
        heatmap = F.relu(heatmap)

        heatmap_np = heatmap.detach().cpu().numpy()
        denom = np.max(heatmap_np) - np.min(heatmap_np)
        if denom > 1e-8:
            heatmap_np = (heatmap_np - np.min(heatmap_np)) / denom
        else:
            heatmap_np = np.zeros_like(heatmap_np)

        return heatmap_np, prob, target_score.item()

    def generate_overlay(
        self,
        pil_image: Image.Image,
        heatmap_np: np.ndarray,
        alpha: float = 0.45,
        colormap_name: str = "turbo",
    ) -> Image.Image:
        """
        Resize heatmap to match image dimensions and blend with colormap overlay.
        """
        w, h = pil_image.size
        # Resize heatmap array to match original PIL image
        heatmap_img = Image.fromarray((heatmap_np * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
        heatmap_norm = np.array(heatmap_img) / 255.0

        # Apply colormap
        import matplotlib as mpl
        cmap = mpl.colormaps.get(colormap_name, mpl.colormaps["turbo"])
        colored_heatmap = cmap(heatmap_norm)[:, :, :3]  # (H, W, 3) in [0, 1]
        colored_heatmap = (colored_heatmap * 255).astype(np.uint8)

        base_np = np.array(pil_image.convert("RGB"))
        blended = (base_np * (1.0 - alpha) + colored_heatmap * alpha).astype(np.uint8)
        return Image.fromarray(blended)


if __name__ == "__main__":
    print("Testing GradCAM explainability module...")
    from ml.src.models.resnet import build_model
    model = build_model(num_classes=1, pretrained=False)
    device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    model = model.to(device)
    gradcam = GradCAM(model, device)

    dummy_tensor = torch.randn(1, 3, 224, 224)
    dummy_pil = Image.fromarray(np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8))
    heatmap, prob, logit = gradcam.generate_heatmap(dummy_tensor)
    overlay = gradcam.generate_overlay(dummy_pil, heatmap, alpha=0.5)

    print(f"Heatmap shape: {heatmap.shape}, min: {heatmap.min():.3f}, max: {heatmap.max():.3f}")
    print(f"Predicted prob: {prob:.4f}, logit: {logit:.4f}")
    print(f"Overlay image size: {overlay.size}")
    print("GradCAM test PASSED.")
