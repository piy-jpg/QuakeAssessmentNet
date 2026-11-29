"""
Unit tests for Crack Metrology, Monte Carlo Uncertainty, and Drone Tiling
"""

import numpy as np
import pytest
from ml.src.explainability.metrology import (
    zhang_suen_thinning,
    classify_aci_severity,
    compute_crack_metrology
)


def test_zhang_suen_thinning_line():
    """Verify that thinning correctly reduces a thick bar to a 1-pixel wide skeleton."""
    img = np.zeros((60, 60), dtype=np.uint8)
    img[25:35, 10:50] = 1 # Horizontal bar: thickness 10, length 40

    skeleton = zhang_suen_thinning(img)
    assert np.sum(skeleton) > 0
    assert np.sum(skeleton) < np.sum(img)

    # Skeleton points should have height of 1-2 pixels along the center
    coords = np.column_stack(np.where(skeleton > 0))
    y_coords = coords[:, 0]
    assert np.all((y_coords >= 28) & (y_coords <= 31))


def test_classify_aci_severity_thresholds():
    """Verify ACI 224R-01 damage severity mapping."""
    # Negligible
    l1, _ = classify_aci_severity(max_width_px=1.2, mean_width_px=0.8, length_px=15, orientation_cat="Longitudinal", confidence=0.75)
    assert l1 == "negligible"

    # Moderate
    l2, _ = classify_aci_severity(max_width_px=3.2, mean_width_px=2.0, length_px=45, orientation_cat="Transverse (Vertical)", confidence=0.88)
    assert l2 == "moderate"

    # Severe (Wide crack)
    l3, _ = classify_aci_severity(max_width_px=7.5, mean_width_px=5.0, length_px=120, orientation_cat="Longitudinal", confidence=0.96)
    assert l3 == "severe"

    # Severe (Diagonal shear)
    l3_shear, _ = classify_aci_severity(max_width_px=4.0, mean_width_px=3.0, length_px=80, orientation_cat="Diagonal Shear", confidence=0.92)
    assert l3_shear == "severe"


def test_compute_crack_metrology_uncracked():
    """Verify metrology produces zeroes for sound concrete."""
    img = np.full((100, 100, 3), 150, dtype=np.uint8)
    cam = np.zeros((100, 100), dtype=np.float32)

    res = compute_crack_metrology(img, cam, is_cracked=False, confidence=0.92)
    assert res["has_crack"] is False
    assert res["severity_level"] == "none"
    assert res["length_px"] == 0.0
    assert res["max_width_px"] == 0.0


def test_compute_crack_metrology_synthetic_crack():
    """Verify metrology measures length, width, and angle on simulated crack."""
    img = np.full((128, 128, 3), 180, dtype=np.uint8)
    # Draw dark vertical crack
    img[20:100, 60:68] = 20
    cam = np.zeros((128, 128), dtype=np.float32)
    cam[20:100, 50:80] = 0.85

    res = compute_crack_metrology(img, cam, is_cracked=True, confidence=0.94)
    assert res["has_crack"] is True
    assert res["max_width_px"] >= 6.0
    assert res["length_px"] >= 50.0
    assert res["orientation_category"] == "Transverse (Vertical)"
    assert res["severity_level"] == "severe"
