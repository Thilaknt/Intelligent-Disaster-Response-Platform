import { apiFetch } from './client';

export interface CreateIncidentPayload {
  client_incident_id?: string;
  title: string;
  incident_type: string;
  description: string;
  severity: string;
  source: string;
  location_name: string;
  latitude: number;
  longitude: number;
  location_accuracy?: number;
  voice_transcript?: string;
}

export interface BackendMediaItem {
  id: string;
  media_type: string;
  object_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

export interface BackendIncident {
  id: string;
  public_incident_id: string;
  client_incident_id?: string | null;
  ai_analysis_status?: string | null;
  ai_analysis_data?: string | null;
  title: string;
  incident_type: string;
  description: string;
  severity: string;
  status: string;
  location_name: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  capability_match_score: number;
  reported_at: string;
  reporter_name?: string;
  reported_by_user_id?: string | null;
  media_items?: BackendMediaItem[];
}

export async function createBackendIncident(payload: CreateIncidentPayload): Promise<BackendIncident> {
  return apiFetch<BackendIncident>('/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadIncidentMedia(incidentId: string, file: File, mediaType = 'image'): Promise<BackendMediaItem> {
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('media_type', mediaType);

  const res = await fetch(`${API_BASE}/incidents/${incidentId}/media`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Media upload failed: ${errText}`);
  }

  return res.json();
}

export async function getBackendIncidents(): Promise<BackendIncident[]> {
  return apiFetch<BackendIncident[]>('/incidents');
}

export async function getBackendIncidentById(id: string): Promise<BackendIncident> {
  return apiFetch<BackendIncident>(`/incidents/${id}`);
}
