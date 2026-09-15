import React, { useState } from 'react';
import { VolunteerProvider, useVolunteer } from '../context/VolunteerContext';
import { VolunteerShell } from '../components/volunteer/VolunteerShell';
import { VolunteerTab } from '../components/volunteer/VolunteerSidebar';
import { VolunteerOverview } from '../components/volunteer/VolunteerOverview';
import { VolunteerProfile } from '../components/volunteer/VolunteerProfile';
import { VolunteerSkills } from '../components/volunteer/VolunteerSkills';
import { AssistanceOpportunities } from '../components/volunteer/AssistanceOpportunities';
import { AssistanceDetail } from '../components/volunteer/AssistanceDetail';
import { AssignmentStatus } from '../components/volunteer/AssignmentStatus';
import { AssignmentHistory } from '../components/volunteer/AssignmentHistory';
import { AvailabilityControl } from '../components/volunteer/AvailabilityControl';
import { OperatingArea } from '../components/volunteer/OperatingArea';
import { SafetyCenter } from '../components/volunteer/SafetyCenter';
import { VolunteerNotifications } from '../components/volunteer/VolunteerNotifications';
import { VolunteerActivity } from '../components/volunteer/VolunteerActivity';

const VolunteerPageContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<VolunteerTab>('overview');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  const { incidents } = useVolunteer();
  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId) || null;

  return (
    <VolunteerShell activeTab={activeTab} onSelectTab={setActiveTab}>
      
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <VolunteerOverview
            onGoToAssistance={() => setActiveTab('assistance')}
            onGoToActiveAssignment={() => setActiveTab('my-assignments')}
          />
          <AssistanceOpportunities onSelectIncident={(id) => setSelectedIncidentId(id)} />
          <VolunteerProfile />
        </div>
      )}

      {/* NEARBY ASSISTANCE OPPORTUNITIES TAB */}
      {activeTab === 'assistance' && (
        <div className="space-y-8">
          <AssistanceOpportunities onSelectIncident={(id) => setSelectedIncidentId(id)} />
          <OperatingArea />
        </div>
      )}

      {/* MY ASSIGNMENTS TAB */}
      {activeTab === 'my-assignments' && (
        <div className="space-y-8">
          <AssignmentStatus />
          <AssignmentHistory />
        </div>
      )}

      {/* SKILLS & VERIFICATION TAB */}
      {activeTab === 'skills' && (
        <div className="space-y-8">
          <VolunteerSkills />
          <VolunteerProfile />
        </div>
      )}

      {/* AVAILABILITY CONTROL TAB */}
      {activeTab === 'availability' && (
        <div className="space-y-8">
          <AvailabilityControl />
          <OperatingArea />
        </div>
      )}

      {/* ACTIVITY AUDIT STREAM TAB */}
      {activeTab === 'activity' && (
        <div className="space-y-8">
          <VolunteerActivity />
          <VolunteerNotifications />
        </div>
      )}

      {/* SAFETY CENTER TAB */}
      {activeTab === 'safety' && (
        <div className="space-y-8">
          <SafetyCenter />
        </div>
      )}

      {/* Assistance Request Match Detail Side Drawer */}
      <AssistanceDetail
        incident={selectedIncident}
        onClose={() => setSelectedIncidentId(null)}
      />

    </VolunteerShell>
  );
};

export const VolunteerPage: React.FC = () => {
  return (
    <VolunteerProvider>
      <VolunteerPageContent />
    </VolunteerProvider>
  );
};
