"""
Pydantic Schemas for API Requests and Responses
"""

from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class ProbabilityBreakdown(BaseModel):
    cracked: float = Field(..., description="Probability of damage/crack [0.0 - 1.0]")
    uncracked: float = Field(..., description="Probability of sound/uncracked [0.0 - 1.0]")


class CrackMetrology(BaseModel):
    has_crack: bool = False
    severity_level: str = "none"
    severity_description: str = ""
    max_width_px: float = 0.0
    mean_width_px: float = 0.0
    length_px: float = 0.0
    orientation_angle_deg: float = 0.0
    orientation_category: str = "None"
    crack_area_px: int = 0
    crack_density_percent: float = 0.0


class EpistemicUncertainty(BaseModel):
    variance: float = 0.0
    std_dev: float = 0.0
    is_ambiguous: bool = False
    safety_advisory: str = "Confidence verified within safety tolerance."


class GeospatialLocation(BaseModel):
    has_gps: bool = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    altitude: Optional[float] = None


class RepairBOQItem(BaseModel):
    item_no: str
    description: str
    quantity: str
    unit_rate_usd: str
    unit_rate_inr: str
    total_usd: float
    total_inr: float


class RepairEstimation(BaseModel):
    remediation_required: bool = False
    method_code: str = "NONE"
    method_title: str = "Sound Concrete — No Remediation Required"
    method_specification: str = ""
    urgency: str = "None"
    urgency_days: int = 0
    resin_volume_liters: float = 0.0
    ports_count: int = 0
    capping_mortar_kg: float = 0.0
    cfrp_area_sqm: float = 0.0
    total_cost_usd: float = 0.0
    total_cost_inr: float = 0.0
    bill_of_quantities: List[RepairBOQItem] = []


class InspectionResponse(BaseModel):
    id: str
    original_filename: str
    image_url: str
    gradcam_url: Optional[str] = None
    predicted_class: str
    confidence: float
    probabilities: ProbabilityBreakdown
    model_name: str
    model_version: str
    inference_time_ms: float
    structure_type: str
    notes: Optional[str] = None
    created_at: datetime
    disclaimer: str

    # Advanced Engineering Intelligence
    metrology: Optional[CrackMetrology] = None
    uncertainty: Optional[EpistemicUncertainty] = None
    location: Optional[GeospatialLocation] = None
    repair_estimation: Optional[RepairEstimation] = None
    is_tiled: bool = False
    tiled_details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


class InspectionListResponse(BaseModel):
    total: int
    items: List[InspectionResponse]


class DashboardStatsResponse(BaseModel):
    total_inspections: int
    total_cracked: int
    total_uncracked: int
    crack_rate_percent: float
    avg_inference_time_ms: float
    structure_breakdown: Dict[str, int]
    recent_inspections: List[InspectionResponse]
    active_model_name: str
    active_model_version: str


class ModelMetrics(BaseModel):
    accuracy: float
    f1_score: float
    precision: float
    recall: float
    roc_auc: float


class ModelInfoResponse(BaseModel):
    id: str
    name: str
    version: str
    architecture: str
    dataset: str
    labeled_fraction: str
    metrics: ModelMetrics
    is_active: bool
    checkpoint_available: bool


class ExperimentBenchmarkItem(BaseModel):
    model_name: str
    labeled_fraction: str
    accuracy: float
    f1_score: float
    precision: float
    recall: float
    roc_auc: float
    latency_ms: float


class HealthResponse(BaseModel):
    status: str
    project: str
    version: str
    device: str
    torch_version: str
    active_model: str
