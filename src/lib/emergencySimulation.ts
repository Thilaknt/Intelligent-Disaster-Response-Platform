import { EmergencyIncidentReport } from '../types/emergency';
import { DEFAULT_MOCK_LOCATION } from '../data/mockEmergency';

export function generateIncidentId(): string {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `INC-2026-${randomNum}`;
}

export function createInitialReport(method = 'SOS' as const): EmergencyIncidentReport {
  const clientIncidentId = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `client-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  let defaultDisasterType = '';
  if (method === 'SOS') defaultDisasterType = 'SOS Distress';
  else if (method === 'TEXT') defaultDisasterType = 'Emergency Incident';
  else if (method === 'VOICE') defaultDisasterType = 'Voice Emergency';
  else if (method === 'MEDIA') defaultDisasterType = 'Visual Evidence Report';

  return {
    clientIncidentId,
    method,
    disasterType: defaultDisasterType,
    description: '',
    voiceTranscript: '',
    voiceDurationSeconds: 0,
    hasVoiceRecording: false,
    mediaFiles: [],
    location: { ...DEFAULT_MOCK_LOCATION },
    reportedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    priority: 'P1',
    sosHoldCompleted: false,
  };
}

export function formatTimeSeconds(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
