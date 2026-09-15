import logging
from datetime import datetime
from typing import Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.core.config import settings
from app.core.redis import check_redis_connection
from app.core.websocket import websocket_manager
from app.services.weather_service import fetch_current_weather
from app.services.cap_service import fetch_external_sachet_alerts

logger = logging.getLogger(__name__)

def check_system_health(db: Session) -> Dict[str, Any]:
    """
    Evaluates granular system health across platform components.
    Optional dependency failures (Gemini, Weather, SACHET) mark components
    as DEGRADED / UNAVAILABLE without bringing down the core application status.
    """
    components: Dict[str, str] = {
        "application": "HEALTHY",
        "database": "HEALTHY",
        "gemini": "HEALTHY",
        "weather": "HEALTHY",
        "sachet": "HEALTHY",
        "websocket": "HEALTHY",
    }

    # 1. Database Check
    try:
        db.execute(text("SELECT 1"))
    except Exception as db_err:
        logger.error(f"Database health check failed: {db_err}")
        components["database"] = "UNAVAILABLE"

    # 2. Gemini API Check (Optional)
    if not settings.GEMINI_API_KEY:
        components["gemini"] = "DEGRADED"

    # 3. Weather Service Check (Optional)
    try:
        w_data = fetch_current_weather(settings.TIPTUR_DEMO_LATITUDE, settings.TIPTUR_DEMO_LONGITUDE)
        if not w_data or "Fallback" in w_data.get("source", ""):
            components["weather"] = "DEGRADED"
    except Exception:
        components["weather"] = "DEGRADED"

    # 4. SACHET Service Check (Optional)
    try:
        feed = fetch_external_sachet_alerts()
        if not feed:
            components["sachet"] = "DEGRADED"
    except Exception:
        components["sachet"] = "DEGRADED"

    # Overall system status remains HEALTHY if Application & Database are operational
    is_core_healthy = components["application"] == "HEALTHY" and components["database"] == "HEALTHY"
    has_degradation = any(v in ["DEGRADED", "UNAVAILABLE"] for k, v in components.items() if k not in ["application", "database"])

    overall_status = "HEALTHY" if is_core_healthy and not has_degradation else ("DEGRADED" if is_core_healthy else "UNHEALTHY")

    return {
        "status": overall_status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "components": components,
        "active_websocket_connections": len(websocket_manager.active_connections)
    }
