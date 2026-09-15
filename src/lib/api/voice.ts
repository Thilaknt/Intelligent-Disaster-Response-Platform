const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export interface TranscriptionResponse {
  success: boolean;
  transcript: string;
  language: string;
  model: string;
  duration_seconds?: number;
  error_message?: string;
}

export async function transcribeAudio(audioBlob: Blob, language?: string): Promise<TranscriptionResponse> {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'voice_report.webm');
  if (language) {
    formData.append('language', language);
  }

  const response = await fetch(`${API_BASE_URL}/ai/transcribe`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Voice API Error (${response.status}): ${errorText || response.statusText}`);
  }

  return response.json();
}
