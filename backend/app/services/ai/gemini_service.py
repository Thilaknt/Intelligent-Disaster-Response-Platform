import os
import json
import logging
from typing import Optional
from PIL import Image
from google import genai
from google.genai import types
from app.core.config import settings
from app.services.ai.prompts import SYSTEM_EMERGENCY_PROMPT, build_multimodal_user_prompt
from app.services.ai.schemas import IncidentAnalysis
from app.services.ai.validators import validate_and_normalize_analysis, create_fallback_analysis

logger = logging.getLogger(__name__)

class GeminiService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY") or getattr(settings, "GEMINI_API_KEY", None)
        self.model_name = os.getenv("GEMINI_MODEL") or getattr(settings, "GEMINI_MODEL", "gemini-3.7-flash")
        self.client = None

        if self.api_key:
            try:
                self.client = genai.Client(api_key=self.api_key)
                logger.info(f"Initialized Gemini Client with model '{self.model_name}'")
            except Exception as e:
                logger.warning(f"Failed to initialize Gemini Client: {e}")

    async def generate_incident_analysis(
        self,
        text: Optional[str] = None,
        transcript: Optional[str] = None,
        image: Optional[Image.Image] = None,
    ) -> IncidentAnalysis:
        
        if not self.client or not self.api_key:
            logger.warning("GEMINI_API_KEY is not set or client unavailable. Using fallback analysis.")
            return create_fallback_analysis("Report logged into operational queue. AI analysis unconfigured.")

        user_prompt = build_multimodal_user_prompt(text, transcript, is_image_present := image is not None)
        contents = []

        if image:
            contents.append(image)
        contents.append(user_prompt)

        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_EMERGENCY_PROMPT,
            response_mime_type="application/json",
            temperature=0.2,
        )

        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model_name,
                    contents=contents,
                    config=config,
                )

                if response and response.text:
                    clean_text = response.text.strip()
                    if clean_text.startswith("```json"):
                        clean_text = clean_text[7:].strip()
                    if clean_text.endswith("```"):
                        clean_text = clean_text[:-3].strip()

                    raw_data = json.loads(clean_text)
                    return validate_and_normalize_analysis(raw_data)

            except json.JSONDecodeError as err:
                logger.warning(f"Gemini response JSON decode error (attempt {attempt + 1}): {err}")
            except Exception as err:
                logger.error(f"Gemini API inference error (attempt {attempt + 1}): {err}")
                break

        return create_fallback_analysis("Report logged into operational queue. AI analysis failed or timed out.")

gemini_service = GeminiService()
