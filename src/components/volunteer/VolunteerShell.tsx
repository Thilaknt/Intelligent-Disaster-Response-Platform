import React, { useState } from 'react';
import { VolunteerSidebar, VolunteerTab } from './VolunteerSidebar';
import { VolunteerTopbar } from './VolunteerTopbar';
import { Menu, X, HeartHandshake, Compass, CheckSquare, Award } from 'lucide-react';

interface VolunteerShellProps {
  children: React.ReactNode;
  activeTab: VolunteerTab;
  onSelectTab: (tab: VolunteerTab) => void;
}

export const VolunteerShell: React.FC<VolunteerShellProps> = ({
  children,
  activeTab,
  onSelectTab,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0A192F] flex font-sans antialiased">
      
      {/* Desktop Left Sidebar */}
      <div className="hidden lg:block shrink-0">
        <VolunteerSidebar activeTab={activeTab} onSelectTab={onSelectTab} />
      </div>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header Bar */}
        <VolunteerTopbar activeTab={activeTab} />

        {/* Mobile Header Menu Trigger */}
        <div className="lg:hidden bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xs">ResQ AI Volunteer</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-slate-900 text-white p-4 space-y-2 border-b border-slate-800">
            <button
              onClick={() => { onSelectTab('overview'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold bg-slate-800"
            >
              Overview
            </button>
            <button
              onClick={() => { onSelectTab('assistance'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              Nearby Assistance
            </button>
            <button
              onClick={() => { onSelectTab('my-assignments'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              My Assignments
            </button>
            <button
              onClick={() => { onSelectTab('skills'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              Skills & Verification
            </button>
            <button
              onClick={() => { onSelectTab('availability'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              Availability
            </button>
            <button
              onClick={() => { onSelectTab('activity'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              Activity Log
            </button>
            <button
              onClick={() => { onSelectTab('safety'); setMobileMenuOpen(false); }}
              className="w-full text-left py-2 px-3 rounded-lg text-xs font-bold hover:bg-slate-800"
            >
              Safety Center
            </button>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {children}
        </main>

      </div>
    </div>
  );
};
