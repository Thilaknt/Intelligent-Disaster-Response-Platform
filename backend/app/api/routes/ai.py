import os
import io
import tempfile
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from typing import Optional
from PIL import Image
from app.services.ai.schemas import IncidentAnalysis, TextAnalysisRequest
from app.services.ai.incident_analyzer import incident_analyzer
from app.services.ai.whisper_service import whisper_service, TranscriptionResult

router = APIRouter(prefix="/ai", tags=["ResQ AI Analysis"])

ALLOWED_AUDIO_EXTENSIONS = {".webm", ".wav", ".mp3", ".m4a", ".mp4", ".ogg"}
MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB

@router.post("/analyze/text", response_model=IncidentAnalysis)
async def analyze_incident_text(payload: TextAnalysisRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Incident text input cannot be empty."
        )
    return await incident_analyzer.analyze_incident(text=payload.text)

@router.post("/analyze", response_model=IncidentAnalysis)
async def analyze_incident_multimodal(
    text: Optional[str] = Form(None),
    transcript: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
):
    if not text and not transcript and not image:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least one evidence intake field (text, transcript, or image) must be provided."
        )

    pil_image = None
    if image:
        if not image.content_type or not image.content_type.startswith("image/"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported media file type. Please upload a valid image (JPEG, PNG, WEBP)."
            )

        contents = await image.read()
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image file size exceeds maximum limit of 10 MB."
            )

        try:
            pil_image = Image.open(io.BytesIO(contents))
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not decode uploaded image content."
            )

    return await incident_analyzer.analyze_incident(text=text, transcript=transcript, image=pil_image)

@router.post("/transcribe", response_model=TranscriptionResult)
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: Optional[str] = Form(None),
):
    if not audio:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Audio file field is required."
        )

    # 1. Inspect filename & extension
    ext = os.path.splitext(audio.filename or "audio.webm")[1].lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS and not (audio.content_type and "audio" in audio.content_type):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported audio format. Supported formats: WEBM, WAV, MP3, M4A, MP4, OGG."
        )

    # 2. File size validation (Max 25 MB)
    contents = await audio.read()
    if len(contents) > MAX_AUDIO_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Audio file is too large. Maximum size is 25 MB."
        )

    # 3. Create Temporary File with guaranteed cleanup
    suffix = ext if ext in ALLOWED_AUDIO_EXTENSIONS else ".webm"
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        temp_file.write(contents)
        temp_file.close()

        result = await whisper_service.transcribe(temp_file.name, language=language)
        return result

    finally:
        if os.path.exists(temp_file.name):
            try:
                os.remove(temp_file.name)
            except Exception:
                pass

@router.post("/analyze/voice")
async def analyze_voice_incident(
    audio: UploadFile = File(...),
    language: Optional[str] = Form(None),
):
    transcription = await transcribe_audio(audio=audio, language=language)
    if not transcription.success or not transcription.transcript:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Audio transcription failed: {transcription.error_message or 'No speech detected'}"
        )

    analysis = await incident_analyzer.analyze_incident(transcript=transcription.transcript)
    return {
        "transcript": transcription.transcript,
        "language": transcription.language,
        "analysis": analysis,
    }
