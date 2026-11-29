"""
End-to-End Backend API Test Suite
Tests health, inference with real trained PyTorch checkpoint, Grad-CAM, database, and PDF report.
"""

import pytest
from pathlib import Path
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.core.config import settings

client = TestClient(app)

SAMPLE_IMAGE_PATH = settings.BASE_DIR / "ml" / "datasets" / "raw" / "SDNET2018" / "D" / "CD" / "7001-115.jpg"


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "mps" in data["device"] or "cpu" in data["device"] or "cuda" in data["device"]
    assert "QuakeAssessmentNet" in data["project"]


def test_dashboard_stats_empty():
    response = client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_inspections" in data
    assert "crack_rate_percent" in data
    assert "structure_breakdown" in data


def test_models_catalog():
    response = client.get("/api/models")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    model_names = [m["name"] for m in data]
    assert any("Supervised" in name for name in model_names)


def test_experiments_summary():
    response = client.get("/api/experiments")
    assert response.status_code == 200
    data = response.json()
    assert "fraction_comparison" in data
    assert "ablation_study" in data


def test_analyze_real_image_and_generate_report():
    assert SAMPLE_IMAGE_PATH.exists(), f"Sample image not found: {SAMPLE_IMAGE_PATH}"

    # 1. Analyze image
    with open(SAMPLE_IMAGE_PATH, "rb") as f:
        files = {"file": ("7001-115.jpg", f, "image/jpeg")}
        data = {
            "structure_type": "deck",
            "notes": "Testing visual crack detection on Bridge Deck 7001-115"
        }
        response = client.post("/api/inspections/analyze", files=files, data=data)

    assert response.status_code == 200, f"Analyze failed: {response.text}"
    result = response.json()

    assert "id" in result
    inspection_id = result["id"]
    assert result["predicted_class"] in ["cracked", "uncracked"]
    assert 0.0 <= result["confidence"] <= 1.0
    assert result["gradcam_url"] is not None
    assert result["inference_time_ms"] > 0

    # 2. Verify inspection is in dashboard and list
    list_res = client.get("/api/inspections")
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert any(item["id"] == inspection_id for item in items)

    # 3. Test PDF report download
    pdf_res = client.get(f"/api/reports/{inspection_id}/pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert len(pdf_res.content) > 1000  # Valid non-empty PDF

    # 4. Clean up inspection
    del_res = client.delete(f"/api/inspections/{inspection_id}")
    assert del_res.status_code == 200
