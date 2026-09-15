// Web Speech API TypeScript Declarations
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export type EmergencyStage =
  | 'REPORT_METHOD'
  | 'SOS'
  | 'TEXT'
  | 'VOICE'
  | 'MEDIA'
  | 'LOCATION'
  | 'REVIEW'
  | 'PROCESSING'
  | 'COORDINATION'
  | 'RESPONDER_ASSIGNED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'RESOLVED';

export type ReportMethod = 'SOS' | 'TEXT' | 'VOICE' | 'MEDIA';

export type VoiceStatus = 'IDLE' | 'REQUESTING_PERMISSION' | 'RECORDING' | 'PAUSED' | 'STOPPED' | 'ERROR';

export interface LocationData {
  address: string;
  city: string;
  coordinates: { lat: number; lng: number };
  accuracyMeters: number;
  status: 'Location available' | 'Updating...' | 'Manual Entry';
}

export interface MediaAttachment {
  id: string;
  file: File | null;
  name: string;
  sizeMb: number;
  type: 'image' | 'video';
  previewUrl: string;
  status: 'Ready for analysis' | 'Uploading' | 'Error';
}

export interface EmergencyIncidentReport {
  id?: string;
  clientIncidentId?: string;
  method: ReportMethod;
  disasterType: string;
  description: string;
  voiceTranscript?: string;
  voiceDurationSeconds?: number;
  hasVoiceRecording?: boolean;
  mediaFiles: MediaAttachment[];
  location: LocationData;
  reportedAt: string;
  priority: 'P1' | 'P2' | 'P3';
  sosHoldCompleted: boolean;
}

export interface IncidentTimelineStep {
  id: string;
  title: string;
  status: 'completed' | 'current' | 'upcoming';
  timestamp?: string;
  detail?: string;
}

export interface ResponderUnit {
  id: string;
  name: string;
  type: string;
  distanceKm: number;
  etaMinutes: number;
  status: 'Available' | 'Assigned' | 'En Route' | 'Arrived' | 'Responding';
  coordinates: { x: number; y: number };
  currentSpeedKmh?: number;
}

export interface EmergencyErrorState {
  code: 'LOCATION_UNAVAILABLE' | 'MEDIA_TOO_LARGE' | 'INVALID_FILE_TYPE' | 'MIC_DENIED' | 'SUBMISSION_FAILED';
  message: string;
  actionText?: string;
}
