"""
SQLAlchemy ORM Database Models for QuakeAssessmentNet
"""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Boolean, Text
from backend.app.db.database import Base


class Inspection(Base):
    __tablename__ = "inspections"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    original_filename = Column(String(255), nullable=False)
    image_path = Column(String(512), nullable=False)
    gradcam_path = Column(String(512), nullable=True)
    
    predicted_class = Column(String(50), nullable=False, index=True)
    confidence = Column(Float, nullable=False)
    probabilities_json = Column(Text, nullable=False)  # JSON string
    
    model_name = Column(String(100), nullable=False)
    model_version = Column(String(50), nullable=False, default="1.0.0")
    inference_time_ms = Column(Float, nullable=False)
    
    structure_type = Column(String(50), nullable=True, default="unspecified")
    notes = Column(Text, nullable=True)

    # Crack Metrology & ACI 224R-01 Severity
    severity_level = Column(String(50), nullable=True, default="none")
    max_crack_width_px = Column(Float, nullable=True, default=0.0)
    mean_crack_width_px = Column(Float, nullable=True, default=0.0)
    crack_length_px = Column(Float, nullable=True, default=0.0)
    orientation_angle = Column(Float, nullable=True, default=0.0)
    orientation_category = Column(String(50), nullable=True, default="None")

    # Epistemic Uncertainty Estimation (Monte Carlo Dropout)
    uncertainty_variance = Column(Float, nullable=True, default=0.0)
    uncertainty_std = Column(Float, nullable=True, default=0.0)
    is_ambiguous = Column(Boolean, default=False)

    # Geospatial GIS Coordinates
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    altitude = Column(Float, nullable=True)

    # Drone High-Resolution Tiling
    is_tiled = Column(Boolean, default=False)

    # Automated Repair Cost & Material Estimation
    repair_estimation_json = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class ModelRecord(Base):
    __tablename__ = "model_records"

    id = Column(String(100), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    version = Column(String(50), nullable=False, default="1.0.0")
    architecture = Column(String(100), nullable=False, default="ResNet-18")
    dataset = Column(String(100), nullable=False, default="SDNET2018")
    labeled_fraction = Column(String(20), nullable=False)
    
    accuracy = Column(Float, nullable=False)
    f1_score = Column(Float, nullable=False)
    precision = Column(Float, nullable=False)
    recall = Column(Float, nullable=False)
    roc_auc = Column(Float, nullable=False)
    checkpoint_path = Column(String(512), nullable=False)
    is_active = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class ExperimentBenchmark(Base):
    __tablename__ = "experiment_benchmarks"

    id = Column(String(100), primary_key=True, index=True)
    model_name = Column(String(100), nullable=False)
    labeled_fraction = Column(String(20), nullable=False)
    metrics_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
