import os
import asyncio
import logging
from typing import Optional
from pydantic import BaseModel

logger = logging.getLogger(__name__)

class TranscriptionResult(BaseModel):
    success: bool
    transcript: str
    language: Optional[str] = "en"
    model: str = "openai/whisper-large-v3-turbo"
    duration_seconds: Optional[float] = None
    error_message: Optional[str] = None

class WhisperService:
    def __init__(self):
        self.model_name = os.getenv("WHISPER_MODEL", "openai/whisper-large-v3-turbo")
        self.pipeline = None
        self._is_loading = False
        self._load_error = None

    def _init_pipeline(self):
        if self.pipeline is not None or self._load_error is not None:
            return

        try:
            import torch
            from transformers import pipeline

            # Device & dtype selection
            if torch.cuda.is_available():
                device = "cuda:0"
                torch_dtype = torch.float16
                logger.info(f"CUDA GPU detected for Whisper. Initializing model '{self.model_name}' on GPU (float16)...")
            else:
                device = "cpu"
                torch_dtype = torch.float32
                logger.info(f"GPU unavailable. Initializing Whisper model '{self.model_name}' on CPU (float32)...")

            self.pipeline = pipeline(
                "automatic-speech-recognition",
                model=self.model_name,
                device=device,
                torch_dtype=torch_dtype,
                chunk_length_s=30,
            )
            logger.info("Whisper model loaded successfully.")

        except Exception as e:
            self._load_error = str(e)
            logger.warning(f"Failed to load Whisper pipeline ({e}). Voice transcription will use fallback mode.")

    def is_available(self) -> bool:
        if self.pipeline is not None:
            return True
        try:
            self._init_pipeline()
            return self.pipeline is not None
        except Exception:
            return False

    def _sync_transcribe(self, audio_path: str, language: Optional[str] = None) -> dict:
        self._init_pipeline()
        if not self.pipeline:
            raise RuntimeError(f"Whisper model unavailable: {self._load_error or 'Pipeline uninitialized'}")

        generate_kwargs = {}
        if language and language.strip():
            generate_kwargs["language"] = language.strip()

        result = self.pipeline(
            audio_path,
            generate_kwargs=generate_kwargs if generate_kwargs else None,
            return_timestamps=True,
        )

        return result

    async def transcribe(self, audio_path: str, language: Optional[str] = None) -> TranscriptionResult:
        try:
            # Run heavy synchronous inference in background thread pool to avoid blocking FastAPI event loop
            res_dict = await asyncio.to_thread(self._sync_transcribe, audio_path, language)
            
            raw_text = ""
            if isinstance(res_dict, dict) and "text" in res_dict:
                raw_text = res_dict["text"].strip()
            elif isinstance(res_dict, str):
                raw_text = res_dict.strip()

            detected_lang = language or "en"
            return TranscriptionResult(
                success=True,
                transcript=raw_text,
                language=detected_lang,
                model=self.model_name,
            )

        except Exception as e:
            logger.error(f"Error during Whisper transcription: {e}")
            return TranscriptionResult(
                success=False,
                transcript="",
                language=language or "en",
                model=self.model_name,
                error_message=str(e),
            )

whisper_service = WhisperService()
