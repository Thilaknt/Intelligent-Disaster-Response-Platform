import os
import re
import logging
from typing import Optional, NamedTuple
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)

class RouteResult(NamedTuple):
    route_available: bool
    distance_meters: float
    duration_seconds: Optional[float]
    distance_text: str
    duration_text: str

class GoogleRoutesService:
    def __init__(self):
        self.api_key = (
            os.getenv("GOOGLE_MAPS_API_KEY") 
            or getattr(settings, "GOOGLE_MAPS_API_KEY", "") 
            or ""
        ).strip().strip('"')
        self.endpoint = "https://routes.googleapis.com/directions/v2:computeRoutes"
        self.timeout_seconds = 2.5

    async def calculate_route(
        self,
        origin_lat: float,
        origin_lon: float,
        dest_lat: float,
        dest_lon: float,
        fallback_distance_meters: float,
    ) -> RouteResult:
        """
        Queries Google Routes API for real driving distance and duration.
        If Routes API is unavailable, unconfigured, or times out, returns safe fallback
        with route_available=False, duration_seconds=None, duration_text='ETA Unavailable'.
        NEVER fabricates fake ETA.
        """
        fallback_dist_km = fallback_distance_meters / 1000.0
        fallback_dist_text = f"{fallback_dist_km:.1f} km"

        if not self.api_key:
            logger.debug("GOOGLE_MAPS_API_KEY is not configured. Google Routes API skipped.")
            return RouteResult(
                route_available=False,
                distance_meters=fallback_distance_meters,
                duration_seconds=None,
                distance_text=fallback_dist_text,
                duration_text="ETA Unavailable",
            )

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": "routes.duration,routes.distanceMeters",
        }

        payload = {
            "origin": {
                "location": {
                    "latLng": {
                        "latitude": origin_lat,
                        "longitude": origin_lon,
                    }
                }
            },
            "destination": {
                "location": {
                    "latLng": {
                        "latitude": dest_lat,
                        "longitude": dest_lon,
                    }
                }
            },
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(self.endpoint, headers=headers, json=payload)

            if response.status_code == 200:
                data = response.json()
                routes = data.get("routes", [])
                if routes:
                    primary_route = routes[0]
                    dist_meters = float(primary_route.get("distanceMeters", fallback_distance_meters))
                    
                    # Duration format from Routes API v2 is like "360s" or "360.5s"
                    duration_raw = primary_route.get("duration", "")
                    duration_seconds = None
                    if duration_raw:
                        match = re.match(r"^([0-9]+(?:\.[0-9]+)?)s?$", duration_raw)
                        if match:
                            duration_seconds = float(match.group(1))

                    if duration_seconds is not None:
                        minutes = max(1, round(duration_seconds / 60.0))
                        duration_text = f"{minutes} min"
                    else:
                        duration_text = "ETA Unavailable"

                    dist_km = dist_meters / 1000.0
                    return RouteResult(
                        route_available=True,
                        distance_meters=dist_meters,
                        duration_seconds=duration_seconds,
                        distance_text=f"{dist_km:.1f} km",
                        duration_text=duration_text,
                    )

            logger.warning(
                f"Google Routes API call returned status {response.status_code}. Using safe fallback."
            )

        except httpx.TimeoutException:
            logger.warning("Google Routes API timed out. Using safe fallback without fake ETA.")
        except Exception as e:
            logger.warning(f"Google Routes API request failed: {e}. Using safe fallback without fake ETA.")

        return RouteResult(
            route_available=False,
            distance_meters=fallback_distance_meters,
            duration_seconds=None,
            distance_text=fallback_dist_text,
            duration_text="ETA Unavailable",
        )

routes_service = GoogleRoutesService()
