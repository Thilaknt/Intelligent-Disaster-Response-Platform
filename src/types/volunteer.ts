export type VerificationStatus = 'VERIFIED' | 'PENDING' | 'REJECTED';

export type VolunteerAvailability = 'AVAILABLE' | 'UNAVAILABLE';

export type VolunteerAssignmentStatus =
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'ASSISTING'
  | 'COMPLETED'
  | 'DECLINED';

export interface VolunteerSkill {
  id: string;
  name: string;
  category: 'First Aid' | 'Flood Relief' | 'Community Support' | 'Search & Rescue' | 'Logistics';
  status: VerificationStatus;
  lastVerifiedDate?: string;
  issuer?: string;
}

export interface VolunteerProfileData {
  id: string; // e.g. "V-014"
  name: string;
  avatarUrl?: string;
  verificationStatus: VerificationStatus;
  trainingSummary: string[];
  experienceYears: number;
  operatingArea: string;
  preferredRadiusKm: number;
  phone: string;
  email: string;
}

export interface VolunteerIncident {
  id: string;
  title: string;
  category: 'Urban Flood' | 'Commercial Fire' | 'Community Evacuation' | 'Road Accident' | 'Medical Crisis';
  priority: 'P1' | 'P2' | 'P3';
  priorityLabel: string;
  locationName: string;
  distanceKm: number;
  coordinates: { x: number; y: number };
  peopleAffectedCount: number;
  activeUnitsCount: number;
  requiredSkills: string[];
  isVolunteerEligible: boolean;
  ineligibleReason?: string;
  description: string;
  reportedTimeAgo: string;
}

export interface VolunteerAssignment {
  assignmentId: string; // e.g. "VOL-2026-0042"
  incidentId: string;
  incidentTitle: string;
  role: string;
  locationName: string;
  coordinates: { x: number; y: number };
  status: VolunteerAssignmentStatus;
  assignedAt: string;
  etaMinutes: number;
  distanceRemainingKm: number;
  matchedSkills: string[];
}

export interface VolunteerNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'request' | 'match' | 'update' | 'verification';
  isRead: boolean;
}

export interface VolunteerActivityItem {
  id: string;
  timestamp: string;
  eventText: string;
  incidentId?: string;
  type: 'availability' | 'request' | 'assignment' | 'status_change' | 'completion';
}
