import React, { createContext, useContext, useState } from 'react';
import {
  VolunteerProfileData,
  VolunteerSkill,
  VolunteerAvailability,
  VolunteerAssignmentStatus,
  VolunteerIncident,
  VolunteerAssignment,
  VolunteerNotification,
  VolunteerActivityItem,
} from '../types/volunteer';
import {
  MOCK_VOLUNTEER_PROFILE,
  MOCK_VOLUNTEER_SKILLS,
  MOCK_VOLUNTEER_INCIDENTS,
  MOCK_VOLUNTEER_ASSIGNMENT_HISTORY,
  MOCK_VOLUNTEER_NOTIFICATIONS,
  MOCK_VOLUNTEER_ACTIVITIES,
} from '../data/mockVolunteer';

interface VolunteerContextType {
  profile: VolunteerProfileData;
  availability: VolunteerAvailability;
  skills: VolunteerSkill[];
  incidents: VolunteerIncident[];
  activeAssignment: VolunteerAssignment | null;
  assignmentHistory: any[];
  notifications: VolunteerNotification[];
  activities: VolunteerActivityItem[];
  operatingRadiusKm: number;
  setAvailability: (status: VolunteerAvailability) => void;
  acceptAssignment: (incidentId: string, role: string) => void;
  advanceAssignmentStatus: () => void;
  setOperatingRadiusKm: (radius: number) => void;
  markNotificationRead: (id: string) => void;
}

const VolunteerContext = createContext<VolunteerContextType | undefined>(undefined);

export const VolunteerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile] = useState<VolunteerProfileData>(MOCK_VOLUNTEER_PROFILE);
  const [availability, setAvailabilityState] = useState<VolunteerAvailability>('AVAILABLE');
  const [skills] = useState<VolunteerSkill[]>(MOCK_VOLUNTEER_SKILLS);
  const [incidents, setIncidents] = useState<VolunteerIncident[]>(MOCK_VOLUNTEER_INCIDENTS);
  const [activeAssignment, setActiveAssignment] = useState<VolunteerAssignment | null>(null);
  const [assignmentHistory, setAssignmentHistory] = useState<any[]>(MOCK_VOLUNTEER_ASSIGNMENT_HISTORY);
  const [notifications, setNotifications] = useState<VolunteerNotification[]>(MOCK_VOLUNTEER_NOTIFICATIONS);
  const [activities, setActivities] = useState<VolunteerActivityItem[]>(MOCK_VOLUNTEER_ACTIVITIES);
  const [operatingRadiusKm, setOperatingRadiusKm] = useState<number>(10);

  const addActivity = (eventText: string, incidentId?: string, type: VolunteerActivityItem['type'] = 'status_change') => {
    const newActivity: VolunteerActivityItem = {
      id: `act-vol-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      eventText,
      incidentId,
      type,
    };
    setActivities((prev) => [newActivity, ...prev]);
  };

  const addNotification = (title: string, message: string, type: VolunteerNotification['type']) => {
    const newNotif: VolunteerNotification = {
      id: `notif-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      title,
      message,
      type,
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const setAvailability = (status: VolunteerAvailability) => {
    setAvailabilityState(status);
    addActivity(`Availability status set to ${status}`, undefined, 'availability');
    if (status === 'UNAVAILABLE') {
      addNotification(
        'AVAILABILITY UPDATED',
        'Your status is now UNAVAILABLE. You will not receive new requests.',
        'update'
      );
    }
  };

  const acceptAssignment = (incidentId: string, role: string) => {
    const targetIncident = incidents.find((i) => i.id === incidentId);
    if (!targetIncident) return;

    const newAssignment: VolunteerAssignment = {
      assignmentId: `VOL-2026-00${Math.floor(40 + Math.random() * 50)}`,
      incidentId: targetIncident.id,
      incidentTitle: targetIncident.title,
      role: role || 'First Aid & Evacuation Support',
      locationName: targetIncident.locationName,
      coordinates: targetIncident.coordinates,
      status: 'ASSIGNED',
      assignedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      etaMinutes: 8,
      distanceRemainingKm: targetIncident.distanceKm,
      matchedSkills: targetIncident.requiredSkills,
    };

    setActiveAssignment(newAssignment);
    addActivity(`Accepted assistance request ${targetIncident.id} (${role})`, targetIncident.id, 'assignment');
    addNotification('ASSIGNMENT ACCEPTED', `Assigned as ${role} for ${targetIncident.title}.`, 'match');
  };

  const advanceAssignmentStatus = () => {
    if (!activeAssignment) return;

    const statusOrder: VolunteerAssignmentStatus[] = [
      'ASSIGNED',
      'EN_ROUTE',
      'ARRIVED',
      'ASSISTING',
      'COMPLETED',
    ];

    const currentIndex = statusOrder.indexOf(activeAssignment.status);
    if (currentIndex < 0 || currentIndex >= statusOrder.length - 1) return;

    const nextStatus = statusOrder[currentIndex + 1];

    if (nextStatus === 'COMPLETED') {
      // Add to completed history and clear active assignment
      const completedRecord = {
        assignmentId: activeAssignment.assignmentId,
        incidentId: activeAssignment.incidentId,
        incidentTitle: activeAssignment.incidentTitle,
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        role: activeAssignment.role,
        status: 'Completed',
      };

      setAssignmentHistory((prev) => [completedRecord, ...prev]);
      setActiveAssignment(null);
      addActivity(`Assistance completed for ${activeAssignment.incidentId}`, activeAssignment.incidentId, 'completion');
      addNotification('ASSIGNMENT COMPLETED', `Thank you for supporting ${activeAssignment.incidentTitle}.`, 'update');
    } else {
      setActiveAssignment((prev) => (prev ? {
        ...prev,
        status: nextStatus,
        distanceRemainingKm: nextStatus === 'EN_ROUTE' ? 1.2 : nextStatus === 'ARRIVED' ? 0 : prev.distanceRemainingKm,
        etaMinutes: nextStatus === 'EN_ROUTE' ? 5 : nextStatus === 'ARRIVED' ? 0 : prev.etaMinutes,
      } : null));

      addActivity(`Marked assignment as ${nextStatus.replace('_', ' ')}`, activeAssignment.incidentId, 'status_change');
      addNotification('STATUS UPDATED', `Assignment status updated to ${nextStatus.replace('_', ' ')}.`, 'update');
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  return (
    <VolunteerContext.Provider
      value={{
        profile,
        availability,
        skills,
        incidents,
        activeAssignment,
        assignmentHistory,
        notifications,
        activities,
        operatingRadiusKm,
        setAvailability,
        acceptAssignment,
        advanceAssignmentStatus,
        setOperatingRadiusKm,
        markNotificationRead,
      }}
    >
      {children}
    </VolunteerContext.Provider>
  );
};

export const useVolunteer = () => {
  const context = useContext(VolunteerContext);
  if (!context) {
    throw new Error('useVolunteer must be used within a VolunteerProvider');
  }
  return context;
};
