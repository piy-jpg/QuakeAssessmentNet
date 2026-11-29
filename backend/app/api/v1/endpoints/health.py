"""
System Health and Environment Diagnostic Endpoints
"""

import torch
from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.schemas.inspection import HealthResponse
from backend.app.services.inference_service import inference_service

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthResponse)
def check_health():
    """Diagnostic health check endpoint verifying hardware and AI model status."""
    return HealthResponse(
        status="healthy",
        project=settings.PROJECT_NAME,
        version=settings.VERSION,
        device=str(inference_service.device),
        torch_version=torch.__version__,
        active_model=f"{inference_service.active_model_name} (v{inference_service.active_model_version})",
    )
