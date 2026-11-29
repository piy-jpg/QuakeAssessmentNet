"""
QuakeAssessmentNet Backend Configuration Settings
"""

import os
from pathlib import Path
from pydantic import BaseModel


class Settings(BaseModel):
    PROJECT_NAME: str = "QuakeAssessmentNet"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    # Base Directories
    BASE_DIR: Path = Path(__file__).resolve().parents[3]
    STORAGE_DIR: Path = BASE_DIR / "backend" / "storage"
    UPLOADS_DIR: Path = STORAGE_DIR / "uploads"
    GRADCAM_DIR: Path = STORAGE_DIR / "gradcam"
    REPORTS_DIR: Path = STORAGE_DIR / "reports"

    # ML Checkpoints
    CHECKPOINTS_DIR: Path = BASE_DIR / "ml" / "checkpoints"
    EXPERIMENTS_DIR: Path = BASE_DIR / "ml" / "experiments"

    # Database: Supports PostgreSQL or local SQLite fallback
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{BASE_DIR / 'backend' / 'quakeassessment.db'}"
    )

    # Hardware Device: auto-detect mps/cuda/cpu
    DEVICE: str = os.getenv("DEVICE", "auto")

    # Security
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "*"
    ]
    MAX_UPLOAD_SIZE_MB: int = 20

    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()

# Ensure storage directories exist
settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
settings.GRADCAM_DIR.mkdir(parents=True, exist_ok=True)
settings.REPORTS_DIR.mkdir(parents=True, exist_ok=True)
