"""
Model Management & Model Laboratory Endpoints
Allows inspecting model checkpoints, metrics, and selecting the active model.
"""

import json
from pathlib import Path
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.schemas.inspection import ModelInfoResponse, ModelMetrics
from backend.app.services.inference_service import inference_service

router = APIRouter(prefix="/models", tags=["Models"])


def discover_models() -> List[Dict[str, Any]]:
    """Scan experiments directory and checkpoints to discover trained models."""
    models_list = []

    # Model definitions
    catalog = [
        {
            "id": "quakeassessmentnet-10",
            "name": "QuakeAssessmentNet (Proposed)",
            "version": "1.0.0",
            "architecture": "ResNet-18 + EMA Teacher + Pseudo-Label Masking",
            "dataset": "SDNET2018",
            "labeled_fraction": "10%",
            "checkpoint": settings.BASE_DIR / "ml" / "experiments" / "quakeassessmentnet_10%" / "checkpoints" / "best_model.pt",
            "metrics_file": settings.BASE_DIR / "ml" / "experiments" / "quakeassessmentnet_10%" / "test_metrics.json",
        },
        {
            "id": "supervised-10",
            "name": "Supervised Baseline",
            "version": "1.0.0",
            "architecture": "ResNet-18",
            "dataset": "SDNET2018",
            "labeled_fraction": "10%",
            "checkpoint": settings.BASE_DIR / "ml" / "experiments" / "supervised_10%" / "checkpoints" / "best_model.pt",
            "metrics_file": settings.BASE_DIR / "ml" / "experiments" / "supervised_10%" / "test_metrics.json",
        },
        {
            "id": "pseudo-label-10",
            "name": "Pseudo-Labeling (Confidence Thresholded)",
            "version": "1.0.0",
            "architecture": "ResNet-18 + Self-Training",
            "dataset": "SDNET2018",
            "labeled_fraction": "10%",
            "checkpoint": settings.BASE_DIR / "ml" / "experiments" / "pseudo_label_10%" / "checkpoints" / "best_model.pt",
            "metrics_file": settings.BASE_DIR / "ml" / "experiments" / "pseudo_label_10%" / "test_metrics.json",
        },
        {
            "id": "mean-teacher-10",
            "name": "Mean Teacher",
            "version": "1.0.0",
            "architecture": "ResNet-18 + Teacher EMA Consistency",
            "dataset": "SDNET2018",
            "labeled_fraction": "10%",
            "checkpoint": settings.BASE_DIR / "ml" / "experiments" / "mean_teacher_10%" / "checkpoints" / "best_model.pt",
            "metrics_file": settings.BASE_DIR / "ml" / "experiments" / "mean_teacher_10%" / "test_metrics.json",
        },
    ]

    for item in catalog:
        m = {
            "id": item["id"],
            "name": item["name"],
            "version": item["version"],
            "architecture": item["architecture"],
            "dataset": item["dataset"],
            "labeled_fraction": item["labeled_fraction"],
            "checkpoint_available": item["checkpoint"].exists(),
            "is_active": (inference_service.active_model_name in item["name"]),
            "metrics": {
                "accuracy": 0.0,
                "f1_score": 0.0,
                "precision": 0.0,
                "recall": 0.0,
                "roc_auc": 0.0,
            },
        }
        if item["metrics_file"].exists():
            try:
                with open(item["metrics_file"], "r") as f:
                    data = json.load(f)
                    m["metrics"] = {
                        "accuracy": data.get("accuracy", 0.0),
                        "f1_score": data.get("f1", 0.0),
                        "precision": data.get("precision", 0.0),
                        "recall": data.get("recall", 0.0),
                        "roc_auc": data.get("roc_auc", 0.0),
                    }
            except Exception:
                pass
        models_list.append(m)

    return models_list


@router.get("", response_model=List[ModelInfoResponse])
def get_models():
    """Retrieve catalog of AI models and their research metrics."""
    items = discover_models()
    response = []
    for m in items:
        response.append(
            ModelInfoResponse(
                id=m["id"],
                name=m["name"],
                version=m["version"],
                architecture=m["architecture"],
                dataset=m["dataset"],
                labeled_fraction=m["labeled_fraction"],
                metrics=ModelMetrics(
                    accuracy=m["metrics"]["accuracy"],
                    f1_score=m["metrics"]["f1_score"],
                    precision=m["metrics"]["precision"],
                    recall=m["metrics"]["recall"],
                    roc_auc=m["metrics"]["roc_auc"],
                ),
                is_active=m["is_active"],
                checkpoint_available=m["checkpoint_available"],
            )
        )
    return response


@router.post("/{model_id}/activate")
def activate_model(model_id: str):
    """Switch the active inference model to the requested checkpoint."""
    catalog = discover_models()
    target = next((m for m in catalog if m["id"] == model_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Model ID not found")

    ckpt_map = {
        "quakeassessmentnet-10": (settings.BASE_DIR / "ml" / "experiments" / "quakeassessmentnet_10%" / "checkpoints" / "best_model.pt", "QuakeAssessmentNet"),
        "supervised-10": (settings.BASE_DIR / "ml" / "experiments" / "supervised_10%" / "checkpoints" / "best_model.pt", "Supervised ResNet-18"),
        "pseudo-label-10": (settings.BASE_DIR / "ml" / "experiments" / "pseudo_label_10%" / "checkpoints" / "best_model.pt", "Pseudo-Labeling"),
        "mean-teacher-10": (settings.BASE_DIR / "ml" / "experiments" / "mean_teacher_10%" / "checkpoints" / "best_model.pt", "Mean Teacher"),
    }

    if model_id not in ckpt_map or not ckpt_map[model_id][0].exists():
        raise HTTPException(status_code=400, detail=f"Checkpoint for {model_id} has not been trained yet.")

    ckpt_path, name = ckpt_map[model_id]
    inference_service.load_checkpoint(ckpt_path, model_name=name)

    return {
        "message": f"Successfully activated model: {name}",
        "model_id": model_id,
        "model_name": name,
    }
