import { LocationData, ResponderUnit, IncidentTimelineStep } from '../types/emergency';

export const DEFAULT_MOCK_LOCATION: LocationData = {
  address: 'Tiptur Incident Sector',
  city: 'Tiptur',
  coordinates: { lat: 13.2555, lng: 76.4777 },
  accuracyMeters: 18,
  status: 'Location available',
};

export const HELPFUL_TEXT_PROMPTS = [
  'What happened? (Fire, flood, collapse, medical)',
  'Where inside the building/area is the emergency?',
  'Are people injured or trapped? How many?',
  'Are there immediate hazards? (Gas line, high voltage, chemicals)',
];

export const MOCK_VOICE_TRANSCRIPTION = '';

export const INITIAL_TIMELINE_STEPS: IncidentTimelineStep[] = [
  { id: '1', title: 'REPORT RECEIVED', status: 'completed', timestamp: '12:04:10' },
  { id: '2', title: 'INCIDENT STRUCTURED', status: 'completed', timestamp: '12:04:12' },
  { id: '3', title: 'RESPONSE NEEDS IDENTIFIED', status: 'completed', timestamp: '12:04:15' },
  { id: '4', title: 'SEARCHING VERIFIED SERVICES', status: 'current', detail: 'Querying nearest fire & medical units' },
  { id: '5', title: 'RESPONDER ASSIGNMENT', status: 'upcoming' },
  { id: '6', title: 'RESPONSE EN ROUTE', status: 'upcoming' },
  { id: '7', title: 'RESOLVED', status: 'upcoming' },
];

export const MOCK_MATCHED_RESPONDERS: ResponderUnit[] = [
  {
    id: 'u-fire-a',
    name: 'Fire & Rescue Unit A',
    type: 'Fire Rescue',
    distanceKm: 2.4,
    etaMinutes: 5,
    status: 'Available',
    coordinates: { x: 30, y: 35 },
    currentSpeedKmh: 48,
  },
  {
    id: 'u-med-b',
    name: 'Ambulance Unit B',
    type: 'Medical Emergency',
    distanceKm: 3.1,
    etaMinutes: 7,
    status: 'Available',
    coordinates: { x: 72, y: 30 },
    currentSpeedKmh: 52,
  },
  {
    id: 'u-rescue-c',
    name: 'Rescue Unit C',
    type: 'Search & Rescue',
    distanceKm: 4.2,
    etaMinutes: 9,
    status: 'Available',
    coordinates: { x: 45, y: 78 },
    currentSpeedKmh: 42,
  },
];
