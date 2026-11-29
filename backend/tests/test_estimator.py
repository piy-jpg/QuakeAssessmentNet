"""
Unit tests for Automated Repair Cost & Material Quantification (ACI 546R-14)
"""

import pytest
from ml.src.explainability.estimator import compute_repair_estimation


def test_estimator_sound_concrete():
    """Verify sound concrete requires no remediation and $0 cost."""
    res = compute_repair_estimation(
        is_cracked=False,
        severity_level="none",
        max_width_px=0.0,
        mean_width_px=0.0,
        length_px=0.0,
        orientation_cat="None"
    )
    assert res["remediation_required"] is False
    assert res["total_cost_usd"] == 0.0
    assert res["total_cost_inr"] == 0.0
    assert len(res["bill_of_quantities"]) == 0


def test_estimator_hairline_level1():
    """Verify Level 1 hairline crack receives surface sealant specification."""
    res = compute_repair_estimation(
        is_cracked=True,
        severity_level="negligible",
        max_width_px=1.2,
        mean_width_px=0.8,
        length_px=30.0,
        orientation_cat="Longitudinal (Horizontal)"
    )
    assert res["remediation_required"] is True
    assert res["method_code"] == "ACI-546R-M01"
    assert "Surface Sealant" in res["method_title"]
    assert res["total_cost_usd"] > 0.0
    assert res["cfrp_area_sqm"] == 0.0 # No CFRP for Level 1


def test_estimator_critical_shear_level3():
    """Verify Level 3 critical shear fracture includes CFRP composite reinforcement."""
    res = compute_repair_estimation(
        is_cracked=True,
        severity_level="severe",
        max_width_px=8.5,
        mean_width_px=5.0,
        length_px=250.0,
        orientation_cat="Diagonal Shear"
    )
    assert res["remediation_required"] is True
    assert res["method_code"] == "ACI-546R-M03"
    assert "CFRP" in res["method_title"]
    assert res["cfrp_area_sqm"] > 0.0
    assert res["urgency_days"] == 7
    assert res["total_cost_usd"] > 350.0
    assert res["total_cost_inr"] == round(res["total_cost_usd"] * 83.0, 2)
