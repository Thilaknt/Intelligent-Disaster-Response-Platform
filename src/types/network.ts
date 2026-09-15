export type PriorityLevel = 'P1' | 'P2' | 'P3';

export type UnitType = 'Fire Rescue' | 'Medical Emergency' | 'Search & Rescue' | 'Evacuation Support' | 'Hazmat Team';

export type UnitStatus = 'Available' | 'En Route' | 'Dispatched' | 'On Scene';

export interface Incident {
  id: string;
  title: string;
  category: string;
  priority: PriorityLevel;
  priorityLabel: string;
  locationName: string;
  coordinates: { x: number; y: number };
  status: 'Active' | 'Assigned' | 'Resolved';
  reportedAt: string;
  affectedCountEstimate: string;
  requiredCapabilities: UnitType[];
  description: string;
}

export interface AgencyUnit {
  id: string;
  agencyName: string;
  code: string;
  type: UnitType;
  status: UnitStatus;
  distanceKm: number;
  etaMinutes: number;
  personnelCount: number;
  equipmentSummary: string;
  coordinates: { x: number; y: number };
  isVerified: boolean;
}

export interface NetworkNode {
  id: string;
  label: string;
  type: 'incident' | 'agency' | 'unit' | 'volunteer' | 'command';
  status: 'critical' | 'active' | 'standby' | 'ready';
  x: number; // Percentage coordinate for canvas
  y: number;
  details?: string;
  connections: string[]; // Connected node IDs
}

export interface AIReportTransformation {
  rawText: string;
  source: 'Citizen Mobile App' | 'Emergency Call (Voice-to-Text)' | 'Social Telemetry';
  timestamp: string;
  extractedDisaster: string;
  extractedPriority: PriorityLevel;
  extractedPriorityText: string;
  possibleAffected: string;
  locationIdentified: string;
  requiredServices: UnitType[];
  confidenceScore: number; // e.g. 91
  recommendedAction: string;
}

export interface SystemStat {
  label: string;
  value: string;
  trend?: string;
  subtext: string;
}

export interface ProcessStage {
  number: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  keyFeature: string;
  iconName: string;
}
