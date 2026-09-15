import {
  AgencyProfileData,
  AgencyIncident,
  AgencyResponder,
  AgencyVehicle,
  AgencyResource,
  AgencyActivityItem,
} from '../types/agency';

export const MOCK_AGENCY_PROFILE: AgencyProfileData = {
  agencyName: 'Tiptur Fire & Rescue',
  isVerified: true,
  agencyType: 'Fire & Rescue Service',
  registrationId: 'AGY-FT-024',
  operatingRegion: 'Tiptur Sector 4 & Industrial Zone',
  baseLocation: 'Central Fire Station, Station Road, Tiptur',
  contactDesk: '+91 (08134) 250-911 (Emergency Operations Desk)',
  capabilities: [
    'Fire Suppression & Structure Extinguishing',
    'Urban Search & Rescue (USAR)',
    'Building Collapse Extraction',
    'Emergency Evacuation & Transport',
    'Hazmat First Response',
  ],
  activeCapacityText: 'Normal Operating Capacity (8 Units Available)',
};

export const MOCK_AGENCY_INCIDENTS: AgencyIncident[] = [];

export const MOCK_AGENCY_RESPONDERS: AgencyResponder[] = [
  {
    id: 'R-102',
    name: 'Captain Arjun Mehta',
    role: 'Fire Captain',
    skillSet: ['Command Dispatch', 'Structural Firefighting', 'Hazmat Level 2'],
    status: 'Available',
    phone: '+91 98765-43210',
  },
  {
    id: 'R-103',
    name: 'Rahul Sharma',
    role: 'Rescue Specialist',
    skillSet: ['USAR Collapse Extraction', 'Heavy Machinery Operator', 'Rope Rescue'],
    status: 'En Route',
    currentAssignment: 'INC-1025 Highway Collision',
    phone: '+91 98765-43211',
  },
  {
    id: 'R-104',
    name: 'Dr. Meena Patel',
    role: 'Paramedic',
    skillSet: ['Trauma Triage', 'Advanced Life Support', 'Pediatric Care'],
    status: 'Available',
    phone: '+91 98765-43212',
  },
  {
    id: 'R-105',
    name: 'Vikram Singh',
    role: 'Equipment Operator',
    skillSet: ['High-Pressure Pump', 'Aerial Ladder Operator', 'Vehicle Maintenance'],
    status: 'Available',
    phone: '+91 98765-43213',
  },
  {
    id: 'R-106',
    name: 'Priya Nair',
    role: 'Hazmat Specialist',
    skillSet: ['Chemical Neutralization', 'Gas Telemetry Monitoring', 'Decontamination'],
    status: 'On Scene',
    currentAssignment: 'INC-1026 Urban Flood',
    phone: '+91 98765-43214',
  },
];

export const MOCK_AGENCY_VEHICLES: AgencyVehicle[] = [
  {
    id: 'FIRE-01',
    code: 'FR-04',
    name: 'Heavy Pumper Fire Engine #04',
    type: 'Fire Engine',
    capacity: '4000 Liters Water + 300L Foam',
    equipmentSummary: 'Pumper Truck, High-Pressure Hoses, Thermal Camera',
    status: 'Available',
    coordinates: { x: 30, y: 35 },
  },
  {
    id: 'RES-02',
    code: 'SR-09',
    name: 'Structural Collapse Rescue Rig #09',
    type: 'Rescue Vehicle',
    capacity: '5 Crew Members + Heavy Cutters',
    equipmentSummary: 'Hydraulic Cutters, Airbags, Concrete Saw',
    status: 'Responding',
    currentAssignment: 'INC-1025 Highway Collision',
    coordinates: { x: 72, y: 28 },
  },
  {
    id: 'AMB-04',
    code: 'MED-12',
    name: 'Advanced Life Support Ambulance #12',
    type: 'Ambulance',
    capacity: '2 Stretcher Patients + ALS Doctor',
    equipmentSummary: 'Defibrillator, Ventilator, Trauma Medical Kit',
    status: 'Available',
    coordinates: { x: 68, y: 35 },
  },
  {
    id: 'RES-05',
    code: 'HW-02',
    name: 'High-Water Inundation Rig #02',
    type: 'Command Unit',
    capacity: '8 Passenger Evacuation Capacity',
    equipmentSummary: 'Inflatable Raft, High-Capacity Submersible Pump',
    status: 'Available',
    coordinates: { x: 35, y: 76 },
  },
];

export const MOCK_AGENCY_RESOURCES: AgencyResource[] = [
  {
    id: 'res-1',
    name: 'Self-Contained Breathing Apparatus (SCBA)',
    category: 'Safety',
    availableCount: 12,
    totalCount: 15,
    unitLabel: 'sets',
    isLowStock: false,
    minThreshold: 5,
  },
  {
    id: 'res-2',
    name: 'Hydraulic Cutter & Spreader Kits',
    category: 'Rescue',
    availableCount: 2,
    totalCount: 3,
    unitLabel: 'kits',
    isLowStock: true, // Warning!
    minThreshold: 2,
  },
  {
    id: 'res-3',
    name: 'Advanced Trauma First Aid Kits',
    category: 'Medical',
    availableCount: 18,
    totalCount: 20,
    unitLabel: 'kits',
    isLowStock: false,
    minThreshold: 5,
  },
  {
    id: 'res-4',
    name: 'Heavy Duty Rescue Stretchers',
    category: 'Medical',
    availableCount: 7,
    totalCount: 10,
    unitLabel: 'units',
    isLowStock: false,
    minThreshold: 3,
  },
];

export const MOCK_AGENCY_ACTIVITIES: AgencyActivityItem[] = [];
