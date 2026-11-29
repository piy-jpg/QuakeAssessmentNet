"""
Report Generation and Download Endpoints
"""

from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.app.db.database import get_db
from backend.app.db.models import Inspection
from backend.app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/{inspection_id}/pdf")
def download_inspection_report(inspection_id: str, db: Session = Depends(get_db)):
    """Generate and download a professional PDF inspection report."""
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found")

    try:
        pdf_path = ReportService.generate_inspection_pdf(insp)
        return FileResponse(
            path=str(pdf_path),
            filename=f"QuakeAssessment_Report_{inspection_id[:8]}.pdf",
            media_type="application/pdf",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF report: {str(e)}")
