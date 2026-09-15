import React, { useState } from 'react';
import { AgencyProvider, useAgency } from '../context/AgencyContext';
import { AgencyShell } from '../components/agency/AgencyShell';
import { AgencyTab } from '../components/agency/AgencySidebar';
import { OperationalSummary } from '../components/agency/OperationalSummary';
import { PriorityIncident } from '../components/agency/PriorityIncident';
import { ResponseMap } from '../components/agency/ResponseMap';
import { IncidentList } from '../components/agency/IncidentList';
import { IncidentDetail } from '../components/agency/IncidentDetail';
import { ResponderList } from '../components/agency/ResponderList';
import { VehicleList } from '../components/agency/VehicleList';
import { ResourceInventory } from '../components/agency/ResourceInventory';
import { AgencyProfile } from '../components/agency/AgencyProfile';
import { ActivityTimeline } from '../components/agency/ActivityTimeline';
import { CapacityAlert } from '../components/agency/CapacityAlert';
import { CommunityContributorsTab } from '../components/agency/CommunityContributorsTab';

const AgencyDashboardContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AgencyTab>('overview');
  const [inspectIncidentId, setInspectIncidentId] = useState<string | null>(null);

  const { incidents } = useAgency();
  const inspectedIncident = incidents.find((i) => i.id === inspectIncidentId) || null;

  return (
    <AgencyShell activeTab={activeTab} onSelectTab={setActiveTab}>
      
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <OperationalSummary />
          <CapacityAlert onReviewResources={() => setActiveTab('resources')} />
          <PriorityIncident onSelectIncident={(id) => setInspectIncidentId(id)} />
          <ResponseMap onSelectIncident={(id) => setInspectIncidentId(id)} />
          <IncidentList onSelectIncident={(id) => setInspectIncidentId(id)} />
        </div>
      )}

      {/* INCIDENTS TAB */}
      {activeTab === 'incidents' && (
        <div className="space-y-8">
          <PriorityIncident onSelectIncident={(id) => setInspectIncidentId(id)} />
          <IncidentList onSelectIncident={(id) => setInspectIncidentId(id)} />
        </div>
      )}

      {/* RESPONSE NETWORK TAB */}
      {activeTab === 'network' && (
        <div className="space-y-8">
          <ResponseMap onSelectIncident={(id) => setInspectIncidentId(id)} />
        </div>
      )}

      {/* RESOURCES & FLEET TAB */}
      {activeTab === 'resources' && (
        <div className="space-y-8">
          <CapacityAlert onReviewResources={() => setActiveTab('resources')} />
          <VehicleList />
          <ResourceInventory />
        </div>
      )}

      {/* RESPONDERS TAB */}
      {activeTab === 'responders' && (
        <div className="space-y-8">
          <ResponderList />
        </div>
      )}

      {/* COMMUNITY HEROES / CONTRIBUTORS TAB */}
      {activeTab === 'contributors' && (
        <div className="space-y-8">
          <CommunityContributorsTab />
        </div>
      )}

      {/* AGENCY PROFILE TAB */}
      {activeTab === 'profile' && (
        <div className="space-y-8">
          <AgencyProfile />
        </div>
      )}

      {/* ACTIVITY AUDIT STREAM TAB */}
      {activeTab === 'activity' && (
        <div className="space-y-8">
          <ActivityTimeline />
        </div>
      )}

      {/* Incident Detail / Response Request Side Drawer */}
      <IncidentDetail
        incident={inspectedIncident}
        onClose={() => setInspectIncidentId(null)}
      />

    </AgencyShell>
  );
};

export const AgencyPage: React.FC = () => {
  return (
    <AgencyProvider>
      <AgencyDashboardContent />
    </AgencyProvider>
  );
};
