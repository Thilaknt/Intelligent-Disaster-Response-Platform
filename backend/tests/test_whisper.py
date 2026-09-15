import os
import io
import pytest
from unittest.mock import patch, AsyncMock
from app.services.ai.whisper_service import TranscriptionResult

def test_transcribe_missing_file(client):
    res = client.post("/api/ai/transcribe")
    assert res.status_code == 422

def test_transcribe_unsupported_format(client):
    files = {"audio": ("test.exe", b"invalid executable content", "application/octet-stream")}
    res = client.post("/api/ai/transcribe", files=files)
    assert res.status_code == 400
    assert "Unsupported audio format" in res.json()["detail"]

def test_transcribe_oversized_file(client):
    # Simulate >25MB file payload
    oversized_data = b"0" * (25 * 1024 * 1024 + 10)
    files = {"audio": ("large_audio.webm", oversized_data, "audio/webm")}
    res = client.post("/api/ai/transcribe", files=files)
    assert res.status_code == 413
    assert "Audio file is too large" in res.json()["detail"]

@pytest.mark.asyncio
async def test_whisper_service_mocked_transcription(client):
    mock_result = TranscriptionResult(
        success=True,
        transcript="There is heavy smoke coming from a commercial building and two people are trapped inside.",
        language="en",
        model="openai/whisper-large-v3-turbo"
    )

    with patch("app.api.routes.ai.whisper_service.transcribe", new_callable=AsyncMock) as mock_transcribe:
        mock_transcribe.return_value = mock_result

        fake_audio = io.BytesIO(b"RIFF....WAVEfmt ....data....")
        files = {"audio": ("emergency_audio.wav", fake_audio, "audio/wav")}

        res = client.post("/api/ai/transcribe", files=files)
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        assert "smoke coming from a commercial building" in data["transcript"]
        assert data["language"] == "en"

@pytest.mark.asyncio
async def test_voice_analysis_endpoint(client):
    mock_transcription = TranscriptionResult(
        success=True,
        transcript="Building fire on 3rd floor with trapped civilians.",
        language="en"
    )

    with patch("app.api.routes.ai.whisper_service.transcribe", new_callable=AsyncMock) as mock_transcribe:
        mock_transcribe.return_value = mock_transcription

        fake_audio = io.BytesIO(b"RIFF....WAVEfmt ....data....")
        files = {"audio": ("emergency_audio.webm", fake_audio, "audio/webm")}

        res = client.post("/api/ai/analyze/voice", files=files)
        assert res.status_code == 200
        data = res.json()
        assert data["transcript"] == "Building fire on 3rd floor with trapped civilians."
        assert "analysis" in data
        assert "incident_type" in data["analysis"]
