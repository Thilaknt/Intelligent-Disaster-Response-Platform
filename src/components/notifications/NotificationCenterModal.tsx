import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  MessageSquare,
  Radio,
  CheckCheck,
  MapPin,
  Clock,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Send,
  Filter,
  RefreshCw,
} from 'lucide-react';

export interface NotificationItem {
  id: string;
  recipient_user_id?: string | null;
  agency_id?: string | null;
  incident_id?: string | null;
  assignment_id?: string | null;
  channel: 'IN_APP' | 'SMS';
  delivery_status: 'DELIVERED' | 'DEMO_QUEUED' | 'PENDING' | 'SENT' | 'FAILED';
  phone_number?: string | null;
  provider_message_id?: string | null;
  notification_type: string;
  title: string;
  message: string;
  meta_data?: string | null;
  is_read: boolean;
  created_at: string;
}

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  agencyId?: string | null;
  userId?: string | null;
  onSelectIncident?: (incidentId: string) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  title = 'Notification & Dispatch Center',
  agencyId,
  userId,
  onSelectIncident,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filterChannel, setFilterChannel] = useState<'ALL' | 'IN_APP' | 'SMS'>('ALL');
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (agencyId) params.append('agency_id', agencyId);
      if (userId) params.append('recipient_user_id', userId);

      const url = `${API_BASE}/notifications${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, agencyId, userId]);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PATCH',
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
      }
    } catch (err) {
      console.warn('Error marking notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      const params = new URLSearchParams();
      if (agencyId) params.append('agency_id', agencyId);
      if (userId) params.append('recipient_user_id', userId);

      const res = await fetch(
        `${API_BASE}/notifications/mark-all-read${params.toString() ? `?${params.toString()}` : ''}`,
        { method: 'POST' }
      );
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
    } catch (err) {
      console.warn('Error marking all notifications read:', err);
    } finally {
      setMarkingAll(false);
    }
  };

  if (!isOpen) return null;

  const filtered = notifications.filter((n) => {
    if (filterChannel === 'ALL') return true;
    return n.channel === filterChannel;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shadow-inner">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white tracking-tight">{title}</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-red-500 text-white shadow-xs animate-pulse">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Real-time incident dispatches, in-app alerts, and queued cellular SMS traces
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchNotifications}
              disabled={loading}
              title="Refresh Notifications"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl">
            <button
              onClick={() => setFilterChannel('ALL')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                filterChannel === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilterChannel('IN_APP')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1 ${
                filterChannel === 'IN_APP'
                  ? 'bg-white text-cyan-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Radio className="w-3 h-3 text-cyan-600" />
              <span>In-App</span>
            </button>
            <button
              onClick={() => setFilterChannel('SMS')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1 ${
                filterChannel === 'SMS'
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3 h-3 text-emerald-600" />
              <span>SMS Dispatches</span>
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold transition-colors shadow-2xs cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 divide-y divide-slate-100">
          {loading && notifications.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-cyan-600" />
              <span className="text-xs font-semibold">Loading notification log...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Bell className="w-8 h-8 text-slate-300 stroke-1" />
              <span className="text-sm font-bold text-slate-600">No notifications found</span>
              <span className="text-xs text-slate-400">
                New incident dispatches and SMS records will appear here live.
              </span>
            </div>
          ) : (
            filtered.map((item) => {
              let parsedMeta: any = {};
              try {
                if (item.meta_data) parsedMeta = JSON.parse(item.meta_data);
              } catch {}

              const isSMS = item.channel === 'SMS';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.is_read) handleMarkAsRead(item.id);
                    if (item.incident_id && onSelectIncident) {
                      onSelectIncident(item.incident_id);
                      onClose();
                    }
                  }}
                  className={`pt-3 first:pt-0 rounded-2xl p-3.5 transition-all cursor-pointer border ${
                    !item.is_read
                      ? 'bg-cyan-50/40 border-cyan-200/80 shadow-2xs'
                      : 'bg-white border-transparent hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${
                          isSMS
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.notification_type === 'ADMIN_ALERT'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-cyan-100 text-cyan-800'
                        }`}
                      >
                        {isSMS ? (
                          <MessageSquare className="w-4 h-4" />
                        ) : item.notification_type === 'ADMIN_ALERT' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <Radio className="w-4 h-4" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-xs text-slate-900 tracking-tight">
                            {item.title}
                          </span>

                          {/* Channel Badge */}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold uppercase ${
                              isSMS
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                            }`}
                          >
                            {item.channel}
                          </span>

                          {/* Delivery Status Badge */}
                          {item.delivery_status === 'DEMO_QUEUED' ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              Demo SMS queued
                            </span>
                          ) : item.delivery_status === 'SENT' || item.delivery_status === 'DELIVERED' ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ● {item.delivery_status}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-red-50 text-red-700 border border-red-200">
                              {item.delivery_status}
                            </span>
                          )}

                          {parsedMeta?.distance_km !== undefined && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5" />
                              {parsedMeta.distance_km} km away
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 font-normal leading-relaxed">
                          {item.message}
                        </p>

                        {/* Extra metadata: phone, provider ID, timestamp */}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] font-mono text-slate-400">
                          {item.phone_number && (
                            <span className="flex items-center gap-1 text-slate-600 font-semibold">
                              <Phone className="w-2.5 h-2.5 text-slate-400" />
                              {item.phone_number}
                            </span>
                          )}

                          {item.provider_message_id && (
                            <span className="text-slate-400">
                              ID: {item.provider_message_id}
                            </span>
                          )}

                          <span className="flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 text-slate-400" />
                            {new Date(item.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!item.is_read && (
                      <button
                        onClick={(e) => handleMarkAsRead(item.id, e)}
                        title="Mark as read"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-700 hover:bg-cyan-100/50 transition-colors"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono">
          <span>ResQ AI Notification &amp; SMS Engine</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationCenterModal;
