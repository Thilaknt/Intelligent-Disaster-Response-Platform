import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Radio, MapPin, X, Info, ChevronRight } from 'lucide-react';
import { Alert, RiskZone, getAlerts, checkSpatialRiskZones } from '../../lib/api/risk';

export const EarlyWarningBanner: React.FC = () => {
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [matchingRiskZones, setMatchingRiskZones] = useState<RiskZone[]>([]);
  const [citizenLocation, setCitizenLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActiveAlerts = async () => {
      try {
        const alertsData = await getAlerts('ACTIVE');
        setActiveAlerts(alertsData);

        // Attempt single-shot browser geolocation check if permitted
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;
              setCitizenLocation({ lat, lng });
              const zones = await checkSpatialRiskZones(lat, lng);
              setMatchingRiskZones(zones);
            },
            () => {
              // Permission denied - graceful fallback to global active alerts
            },
            { timeout: 5000 }
          );
        }
      } catch (err) {
        // Non-blocking error handling
      } finally {
        setLoading(false);
      }
    };

    fetchActiveAlerts();
  }, []);

  if (dismissed || (activeAlerts.length === 0 && matchingRiskZones.length === 0)) {
    return null;
  }

  const primaryAlert = activeAlerts.length > 0 ? activeAlerts[0] : null;
  const isSpatialMatch = matchingRiskZones.length > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="w-full max-w-4xl mx-auto px-4 py-2 z-40"
      >
        <div
          className={`p-4 rounded-2xl border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
            isSpatialMatch
              ? 'bg-rose-950/90 border-rose-500 text-rose-100 shadow-rose-950/50'
              : 'bg-amber-950/90 border-amber-500/80 text-amber-100 shadow-amber-950/50'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`p-2.5 rounded-xl border flex-shrink-0 ${
                isSpatialMatch ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              }`}
            >
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider uppercase border ${
                    isSpatialMatch ? 'bg-rose-500/30 text-rose-200 border-rose-400' : 'bg-amber-500/30 text-amber-200 border-amber-400'
                  }`}
                >
                  {isSpatialMatch ? '🚨 SPATIAL HAZARD WARNING (YOU ARE IN RISK ZONE)' : '⚠️ EARLY WARNING ADVISORY'}
                </span>
                {primaryAlert && (
                  <span className="text-[11px] font-mono text-slate-300">
                    TYPE: {primaryAlert.alert_type}
                  </span>
                )}
              </div>

              <h4 className="text-sm font-bold text-white leading-snug">
                {isSpatialMatch
                  ? `Active Hazard Zone: ${matchingRiskZones[0].name}`
                  : primaryAlert?.title || 'Active Regional Emergency Advisory'}
              </h4>

              <p className="text-xs text-slate-200 leading-relaxed">
                {isSpatialMatch
                  ? `${matchingRiskZones[0].description} Follow safety guidelines immediately.`
                  : primaryAlert?.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-shrink-0">
            <button
              onClick={() => setDismissed(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 text-slate-300 text-xs font-semibold border border-slate-700 transition"
            >
              Dismiss Notice
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
