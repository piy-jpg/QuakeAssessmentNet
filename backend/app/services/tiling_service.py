"""
High-Resolution Drone & Gigapixel Orthomosaic Tiling Service

Decomposes high-resolution drone/field photographs into sliding-window
256x256 inspection patches, executes parallel batch inference on MPS hardware,
and reconstructs a seamless 2D structural damage density composite heatmap.
"""

import io
from pathlib import Path
from typing import Dict, Any, List, Tuple
import numpy as np
import torch
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from backend.app.core.config import settings


class DroneTilingService:
    def __init__(self, tile_size: int = 256, stride: int = 128):
        self.tile_size = tile_size
        self.stride = stride

    def decompose_image(self, image: Image.Image) -> Tuple[List[Image.Image], List[Tuple[int, int, int, int]], int, int]:
        """
        Slices a high-resolution PIL Image into overlapping tiles.
        Returns:
            tiles: List of 256x256 PIL crops
            coords: List of (x1, y1, x2, y2) bounds for each tile
            orig_w, orig_h: Original dimensions
        """
        orig_w, orig_h = image.size
        tiles = []
        coords = []

        y = 0
        while y < orig_h:
            y2 = min(y + self.tile_size, orig_h)
            y1 = max(0, y2 - self.tile_size)

            x = 0
            while x < orig_w:
                x2 = min(x + self.tile_size, orig_w)
                x1 = max(0, x2 - self.tile_size)

                crop = image.crop((x1, y1, x2, y2))
                tiles.append(crop)
                coords.append((x1, y1, x2, y2))

                if x2 == orig_w:
                    break
                x += self.stride

            if y2 == orig_h:
                break
            y += self.stride

        return tiles, coords, orig_w, orig_h

    def process_large_image(
        self,
        image_path: Path,
        inspection_id: str,
        inference_service
    ) -> Dict[str, Any]:
        """
        Executes sliding-window damage scanning on large aerial or drone photograph.
        """
        pil_img = Image.open(image_path).convert("RGB")
        tiles, coords, w, h = self.decompose_image(pil_img)

        # Batch inference
        batch_tensors = []
        for tile in tiles:
            tensor = inference_service.transform(tile)
            batch_tensors.append(tensor)

        all_probs = []
        batch_size = 32
        device = inference_service.device

        with torch.no_grad():
            for i in range(0, len(batch_tensors), batch_size):
                batch = torch.stack(batch_tensors[i:i+batch_size]).to(device)
                outputs = inference_service.active_model(batch)
                if isinstance(outputs, tuple):
                    outputs = outputs[0]
                probs = torch.sigmoid(outputs).squeeze(-1).cpu().numpy()
                if probs.ndim == 0:
                    probs = np.array([float(probs)])
                all_probs.extend(probs.tolist())

        # Reconstruct 2D continuous damage density grid
        density_grid = np.zeros((h, w), dtype=np.float32)
        weight_grid = np.zeros((h, w), dtype=np.float32)

        for (x1, y1, x2, y2), prob in zip(coords, all_probs):
            density_grid[y1:y2, x1:x2] += prob
            weight_grid[y1:y2, x1:x2] += 1.0

        weight_grid[weight_grid == 0] = 1.0
        composite_density = density_grid / weight_grid

        # Global metrics
        total_tiles = len(all_probs)
        cracked_tiles = sum(1 for p in all_probs if p >= 0.5)
        hotspot_tiles = sum(1 for p in all_probs if p >= 0.85)
        damage_ratio = round((cracked_tiles / total_tiles) * 100.0, 2)
        max_confidence = round(float(np.max(all_probs)), 4)
        mean_confidence = round(float(np.mean(all_probs)), 4)

        # Generate composite overlay
        cmap = matplotlib.colormaps.get("turbo", plt.cm.jet)
        heatmap_colored = cmap(composite_density)[:, :, :3]  # Drop alpha
        heatmap_uint8 = (heatmap_colored * 255).astype(np.uint8)

        img_np = np.array(pil_img)
        # Apply alpha blend weighted by damage presence
        alpha_mask = np.clip(composite_density * 0.7, 0.0, 0.65)[:, :, np.newaxis]
        composite_np = (img_np * (1.0 - alpha_mask) + heatmap_uint8 * alpha_mask).astype(np.uint8)

        # Save composite image
        composite_filename = f"{inspection_id}_tiled_composite.png"
        composite_path = settings.GRADCAM_DIR / composite_filename
        Image.fromarray(composite_np).save(composite_path, quality=95)

        # Overall classification based on damage density
        predicted_class = "cracked" if damage_ratio > 5.0 or hotspot_tiles > 0 else "uncracked"

        return {
            "is_tiled": True,
            "original_width": w,
            "original_height": h,
            "total_tiles_scanned": total_tiles,
            "cracked_tiles_count": cracked_tiles,
            "hotspot_tiles_count": hotspot_tiles,
            "damage_coverage_percent": damage_ratio,
            "max_localized_confidence": max_confidence,
            "mean_confidence": mean_confidence,
            "predicted_class": predicted_class,
            "composite_image_url": f"/storage/gradcam/{composite_filename}",
            "density_matrix_summary": {
                "max": float(np.max(composite_density)),
                "p90": float(np.percentile(composite_density, 90)),
                "mean": float(np.mean(composite_density)),
            }
        }


tiling_service = DroneTilingService(tile_size=256, stride=128)
