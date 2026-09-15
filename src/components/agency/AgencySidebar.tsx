import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Flame,
  Network,
  Package,
  Users,
  Building2,
  Activity,
  ArrowLeft,
  X,
  RefreshCw,
  HeartHandshake,
} from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export type AgencyTab =
  | 'overview'
  | 'incidents'
  | 'network'
  | 'resources'
  | 'responders'
  | 'contributors'
  | 'profile'
  | 'activity';

interface AgencySidebarProps {
  activeTab: AgencyTab;
  onSelectTab: (tab: AgencyTab) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const AgencySidebar: React.FC<AgencySidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
}) => {
  const navigate = useNavigate();
  const { operationalStatus } = useAgency();

  const navItems = [
    { id: 'overview' as AgencyTab, label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'incidents' as AgencyTab, label: 'Incidents', icon: <Flame className="w-4 h-4" />, badge: '4 Active' },
    { id: 'network' as AgencyTab, label: 'Response Network', icon: <Network className="w-4 h-4" /> },
    { id: 'resources' as AgencyTab, label: 'Resources & Fleet', icon: <Package className="w-4 h-4" />, badge: '1 Low' },
    { id: 'responders' as AgencyTab, label: 'Responders', icon: <Users className="w-4 h-4" /> },
    { id: 'contributors' as AgencyTab, label: 'Community Heroes', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'profile' as AgencyTab, label: 'Agency Profile', icon: <Building2 className="w-4 h-4" /> },
    { id: 'activity' as AgencyTab, label: 'Activity Log', icon: <Activity className="w-4 h-4" /> },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/70 z-40 lg:hidden backdrop-blur-xs"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-950 text-slate-300 border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Top Brand Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400 flex items-center justify-center shadow-md">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base text-white tracking-tight">
                    ResQ AI
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase px-1 rounded bg-slate-900 border border-slate-800">
                    AGENCY
                  </span>
                </div>
                <span className="text-[9px] font-bold tracking-wider text-cyan-400 uppercase -mt-0.5">
                  DISASTER RESPONSE
                </span>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Return to Public Site */}
          <div className="p-3 border-b border-slate-800/80">
            <button
              onClick={() => navigate('/')}
              className="w-full py-1.5 px-3 text-xs font-semibold text-slate-400 hover:text-slate-200 bg-slate-900/80 hover:bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Portal
              </span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-cyan-400' : 'text-slate-500'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                        item.badge.includes('Low')
                          ? 'bg-amber-950 text-amber-400 border border-amber-800'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Agency Operational Status */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/90">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                OPERATIONAL STATUS
              </span>
              <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {operationalStatus}
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800 pt-2">
              <span className="flex items-center gap-1">
                <RefreshCw className="w-3 h-3 text-slate-600" /> Synced
              </span>
              <span className="font-mono">just now</span>
            </div>
          </div>
        </div>

      </aside>
    </>
  );
};
