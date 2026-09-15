export type OperationalStatus = 'AVAILABLE' | 'LIMITED' | 'BUSY' | 'OFFLINE';

export type IncidentPriority = 'P1' | 'P2' | 'P3';

export type AgencyIncidentStatus =
  | 'AWAITING_RESPONSE'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'RESPONDING'
  | 'RESOLVED';

export interface AgencyIncident {
  id: string;
  title: string;
  category: 'Commercial Fire' | 'Road Accident' | 'Urban Flood' | 'Medical Emergency' | 'Structural Collapse';
  priority: IncidentPriority;
  priorityLabel: string;
  locationName: string;
  distanceKm: number;
  coordinates: { x: number; y: number }; // Visual percentage on map
  reportedAt: string;
  reportedTimeAgo: string;
  requiredCapabilities: string[];
  status: AgencyIncidentStatus;
  description: string;
  source: 'Citizen SOS Report' | 'Emergency 911 Hotline' | 'Sensors Telemetry';
  evidence: {
    hasImage: boolean;
    hasVoice: boolean;
    hasGps: boolean;
    imageUrl?: string;
    voiceTranscript?: string;
  };
  capabilityMatchScore: number; // e.g. 95%
  matchedReason: {
    equipmentMatch: string;
    etaMinutes: number;
    capacityStatus: string;
  };
  assignedResponderUnit?: string;
  assignedResponderId?: string;
  declineReason?: string;
  reporterName?: string;
  reportedByUserId?: string | null;
  latitude?: number;
  longitude?: number;
  mediaItems?: any[];
  aiAnalysisData?: any;
  aiAnalysisStatus?: string;
  activeAssignment?: any;
  assignmentTimeline?: any[];
}

export interface AgencyResponder {
  id: string;
  name: string;
  role: 'Fire Captain' | 'Rescue Specialist' | 'Paramedic' | 'Hazmat Specialist' | 'Equipment Operator';
  skillSet: string[];
  status: 'Available' | 'En Route' | 'On Scene' | 'Off Duty';
  currentAssignment?: string;
  avatarUrl?: string;
  phone: string;
}

export interface AgencyVehicle {
  id: string;
  code: string;
  name: string;
  type: 'Fire Engine' | 'Rescue Vehicle' | 'Ambulance' | 'Evacuation Bus' | 'Command Unit';
  capacity: string;
  equipmentSummary: string;
  status: 'Available' | 'Responding' | 'Maintenance' | 'Assigned';
  currentAssignment?: string;
  coordinates?: { x: number; y: number };
}

export interface AgencyResource {
  id: string;
  name: string;
  category: 'Safety' | 'Rescue' | 'Medical' | 'Transport';
  availableCount: number;
  totalCount: number;
  unitLabel: string;
  isLowStock: boolean;
  minThreshold: number;
}

export interface AgencyActivityItem {
  id: string;
  timestamp: string;
  eventText: string;
  incidentId?: string;
  type: 'request' | 'status_change' | 'responder' | 'system' | 'resolution';
}

export interface AgencyProfileData {
  agencyName: string;
  isVerified: boolean;
  agencyType: string;
  registrationId: string;
  operatingRegion: string;
  baseLocation: string;
  contactDesk: string;
  capabilities: string[];
  activeCapacityText: string;
}
