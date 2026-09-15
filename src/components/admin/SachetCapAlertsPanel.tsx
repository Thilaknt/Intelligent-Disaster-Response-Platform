import React, { useState, useEffect } from 'react';
import { AlertOctagon, Download, CheckCircle2, ShieldAlert, ExternalLink, RefreshCw } from 'lucide-react';
import { SachetCapAlert, getExternalSachetAlerts, ingestCapAlert } from '../../lib/api/risk';

interface SachetCapAlertsPanelProps {
  onAlertImported?: () => void;
}

export const SachetCapAlertsPanel: React.FC<SachetCapAlertsPanelProps> = ({ onAlertImported }) => {
  const [alerts, setAlerts] = useState<SachetCapAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [ingestingId, setIngestingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getExternalSachetAlerts();
      setAlerts(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch official SACHET / CAP alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleIngest = async (alert: SachetCapAlert) => {
    setIngestingId(alert.identifier);
    try {
      await ingestCapAlert(alert);
      setAlerts(prev => prev.map(a => a.identifier === alert.identifier ? { ...a, imported: true } : a));
      if (onAlertImported) onAlertImported();
    } catch (err: any) {
      alert(err.message || 'Failed to import SACHET alert');
    } finally {
      setIngestingId(null);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-slate-100 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide text-white flex items-center gap-2">
              SACHET / CAP OFFICIAL EXTERNAL ALERTS
              <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-orange-950 text-orange-300 border border-orange-800">
                NDMA / CAP v1.2
              </span>
            </h3>
            <p className="text-xs text-slate-400">National Emergency Alert Ingestion & ResQ AI Intelligence Review</p>
          </div>
        </div>

        <button
          onClick={loadAlerts}
          disabled={loading}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition disabled:opacity-50"
          title="Refresh Feed"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && alerts.length === 0 ? (
        <div className="text-center py-6 text-slate-400">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-400" />
          <p className="text-xs">Fetching Official SACHET / CAP Feed...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-lg text-xs text-red-300">
          {error}
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map(item => (
            <div
              key={item.identifier}
              className="p-4 rounded-lg bg-slate-800/50 border border-slate-700/60 hover:border-slate-600 transition"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                    item.severity === 'Severe' || item.severity === 'Extreme'
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {item.severity.toUpperCase()} • {item.urgency}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {item.identifier}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  Sender: {item.sender}
                </span>
              </div>

              <h4 className="font-semibold text-sm text-white mb-1.5 flex items-center gap-1.5">
                {item.headline}
              </h4>

              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                {item.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/50 text-xs">
                <span className="text-[11px] text-slate-400">
                  Target Area: <strong className="text-slate-200">{item.area_desc}</strong>
                </span>

                {item.imported ? (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>PUBLISHED IN RESQ AI</span>
                  </span>
                ) : (
                  <button
                    onClick={() => handleIngest(item)}
                    disabled={ingestingId === item.identifier}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs shadow transition disabled:opacity-50"
                  >
                    {ingestingId === item.identifier ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>IMPORT & PUBLISH AS RESQ ALERT</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
