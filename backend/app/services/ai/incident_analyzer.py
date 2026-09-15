import logging
from typing import Optional
from PIL import Image
from app.services.ai.schemas import IncidentAnalysis
from app.services.ai.gemini_service import gemini_service

logger = logging.getLogger(__name__)

class IncidentAnalyzer:
    async def analyze_incident(
        self,
        text: Optional[str] = None,
        transcript: Optional[str] = None,
        image: Optional[Image.Image] = None,
    ) -> IncidentAnalysis:
        logger.info("Executing operational incident AI triage analysis...")
        return await gemini_service.generate_incident_analysis(text=text, transcript=transcript, image=image)

incident_analyzer = IncidentAnalyzer()
