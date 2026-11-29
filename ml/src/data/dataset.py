#!/usr/bin/env python3
"""
QuakeAssessmentNet - PyTorch Dataset and DataLoaders for SDNET2018
Supports:
- Supervised single-stream loading
- Semi-supervised dual-stream loading (labeled + unlabeled)
- Weak and strong augmentations for Mean Teacher and QuakeAssessmentNet
"""

import os
import json
import random
from pathlib import Path
from typing import List, Dict, Tuple, Optional, Callable

import torch
from torch.utils.data import Dataset, DataLoader, Sampler
from torchvision import transforms
from PIL import Image

# ImageNet normalization statistics
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

def get_transforms(image_size: int = 224):
    """
    Standard weak, strong, and evaluation transforms.
    """
    train_weak = transforms.Compose([
        transforms.Resize((image_size, image_size)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomVerticalFlip(p=0.5),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    train_strong = transforms.Compose([
        transforms.Resize((image_size, image_size)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomVerticalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    val_test = transforms.Compose([
        transforms.Resize((image_size, image_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    return train_weak, train_strong, val_test


class SDNETDataset(Dataset):
    """
    PyTorch Dataset for SDNET2018 images.
    """
    def __init__(
        self,
        image_records: List[Dict],
        indices: Optional[List[int]] = None,
        base_dir: Optional[Path] = None,
        transform: Optional[Callable] = None,
        strong_transform: Optional[Callable] = None,
        is_unlabeled: bool = False,
    ):
        if indices is not None:
            self.records = [image_records[i] for i in indices]
        else:
            self.records = image_records

        if base_dir is None:
            self.base_dir = Path(__file__).resolve().parents[2] / "datasets" / "raw" / "SDNET2018"
        else:
            self.base_dir = Path(base_dir)

        self.transform = transform
        self.strong_transform = strong_transform
        self.is_unlabeled = is_unlabeled

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx: int) -> Dict[str, torch.Tensor]:
        rec = self.records[idx]
        img_path = self.base_dir / rec["rel_path"]

        try:
            with open(img_path, "rb") as f:
                img = Image.open(f).convert("RGB")
        except Exception as e:
            raise RuntimeError(f"Error loading image {img_path}: {e}")

        label = torch.tensor(rec["cracked"], dtype=torch.float32)

        if self.is_unlabeled and self.strong_transform is not None:
            # For Mean Teacher and QuakeAssessmentNet: weak view for teacher, strong view for student
            img_weak = self.transform(img) if self.transform else img
            img_strong = self.strong_transform(img)
            return {
                "image_weak": img_weak,
                "image_strong": img_strong,
                "label": label,
                "surface": rec["surface"],
                "source_id": rec["source_id"],
                "rel_path": rec["rel_path"],
            }

        img_tensor = self.transform(img) if self.transform else img
        return {
            "image": img_tensor,
            "label": label,
            "surface": rec["surface"],
            "source_id": rec["source_id"],
            "rel_path": rec["rel_path"],
        }


class TwoStreamBatchSampler(Sampler):
    """
    Iterate over two streams (labeled and unlabeled), yielding batches with a fixed proportion.
    """
    def __init__(self, primary_indices: List[int], secondary_indices: List[int], batch_size: int, secondary_batch_size: int):
        self.primary_indices = primary_indices
        self.secondary_indices = secondary_indices
        self.secondary_batch_size = secondary_batch_size
        self.primary_batch_size = batch_size - secondary_batch_size

        assert len(self.primary_indices) >= self.primary_batch_size > 0
        assert len(self.secondary_indices) >= self.secondary_batch_size > 0

    def __iter__(self):
        primary_iter = iterate_eternally(self.primary_indices)
        secondary_iter = iterate_eternally(self.secondary_indices)
        return (
            [next(primary_iter) for _ in range(self.primary_batch_size)]
            + [next(secondary_iter) for _ in range(self.secondary_batch_size)]
        )

    def __len__(self):
        return len(self.primary_indices) // self.primary_batch_size


def iterate_eternally(indices: List[int]):
    def infinity():
        while True:
            shuffled = list(indices)
            random.shuffle(shuffled)
            for item in shuffled:
                yield item
    return infinity()


def load_dataset_splits(
    splits_json_path: Optional[Path] = None,
    labeled_fraction: str = "10%",
    image_size: int = 224,
    batch_size: int = 32,
    num_workers: int = 0,
):
    """
    Convenience factory to load train, val, and test DataLoaders for a specific labeled fraction.
    """
    if splits_json_path is None:
        splits_json_path = Path(__file__).resolve().parents[2] / "datasets" / "splits" / "sdnet_splits.json"

    with open(splits_json_path, "r") as f:
        manifest = json.load(f)

    all_images = manifest["images"]
    val_indices = manifest["val_indices"]
    test_indices = manifest["test_indices"]

    subsets = manifest["semi_supervised_subsets"]
    if labeled_fraction not in subsets:
        raise ValueError(f"Unknown labeled fraction: {labeled_fraction}. Choose from {list(subsets.keys())}")

    frac_info = subsets[labeled_fraction]
    labeled_indices = frac_info["labeled_indices"]
    unlabeled_indices = frac_info["unlabeled_indices"]

    weak_tf, strong_tf, eval_tf = get_transforms(image_size)

    # Labeled Train Dataset
    labeled_train_dataset = SDNETDataset(
        image_records=all_images,
        indices=labeled_indices,
        transform=weak_tf,
    )

    # Unlabeled Train Dataset (if applicable)
    unlabeled_train_dataset = None
    if unlabeled_indices:
        unlabeled_train_dataset = SDNETDataset(
            image_records=all_images,
            indices=unlabeled_indices,
            transform=weak_tf,
            strong_transform=strong_tf,
            is_unlabeled=True,
        )

    # Val & Test Datasets
    val_dataset = SDNETDataset(
        image_records=all_images,
        indices=val_indices,
        transform=eval_tf,
    )

    test_dataset = SDNETDataset(
        image_records=all_images,
        indices=test_indices,
        transform=eval_tf,
    )

    labeled_loader = DataLoader(
        labeled_train_dataset,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        pin_memory=False,
    )

    val_loader = DataLoader(
        val_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=False,
    )

    test_loader = DataLoader(
        test_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=False,
    )

    unlabeled_loader = None
    if unlabeled_train_dataset:
        unlabeled_loader = DataLoader(
            unlabeled_train_dataset,
            batch_size=batch_size,
            shuffle=True,
            num_workers=num_workers,
            pin_memory=False,
        )

    return {
        "labeled_loader": labeled_loader,
        "unlabeled_loader": unlabeled_loader,
        "val_loader": val_loader,
        "test_loader": test_loader,
        "labeled_count": len(labeled_indices),
        "unlabeled_count": len(unlabeled_indices),
        "val_count": len(val_indices),
        "test_count": len(test_indices),
    }


if __name__ == "__main__":
    print("Testing SDNETDataset loading...")
    loaders = load_dataset_splits(labeled_fraction="10%", batch_size=16)
    print(f"Loaded: {loaders['labeled_count']} labeled, {loaders['unlabeled_count']} unlabeled, {loaders['val_count']} val, {loaders['test_count']} test.")
    batch = next(iter(loaders["labeled_loader"]))
    print(f"Sample labeled batch image shape: {batch['image'].shape}, labels shape: {batch['label'].shape}")
    if loaders["unlabeled_loader"]:
        un_batch = next(iter(loaders["unlabeled_loader"]))
        print(f"Sample unlabeled batch weak shape: {un_batch['image_weak'].shape}, strong shape: {un_batch['image_strong'].shape}")
    print("Dataset loader tests PASSED.")
