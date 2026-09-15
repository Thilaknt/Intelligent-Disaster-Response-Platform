import React, { useState } from 'react';
import { AgencySidebar, AgencyTab } from './AgencySidebar';
import { AgencyTopbar } from './AgencyTopbar';

interface AgencyShellProps {
  activeTab: AgencyTab;
  onSelectTab: (tab: AgencyTab) => void;
  children: React.ReactNode;
}

export const AgencyShell: React.FC<AgencyShellProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const getPageTitle = (tab: AgencyTab) => {
    switch (tab) {
      case 'overview':
        return 'Operational Overview';
      case 'incidents':
        return 'Active Incidents Directory';
      case 'network':
        return 'GIS Response Network Map';
      case 'resources':
        return 'Resource & Fleet Telemetry';
      case 'responders':
        return 'Response Team Roster';
      case 'profile':
        return 'Agency Credentials Profile';
      case 'activity':
        return 'Operational Activity Audit Stream';
      default:
        return 'Operational Overview';
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0A192F] font-sans antialiased selection:bg-cyan-100 selection:text-cyan-900">
      
      {/* Sidebar Navigation */}
      <AgencySidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area (Offset by Sidebar on Desktop) */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        
        {/* Topbar */}
        <AgencyTopbar
          pageTitle={getPageTitle(activeTab)}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {children}
        </main>

      </div>
    </div>
  );
};
