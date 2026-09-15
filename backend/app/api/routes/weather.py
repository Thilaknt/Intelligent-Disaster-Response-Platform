import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, Query
from app.services.weather_service import fetch_current_weather

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/weather", tags=["Weather Intelligence"])

@router.get("/current", response_model=Dict[str, Any])
def get_current_weather_telemetry(
    lat: float = Query(13.2650, description="Latitude of the location"),
    lon: float = Query(76.4760, description="Longitude of the location")
):
    """
    Returns live Open-Meteo weather intelligence telemetry for specified coordinates (defaults to Tiptur region).
    """
    return fetch_current_weather(lat=lat, lon=lon)
