import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, CheckCircle2, Clock, MapPin, Truck, Flame, Navigation, AlertCircle, RefreshCw, ShieldCheck, PhoneCall } from 'lucide-react';
import { EmergencyIncidentReport } from '../../types/emergency';
import { MOCK_MATCHED_RESPONDERS } from '../../data/mockEmergency';
import { formatTimeSeconds } from '../../lib/emergencySimulation';

interface ResponseTrackingProps {
  incidentId: string;
  report: EmergencyIncidentReport;
  onReset: () => void;
}

export const ResponseTracking: React.FC<ResponseTrackingProps> = ({
  incidentId,
  report,
  onReset,
}) => {
  const [activeStageIndex, setActiveStageIndex] = useState<number>(3);
  const [etaSeconds, setEtaSeconds] = useState<number>(300); // 5 minutes initial ETA
  const [unitPos, setUnitPos] = useState<{ x: number; y: number }>({ x: 25, y: 30 }); // Animated marker

  // Countdown timer simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setEtaSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Responder movement simulation along SVG grid path towards central incident (50%, 50%)
  useEffect(() => {
    const moveInterval = setInterval(() => {
      setUnitPos((prev) => {
        const targetX = 50;
        const targetY = 50;
        const dx = (targetX - prev.x) * 0.05;
        const dy = (targetY - prev.y) * 0.05;
        return {
          x: Math.abs(targetX - prev.x) < 1 ? 48 : prev.x + dx,
          y: Math.abs(targetY - prev.y) < 1 ? 48 : prev.y + dy,
        };
      });
    }, 2000);

    return () => clearInterval(moveInterval);
  }, []);

  const timelineSteps = [
    { title: 'REPORT RECEIVED', status: 'completed' },
    { title: 'INCIDENT STRUCTURED', status: 'completed' },
    { title: 'RESPONSE NEEDS IDENTIFIED', status: 'completed' },
    { title: 'SEARCHING VERIFIED SERVICES', status: activeStageIndex === 3 ? 'current' : 'completed' },
    { title: 'RESPONDER ASSIGNED', status: activeStageIndex >= 4 ? 'completed' : 'upcoming' },
    { title: 'RESPONSE EN ROUTE', status: activeStageIndex >= 5 ? 'completed' : 'upcoming' },
    { title: 'RESOLVED', status: 'upcoming' },
  ];

  return (
    <div className="space-y-8">
      
      {/* Top Banner Notice */}
      <div className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 uppercase">
                EMERGENCY SENT & REGISTERED
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white">
              Emergency Sent
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              INCIDENT ID: <span className="text-cyan-400 font-bold">{incidentId}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-3 py-1.5 rounded-lg border border-emerald-800">
              RESPONSE NETWORK NOTIFIED
            </span>
          </div>
        </div>

        {/* Structured 4-Point Verification Checklist */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Report received</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Location attached</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Severity assessed</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Network notified</span>
          </div>
        </div>

        <div className="p-4 bg-slate-950/90 rounded-xl border border-slate-800 text-xs text-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="text-slate-400 block text-[11px]">INCIDENT TYPE & SEVERITY:</span>
            <span className="font-bold text-white text-sm">
              {report.disasterType || 'Emergency Incident'} — Priority {report.priority || 'P1'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">CONFIRMED LOCATION:</span>
            <span className="font-semibold text-white">
              {report.location.address || 'Tiptur Incident Sector'}{report.location.city ? `, ${report.location.city}` : ''} ({report.location.coordinates.lat.toFixed(4)}°, {report.location.coordinates.lng.toFixed(4)}°)
            </span>
          </div>
          <div className="sm:col-span-2 pt-1 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-emerald-400 font-semibold flex items-center gap-1.5 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {report.mediaFiles && report.mediaFiles.length > 0 ? 'Photo evidence attached ✓' : 'Report telemetry logged ✓'}
            </span>
            <span className="text-cyan-400 font-semibold flex items-center gap-1.5 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" /> Response network notified ✓
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Dashboard Composition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Response Tracking Canvas & Active Unit (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SVG Responder GIS Tracking Map Panel */}
          <div className="relative w-full h-[320px] rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden p-4 select-none flex flex-col justify-between">
            <div className="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none" />

            {/* SVG Roads & Animated Path */}
            <svg className="absolute inset-0 w-full h-full opacity-30 pointer-events-none">
              <line x1="25%" y1="30%" x2="50%" y2="50%" stroke="#0284c7" strokeWidth="2" strokeDasharray="6 6" />
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
            </svg>

            {/* Top Bar Overlay */}
            <div className="relative z-10 flex items-center justify-between bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300">
              <span className="font-mono text-[11px] font-bold text-slate-200">
                LIVE GEO RESPONDER TRACKING
              </span>
              <span className="font-mono text-[11px] text-emerald-400 font-bold">
                EN ROUTE • ETA {formatTimeSeconds(etaSeconds)}
              </span>
            </div>

            {/* Map Canvas Nodes */}
            <div className="relative z-10 w-full h-full my-auto">
              
              {/* Incident Beacon */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                <span className="absolute -inset-4 rounded-full bg-red-600/30 animate-ping-slow" />
                <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center mx-auto shadow-lg">
                  <Flame className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-extrabold text-red-300 bg-red-950 px-2 py-0.5 rounded border border-red-800 block mt-1">
                  INCIDENT SITE
                </span>
              </div>

              {/* Moving Responder Unit Marker */}
              <div
                className="absolute transition-all duration-1000 -translate-x-1/2 -translate-y-1/2 text-center"
                style={{ left: `${unitPos.x}%`, top: `${unitPos.y}%` }}
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-600 border-2 border-white text-white flex items-center justify-center shadow-xl ring-4 ring-cyan-500/30">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-bold text-white bg-slate-900 px-2 py-0.5 rounded border border-slate-700 block mt-1 whitespace-nowrap">
                  Fire Unit A • En Route
                </span>
              </div>

            </div>

            {/* Bottom Status Bar */}
            <div className="relative z-10 flex items-center justify-between bg-slate-950/90 text-xs text-slate-400 px-3.5 py-2 rounded-xl border border-slate-800 font-mono">
              <span>UNIT SPEED: 48 KM/H</span>
              <span className="text-cyan-400">TELEMETRY STREAM OK</span>
            </div>
          </div>

          {/* Active Assigned Responder Details Card */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Fire & Rescue Unit A
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">Primary Response Assigned</span>
                </div>
              </div>

              <span className="px-2.5 py-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                EN ROUTE
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Estimated Arrival</span>
                <span className="font-extrabold text-slate-900 text-sm">{formatTimeSeconds(etaSeconds)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Distance</span>
                <span className="font-extrabold text-slate-900 text-sm">2.4 km away</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Verification</span>
                <span className="font-bold text-emerald-600 text-xs">Verified Unit</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Incident Lifecycle Timeline & Matched Units (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Incident Timeline Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-600" />
              INCIDENT LIFECYCLE TIMELINE
            </h3>

            <div className="space-y-3 pt-1">
              {timelineSteps.map((step, idx) => (
                <div key={step.title} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                    {step.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : step.status === 'current' ? (
                      <span className="w-3.5 h-3.5 rounded-full bg-cyan-600 animate-ping" />
                    ) : (
                      <span className="w-3 h-3 rounded-full bg-slate-200" />
                    )}
                  </div>
                  <span className={`text-xs font-mono font-bold ${
                    step.status === 'completed'
                      ? 'text-slate-900'
                      : step.status === 'current'
                      ? 'text-cyan-700'
                      : 'text-slate-400'
                  }`}>
                    {step.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Matched Verified Emergency Services List */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                IDENTIFIED RESPONSE SERVICES
              </h3>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                PROTOTYPE SIMULATION
              </span>
            </div>

            <div className="space-y-2.5">
              {MOCK_MATCHED_RESPONDERS.map((unit) => (
                <div
                  key={unit.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 block">{unit.name}</span>
                    <span className="text-slate-500 text-[11px]">{unit.distanceKm} km • {unit.type}</span>
                  </div>

                  <div className="text-right">
                    <span className="font-extrabold text-cyan-700 block">ETA {unit.etaMinutes} min</span>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      {unit.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={onReset}
              className="w-full mt-2 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Start New Emergency Report
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
