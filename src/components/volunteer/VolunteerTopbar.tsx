import React, { useState } from 'react';
import { Bell, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';
import { VolunteerTab } from './VolunteerSidebar';

interface VolunteerTopbarProps {
  activeTab: VolunteerTab;
}

export const VolunteerTopbar: React.FC<VolunteerTopbarProps> = ({ activeTab }) => {
  const {
    profile,
    availability,
    setAvailability,
    notifications,
    markNotificationRead,
  } = useVolunteer();

  const [showNotifications, setShowNotifications] = useState<boolean>(false);

  const getTitle = () => {
    switch (activeTab) {
      case 'overview':
        return 'Volunteer Overview';
      case 'assistance':
        return 'Assistance Opportunities Near You';
      case 'my-assignments':
        return 'My Volunteer Assignments';
      case 'skills':
        return 'Skills & Verification Registry';
      case 'availability':
        return 'Availability & Readiness Control';
      case 'activity':
        return 'Volunteer Activity Audit Stream';
      case 'safety':
        return 'Volunteer Safety & Command Guidelines';
      default:
        return 'Volunteer Portal';
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-2xs">
      
      {/* Title */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          {getTitle()}
        </h1>
        <p className="text-xs text-slate-500 font-medium">
          Verified Community Response Channel • Tiptur Sector
        </p>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        
        {/* Availability Toggle Selector */}
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value as any)}
          className={`text-xs font-mono font-extrabold px-3 py-1.5 rounded-xl border cursor-pointer focus:outline-hidden transition-all ${
            availability === 'AVAILABLE'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-slate-100 text-slate-700 border-slate-300'
          }`}
        >
          <option value="AVAILABLE">● AVAILABLE</option>
          <option value="UNAVAILABLE">○ UNAVAILABLE</option>
        </select>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors relative cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
            )}
          </button>

          {/* Notifications Dropdown Tray */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 space-y-3 z-50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  NOTIFICATIONS ({unreadCount} UNREAD)
                </span>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => markNotificationRead(n.id)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      n.isRead
                        ? 'bg-slate-50 border-slate-100 text-slate-600'
                        : 'bg-emerald-50/60 border-emerald-200 text-slate-900 font-semibold'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-800 text-[10px] uppercase font-mono">
                        {n.title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{n.timestamp}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Volunteer Identity & Verification Badge */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            {profile.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div className="hidden sm:flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xs text-slate-900">
                {profile.name}
              </span>
              <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded flex items-center gap-0.5">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> VERIFIED
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              Volunteer {profile.id}
            </span>
          </div>
        </div>

      </div>

    </header>
  );
};
