"""
Dashboard Statistics API Endpoints
Aggregates live database metrics, inspection counts, and system activity.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from backend.app.db.database import get_db
from backend.app.db.models import Inspection
from backend.app.schemas.inspection import DashboardStatsResponse
from backend.app.api.v1.endpoints.inspections import format_inspection_response
from backend.app.services.inference_service import inference_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Retrieve real aggregated metrics for the dashboard view."""
    total = db.query(func.count(Inspection.id)).scalar() or 0
    cracked = db.query(func.count(Inspection.id)).filter(Inspection.predicted_class == "cracked").scalar() or 0
    uncracked = total - cracked

    crack_rate = (cracked / total * 100.0) if total > 0 else 0.0

    avg_time = db.query(func.avg(Inspection.inference_time_ms)).scalar() or 0.0

    # Group by structural element
    structure_counts = {}
    struct_query = db.query(Inspection.structure_type, func.count(Inspection.id)).group_by(Inspection.structure_type).all()
    for s_type, cnt in struct_query:
        key = s_type if s_type else "unspecified"
        structure_counts[key] = cnt

    # Ensure default keys
    for k in ["deck", "pavement", "wall", "unspecified"]:
        if k not in structure_counts:
            structure_counts[k] = 0

    recent_items = (
        db.query(Inspection)
        .order_by(desc(Inspection.created_at))
        .limit(6)
        .all()
    )

    return DashboardStatsResponse(
        total_inspections=total,
        total_cracked=cracked,
        total_uncracked=uncracked,
        crack_rate_percent=round(crack_rate, 1),
        avg_inference_time_ms=round(float(avg_time), 1),
        structure_breakdown=structure_counts,
        recent_inspections=[format_inspection_response(item) for item in recent_items],
        active_model_name=inference_service.active_model_name,
        active_model_version=inference_service.active_model_version,
    )
