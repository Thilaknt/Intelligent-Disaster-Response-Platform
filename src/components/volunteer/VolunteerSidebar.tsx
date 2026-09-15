import React from 'react';
import {
  HeartHandshake,
  Compass,
  CheckSquare,
  Award,
  Radio,
  Clock,
  ShieldCheck,
  ArrowLeft,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useVolunteer } from '../../context/VolunteerContext';

export type VolunteerTab =
  | 'overview'
  | 'assistance'
  | 'my-assignments'
  | 'skills'
  | 'availability'
  | 'activity'
  | 'safety';

interface VolunteerSidebarProps {
  activeTab: VolunteerTab;
  onSelectTab: (tab: VolunteerTab) => void;
}

export const VolunteerSidebar: React.FC<VolunteerSidebarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const navigate = useNavigate();
  const { availability, profile } = useVolunteer();

  const navItems: { id: VolunteerTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'assistance', label: 'Nearby Assistance', icon: <Compass className="w-4 h-4" /> },
    { id: 'my-assignments', label: 'My Assignments', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'skills', label: 'Skills & Verification', icon: <Award className="w-4 h-4" /> },
    { id: 'availability', label: 'Availability', icon: <Radio className="w-4 h-4" /> },
    { id: 'activity', label: 'Activity Log', icon: <Clock className="w-4 h-4" /> },
    { id: 'safety', label: 'Safety Center', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between h-screen sticky top-0 border-r border-slate-800 select-none">
      
      {/* Top Brand Header */}
      <div className="p-5 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-900/40">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm text-white tracking-tight">
                ResQ AI
              </span>
              <span className="text-[9px] font-bold font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                VOLUNTEER
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              DISASTER RESPONSE
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile / Return Controls */}
      <div className="p-4 border-t border-slate-800 space-y-3 bg-slate-950/60">
        <button
          onClick={() => navigate('/')}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Public Portal</span>
        </button>

        <div className="flex items-center justify-between px-2 pt-1 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                availability === 'AVAILABLE' ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'
              }`}
            />
            <span className="font-mono text-[11px] text-slate-300 font-bold">
              {availability}
            </span>
          </div>

          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded font-bold border border-emerald-800">
            {profile.id}
          </span>
        </div>
      </div>

    </aside>
  );
};
