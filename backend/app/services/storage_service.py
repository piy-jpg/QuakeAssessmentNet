"""
File Storage and Upload Handling Service
"""

import os
import uuid
import shutil
from typing import Tuple, Optional
from pathlib import Path
from fastapi import UploadFile, HTTPException
from PIL import Image

from backend.app.core.config import settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


class StorageService:
    @staticmethod
    def validate_image_file(file: UploadFile):
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{ext}'. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
            )

    @staticmethod
    async def save_uploaded_image(file: UploadFile) -> Tuple[Path, str]:
        StorageService.validate_image_file(file)

        ext = Path(file.filename or "upload.jpg").suffix.lower()
        file_id = str(uuid.uuid4())
        saved_filename = f"{file_id}{ext}"
        destination_path = settings.UPLOADS_DIR / saved_filename

        try:
            with open(destination_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)

            # Validate that PIL can read the image
            with Image.open(destination_path) as img:
                img.verify()
        except Exception as e:
            if destination_path.exists():
                destination_path.unlink()
            raise HTTPException(status_code=400, detail=f"Corrupted or invalid image file: {str(e)}")

        return destination_path, saved_filename

    @staticmethod
    def extract_gps_coordinates(image_path: Path) -> Tuple[Optional[float], Optional[float], Optional[float]]:
        """
        Extracts Latitude, Longitude, and Altitude from EXIF tags if present.
        """
        try:
            from PIL.ExifTags import TAGS, GPSTAGS
            with Image.open(image_path) as img:
                exif = img._getexif()
                if not exif:
                    return None, None, None
                gps_info = {}
                for tag, value in exif.items():
                    decoded = TAGS.get(tag, tag)
                    if decoded == "GPSInfo":
                        for t in value:
                            sub_decoded = GPSTAGS.get(t, t)
                            gps_info[sub_decoded] = value[t]

                if not gps_info:
                    return None, None, None

                def convert_to_degrees(value):
                    d = float(value[0])
                    m = float(value[1])
                    s = float(value[2])
                    return d + (m / 60.0) + (s / 3600.0)

                lat = None
                lon = None
                alt = None

                if "GPSLatitude" in gps_info and "GPSLatitudeRef" in gps_info:
                    lat = convert_to_degrees(gps_info["GPSLatitude"])
                    if gps_info["GPSLatitudeRef"] != "N":
                        lat = -lat

                if "GPSLongitude" in gps_info and "GPSLongitudeRef" in gps_info:
                    lon = convert_to_degrees(gps_info["GPSLongitude"])
                    if gps_info["GPSLongitudeRef"] != "E":
                        lon = -lon

                if "GPSAltitude" in gps_info:
                    alt = float(gps_info["GPSAltitude"])

                return lat, lon, alt
        except Exception:
            return None, None, None
