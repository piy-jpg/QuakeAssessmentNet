"""
PDF Report Generation Service for Structural Inspections
Uses ReportLab to generate publication-grade engineering inspection reports.
"""

import os
from pathlib import Path
from datetime import datetime
from typing import Dict, Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image as RLImage,
    KeepTogether,
    HRFlowable,
)

from backend.app.core.config import settings
from backend.app.db.models import Inspection


class ReportService:
    @staticmethod
    def generate_inspection_pdf(inspection: Inspection) -> Path:
        """
        Generate a professional PDF inspection report and return its file path.
        """
        pdf_filename = f"report_{inspection.id}.pdf"
        pdf_path = settings.REPORTS_DIR / pdf_filename

        doc = SimpleDocTemplate(
            str(pdf_path),
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=24,
            textColor=colors.HexColor("#0f172a"),
        )
        subtitle_style = ParagraphStyle(
            "ReportSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#64748b"),
        )
        section_style = ParagraphStyle(
            "ReportSection",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=13,
            leading=17,
            textColor=colors.HexColor("#1e293b"),
            spaceBefore=10,
            spaceAfter=6,
        )
        body_style = ParagraphStyle(
            "ReportBody",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#334155"),
        )
        disclaimer_style = ParagraphStyle(
            "ReportDisclaimer",
            parent=styles["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=8,
            leading=11,
            textColor=colors.HexColor("#dc2626"),
        )

        elements = []

        # Header Title
        elements.append(Paragraph("QuakeAssessmentNet", title_style))
        elements.append(Paragraph("AI-Assisted Structural Health & Concrete Crack Visual Inspection Report", subtitle_style))
        elements.append(Spacer(1, 8))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#2563eb"), spaceAfter=12))

        # Metadata Table
        is_cracked = inspection.predicted_class.lower() == "cracked"
        status_color = "#dc2626" if is_cracked else "#16a34a"
        status_text = f"<font color='{status_color}'><b>{inspection.predicted_class.upper()}</b></font>"

        meta_data = [
            [
                Paragraph("<b>Inspection ID:</b>", body_style),
                Paragraph(inspection.id, body_style),
                Paragraph("<b>Date & Time:</b>", body_style),
                Paragraph(inspection.created_at.strftime("%Y-%m-%d %H:%M:%S UTC"), body_style),
            ],
            [
                Paragraph("<b>Assigned AI Model:</b>", body_style),
                Paragraph(f"{inspection.model_name} (v{inspection.model_version})", body_style),
                Paragraph("<b>Inference Latency:</b>", body_style),
                Paragraph(f"{inspection.inference_time_ms:.1f} ms", body_style),
            ],
            [
                Paragraph("<b>Classification Result:</b>", body_style),
                Paragraph(status_text, body_style),
                Paragraph("<b>Model Confidence:</b>", body_style),
                Paragraph(f"{inspection.confidence * 100:.1f}%", body_style),
            ],
            [
                Paragraph("<b>Original File:</b>", body_style),
                Paragraph(inspection.original_filename, body_style),
                Paragraph("<b>Structure Element:</b>", body_style),
                Paragraph(inspection.structure_type.title(), body_style),
            ],
        ]

        meta_table = Table(meta_data, colWidths=[110, 160, 110, 160])
        meta_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
            ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 14))

        # Visual Inspection Images: Original + Grad-CAM Heatmap
        elements.append(Paragraph("Visual Evidence & Explainability Heatmap", section_style))

        img_cells = []
        orig_img_path = Path(inspection.image_path)
        grad_img_path = Path(inspection.gradcam_path) if inspection.gradcam_path else None

        img_w, img_h = 240, 240
        c1 = Paragraph("<i>Original Image Missing</i>", body_style)
        if orig_img_path.exists():
            c1 = RLImage(str(orig_img_path), width=img_w, height=img_h)

        c2 = Paragraph("<i>Grad-CAM Visualization Pending</i>", body_style)
        if grad_img_path and grad_img_path.exists():
            c2 = RLImage(str(grad_img_path), width=img_w, height=img_h)

        images_table = Table([
            [Paragraph("<b>Original Uploaded Surface</b>", body_style), Paragraph("<b>Grad-CAM Defect Localization Heatmap</b>", body_style)],
            [c1, c2],
        ], colWidths=[270, 270])
        images_table.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 4),
        ]))
        elements.append(images_table)
        elements.append(Spacer(1, 14))

        # Probability Distribution Table
        elements.append(Paragraph("Classification Probability Analysis", section_style))
        import json
        probs = {"cracked": 0.0, "uncracked": 0.0}
        try:
            probs = json.loads(inspection.probabilities_json)
        except Exception:
            pass

        prob_table_data = [
            [Paragraph("<b>Category</b>", body_style), Paragraph("<b>Probability Score</b>", body_style), Paragraph("<b>Assessment Indication</b>", body_style)],
            [
                Paragraph("Cracked / Defective", body_style),
                Paragraph(f"{probs.get('cracked', 0.0) * 100:.2f}%", body_style),
                Paragraph("Structural fissure, surface cleavage, or shear cracking detected", body_style),
            ],
            [
                Paragraph("Uncracked / Sound Concrete", body_style),
                Paragraph(f"{probs.get('uncracked', 0.0) * 100:.2f}%", body_style),
                Paragraph("Continuous matrix, surface roughness, or non-crack texture", body_style),
            ],
        ]
        prob_table = Table(prob_table_data, colWidths=[150, 110, 280])
        prob_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
            ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(prob_table)
        elements.append(Spacer(1, 14))

        # Crack Metrology & Physical Geometry Table
        elements.append(Paragraph("Crack Metrology & ACI 224R-01 Severity Quantification", section_style))
        sev_color = "#dc2626" if getattr(inspection, "severity_level", "none") == "severe" else ("#f59e0b" if getattr(inspection, "severity_level", "none") == "moderate" else "#16a34a")
        
        gps_str = f"{inspection.latitude:.5f}° N, {inspection.longitude:.5f}° E" if (inspection.latitude and inspection.longitude) else "No EXIF GPS (Untagged)"
        
        metrology_data = [
            [
                Paragraph("<b>ACI 224R Severity:</b>", body_style),
                Paragraph(f"<font color='{sev_color}'><b>{getattr(inspection, 'severity_level', 'none').upper()}</b></font>", body_style),
                Paragraph("<b>Maximum Crack Width:</b>", body_style),
                Paragraph(f"{getattr(inspection, 'max_crack_width_px', 0.0):.1f} px", body_style),
            ],
            [
                Paragraph("<b>Estimated Crack Length:</b>", body_style),
                Paragraph(f"{getattr(inspection, 'crack_length_px', 0.0):.1f} px", body_style),
                Paragraph("<b>Mean Crack Width:</b>", body_style),
                Paragraph(f"{getattr(inspection, 'mean_crack_width_px', 0.0):.1f} px", body_style),
            ],
            [
                Paragraph("<b>Dominant Orientation:</b>", body_style),
                Paragraph(f"{getattr(inspection, 'orientation_category', 'None')} ({getattr(inspection, 'orientation_angle', 0.0):.1f}°)", body_style),
                Paragraph("<b>Inspection Mode:</b>", body_style),
                Paragraph("Drone 4K Tiled Orthomosaic" if getattr(inspection, "is_tiled", False) else "Standard Specimen Scan", body_style),
            ],
            [
                Paragraph("<b>Epistemic Uncertainty:</b>", body_style),
                Paragraph(f"Var: {getattr(inspection, 'uncertainty_variance', 0.0):.5f} (σ={getattr(inspection, 'uncertainty_std', 0.0):.3f})", body_style),
                Paragraph("<b>Geospatial Coordinates:</b>", body_style),
                Paragraph(gps_str, body_style),
            ],
        ]
        metro_table = Table(metrology_data, colWidths=[130, 140, 130, 140])
        metro_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
            ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        elements.append(metro_table)
        elements.append(Spacer(1, 14))

        # Engineer Notes / Observations
        elements.append(Paragraph("Engineering Field Notes", section_style))
        notes_text = inspection.notes if inspection.notes else "No inspector comments provided at time of analysis."
        elements.append(Paragraph(notes_text, body_style))
        elements.append(Spacer(1, 14))

        # Automated Repair Cost & Material Bill of Quantities (ACI 546R-14)
        elements.append(Paragraph("Automated Repair Cost & Material Bill of Quantities (ACI 546R-14)", section_style))

        from ml.src.explainability.estimator import compute_repair_estimation
        repair_data = None
        if getattr(inspection, "repair_estimation_json", None):
            try:
                repair_data = json.loads(inspection.repair_estimation_json)
            except Exception:
                pass
        if not repair_data:
            repair_data = compute_repair_estimation(
                is_cracked=(inspection.predicted_class == "cracked"),
                severity_level=getattr(inspection, "severity_level", "none") or "none",
                max_width_px=float(getattr(inspection, "max_crack_width_px", 0.0) or 0.0),
                mean_width_px=float(getattr(inspection, "mean_crack_width_px", 0.0) or 0.0),
                length_px=float(getattr(inspection, "crack_length_px", 0.0) or 0.0),
                orientation_cat=getattr(inspection, "orientation_category", "None") or "None",
                is_tiled=bool(getattr(inspection, "is_tiled", False) or False),
            )

        if repair_data.get("remediation_required", False):
            boq_table_data = [
                [
                    Paragraph("<b>Item #</b>", body_style),
                    Paragraph("<b>Repair Specification & Material Description</b>", body_style),
                    Paragraph("<b>Quantity</b>", body_style),
                    Paragraph("<b>Unit Rate (USD)</b>", body_style),
                    Paragraph("<b>Total (USD)</b>", body_style),
                    Paragraph("<b>Total (INR)</b>", body_style),
                ]
            ]
            for item in repair_data.get("bill_of_quantities", []):
                boq_table_data.append([
                    Paragraph(item.get("item_no", "-"), body_style),
                    Paragraph(item.get("description", "-"), body_style),
                    Paragraph(item.get("quantity", "-"), body_style),
                    Paragraph(item.get("unit_rate_usd", "-"), body_style),
                    Paragraph(f"${item.get('total_usd', 0.0):.2f}", body_style),
                    Paragraph(f"₹{item.get('total_inr', 0.0):,.0f}", body_style),
                ])
            boq_table_data.append([
                Paragraph("<b>TOTAL</b>", body_style),
                Paragraph(f"<b>Estimated Budget ({repair_data.get('urgency', 'Scheduled')})</b>", body_style),
                Paragraph("-", body_style),
                Paragraph("-", body_style),
                Paragraph(f"<b>${repair_data.get('total_cost_usd', 0.0):.2f}</b>", body_style),
                Paragraph(f"<b>₹{repair_data.get('total_cost_inr', 0.0):,.0f}</b>", body_style),
            ])
            boq_table = Table(boq_table_data, colWidths=[40, 220, 70, 70, 70, 70])
            boq_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#e2e8f0")),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]))
            elements.append(boq_table)
        else:
            elements.append(Paragraph("Sound structural concrete matrix. Surface intact; no polymer injection or structural shoring required.", body_style))
        elements.append(Spacer(1, 14))

        # Regulatory & Safety Disclaimer
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0"), spaceAfter=8))
        disclaimer = (
            "<b>STATUTORY DISCLAIMER & LIMITATION OF LIABILITY:</b> "
            "This report is generated by QuakeAssessmentNet for academic research and preliminary visual screening purposes only. "
            "Automated visual inspection algorithms cannot evaluate internal reinforcement degradation, rebar corrosion, subsurface voids, "
            "or foundational load-bearing integrity. Under no circumstances should this report be interpreted as a warranty of structural "
            "safety or certification of building habitability. All structural assessments must be verified through physical on-site "
            "examination by a certified Professional Structural Engineer (PE / SE)."
        )
        elements.append(Paragraph(disclaimer, disclaimer_style))

        doc.build(elements)
        return pdf_path
