import React, { useState, useEffect } from 'react';
import { Menu, Bell, ShieldCheck, ChevronDown, Check, Lock, User as UserIcon } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';
import { OperationalStatus } from '../../types/agency';
import { AuthModal } from '../auth/AuthModal';
import { NotificationCenterModal } from '../notifications/NotificationCenterModal';

interface AgencyTopbarProps {
  pageTitle: string;
  onOpenMobileMenu: () => void;
}

export const AgencyTopbar: React.FC<AgencyTopbarProps> = ({
  pageTitle,
  onOpenMobileMenu,
}) => {
  const {
    profile,
    operationalStatus,
    setOperationalStatus,
    connectionStatus,
    allAgencies,
    currentAgencyId,
    switchAgency,
  } = useAgency();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [authUser, setAuthUser] = useState<any>(null);

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const fetchUnreadCount = async () => {
    try {
      const url = currentAgencyId
        ? `${API_BASE}/notifications?agency_id=${currentAgencyId}&unread_only=true`
        : `${API_BASE}/notifications?unread_only=true`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.length);
      }
    } catch {}
  };

  useEffect(() => {
    fetchUnreadCount();
  }, [currentAgencyId]);

  useEffect(() => {
    const stored = localStorage.getItem('resq_auth_user');
    if (stored) {
      try {
        setAuthUser(JSON.parse(stored));
      } catch (e) {}
    }
  }, [showAuthModal]);

  const statusOptions: { status: OperationalStatus; label: string; color: string }[] = [
    { status: 'AVAILABLE', label: '● Available', color: 'text-emerald-600' },
    { status: 'LIMITED', label: '● Limited Capacity', color: 'text-amber-600' },
    { status: 'BUSY', label: '● Busy / High Incident Load', color: 'text-red-600' },
    { status: 'OFFLINE', label: '● Offline', color: 'text-slate-500' },
  ];

  return (
    <header className="sticky top-0 z-30 glass-nav border-b border-slate-200 py-3.5 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        
        {/* Left: Mobile Menu Button & Page Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <span className="text-[10px] font-mono font-bold text-cyan-800 uppercase tracking-widest block">
              EOC DISPATCH DASHBOARD
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Right: Status Selector Dropdown, Notifications, Agency Identity */}
        <div className="flex items-center gap-3 sm:gap-4">
          
          {/* Live Real-Time Connection Indicator (Step 7.5) */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold border border-slate-200 bg-white shadow-2xs">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'CONNECTED'
                  ? 'bg-emerald-500 animate-pulse'
                  : connectionStatus === 'CONNECTING'
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-slate-400'
              }`}
            />
            <span
              className={
                connectionStatus === 'CONNECTED'
                  ? 'text-emerald-700'
                  : connectionStatus === 'CONNECTING'
                  ? 'text-amber-700'
                  : 'text-slate-500'
              }
            >
              {connectionStatus === 'CONNECTED'
                ? 'LIVE ● Connected'
                : connectionStatus === 'CONNECTING'
                ? '● Reconnecting...'
                : '● Offline'}
            </span>
          </div>

          {/* Operational Status Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs hover:border-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  operationalStatus === 'AVAILABLE'
                    ? 'bg-emerald-500 animate-pulse'
                    : operationalStatus === 'LIMITED'
                    ? 'bg-amber-500'
                    : operationalStatus === 'BUSY'
                    ? 'bg-red-500'
                    : 'bg-slate-400'
                }`}
              />
              <span className="hidden sm:inline">{operationalStatus}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1 space-y-0.5">
                {statusOptions.map((opt) => (
                  <button
                    key={opt.status}
                    onClick={() => {
                      setOperationalStatus(opt.status);
                      setDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center justify-between transition-colors cursor-pointer ${
                      operationalStatus === opt.status
                        ? 'bg-slate-100 text-slate-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={opt.color}>{opt.label}</span>
                    {operationalStatus === opt.status && <Check className="w-3.5 h-3.5 text-slate-900" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notification Icon */}
          <button
            onClick={() => setShowNotifModal(true)}
            className="relative p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer"
            title="Service Notifications & SMS Dispatches"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Auth Button / Current User Badge */}
          <button
            onClick={() => setShowAuthModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
          >
            {authUser ? (
              <>
                <span className="w-2 h-2 rounded-full bg-cyan-600" />
                <span className="text-slate-900 max-w-[120px] truncate">{authUser.name}</span>
                <span className="text-[10px] font-mono text-cyan-800 bg-cyan-50 px-1.5 py-0.5 rounded font-bold">
                  {authUser.role}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-slate-700">Sign In</span>
              </>
            )}
          </button>

          {/* Agency Identity Badge & Switcher for Demo / Admin */}
          <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
            <div className="w-8 h-8 rounded-xl bg-cyan-900 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              {profile.agencyName.split(' ').map((w: string) => w[0]).join('').slice(0, 3).toUpperCase() || 'ES'}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                {(!authUser?.agency_id || authUser?.role === 'ADMIN') && allAgencies && allAgencies.length > 1 ? (
                  <select
                    value={currentAgencyId || ''}
                    onChange={(e) => switchAgency(e.target.value)}
                    className="text-xs font-extrabold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:outline-hidden cursor-pointer hover:text-cyan-800"
                    title="Switch Demo Service (Admin / Demonstration Mode)"
                  >
                    {allAgencies.map((a: any) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.registration_id})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-extrabold text-slate-900">
                    {profile.agencyName}
                  </span>
                )}
                {profile.isVerified && (
                  <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200 flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> VERIFIED
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                REG: {profile.registrationId} &bull; {profile.contactDesk || '+91 90001 00001 (DEMO)'}
              </span>
            </div>
          </div>

        </div>

      </div>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={(user) => setAuthUser(user)}
      />

      <NotificationCenterModal
        isOpen={showNotifModal}
        onClose={() => {
          setShowNotifModal(false);
          fetchUnreadCount();
        }}
        agencyId={currentAgencyId}
        title={`${profile.agencyName} — Notifications & SMS Logs`}
      />
    </header>
  );
};
