import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Flame, MapPin, Clock, FileText, Mic, Image as ImageIcon, CheckCircle2, ShieldCheck, AlertCircle, ArrowRight, Users, UserPlus, Shield, Loader2, Check } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';
import { AgencyIncident } from '../../types/agency';
import { RecommendedResources } from './RecommendedResources';
import { IncidentOutcomeModal } from './IncidentOutcomeModal';

interface IncidentDetailProps {
  incident: AgencyIncident | null;
  onClose: () => void;
}

export const IncidentDetail: React.FC<IncidentDetailProps> = ({ incident, onClose }) => {
  const { acceptResponseRequest, declineResponseRequest, advanceIncidentStatus, assignResponder } = useAgency();
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('Unit unavailable');
  const [gisData, setGisData] = useState<any>(null);
  const [loadingGis, setLoadingGis] = useState(false);

  // Phase 2 Human-Controlled Dispatch State
  const [selectedResponderForDispatch, setSelectedResponderForDispatch] = useState<any | null>(null);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState('');
  const [activeAssignment, setActiveAssignment] = useState<any | null>(incident?.activeAssignment || null);

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  useEffect(() => {
    if (!incident) return;
    setLoadingGis(true);
    fetch(`${API_BASE}/gis/relationship?incident_id=${incident.id}`)
      .then((res) => res.json())
      .then((data) => setGisData(data))
      .catch((err) => console.warn('GIS relationship fetch error:', err))
      .finally(() => setLoadingGis(false));

    // Fetch active assignment if any
    fetch(`${API_BASE}/assignments?incident_id=${incident.id}`)
      .then((res) => res.json())
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          const active = list.find((a: any) => !['DECLINED', 'CANCELLED'].includes(a.status)) || list[0];
          setActiveAssignment(active);
        } else {
          setActiveAssignment(null);
        }
      })
      .catch(() => {});
  }, [incident?.id, incident?.status]);

  if (!incident) return null;

  const handleDeclineSubmit = () => {
    declineResponseRequest(incident.id, declineReason);
    setShowDeclineModal(false);
    onClose();
  };

  const handleConfirmDispatch = async () => {
    if (!selectedResponderForDispatch || !incident) return;
    setDispatching(true);
    setDispatchError('');
    try {
      const assign = await assignResponder(
        incident.id,
        selectedResponderForDispatch.id,
        selectedResponderForDispatch.agency_id,
        `Admin Dispatch: Emergency Incident ${incident.id}`,
        selectedResponderForDispatch.distance_from_incident_km
      );
      setActiveAssignment(assign);
      setShowDispatchModal(false);
      setSelectedResponderForDispatch(null);
    } catch (err: any) {
      setDispatchError(err.message || 'Dispatch command failed');
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl p-6 sm:p-8 flex flex-col justify-between"
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 text-xs font-mono font-bold text-red-700 bg-red-50 border border-red-200 rounded">
                {incident.priorityLabel}
              </span>
              <span className="font-mono font-bold text-sm text-slate-900">{incident.id}</span>
            </div>

            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Title & Location */}
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {incident.title}
            </h2>
            <div className="flex items-center gap-3 text-xs text-slate-600 font-medium">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-cyan-600" /> {incident.locationName} ({incident.distanceKm} km away)
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-slate-400" /> Reported {incident.reportedTimeAgo}
              </span>
            </div>
          </div>

          {/* Citizen Narrative Description */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-xs font-bold text-slate-700 block">DESCRIPTION / NARRATIVE:</span>
            <p className="text-xs text-slate-800 leading-relaxed font-mono italic">
              "{incident.description}"
            </p>
          </div>

          {/* Reporter Identity (Step 7.5 — Truthful Identity) */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <span className="font-semibold text-slate-600">Reporter:</span>
              <span className="font-bold text-slate-900 font-mono">
                {incident.reporterName || 'Anonymous Citizen'}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                incident.reportedByUserId
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {incident.reportedByUserId ? 'AUTHENTICATED USER' : 'ANONYMOUS CITIZEN'}
            </span>
          </div>

          {/* Section: EVIDENCE & MEDIA */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              CITIZEN EVIDENCE & MEDIA
            </span>

            {/* If actual image exists */}
            {incident.evidence.imageUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 p-2 shadow-sm space-y-1.5">
                <div className="flex items-center justify-between px-2 py-1 text-[11px] text-slate-400 font-mono">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <ImageIcon className="w-3.5 h-3.5" /> Verified Citizen Photo Evidence
                  </span>
                  <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded">AUTHENTIC EVIDENCE</span>
                </div>
                <div className="max-h-64 rounded-xl overflow-hidden bg-black flex items-center justify-center">
                  <img
                    src={incident.evidence.imageUrl}
                    alt="Incident evidence"
                    className="w-full h-auto max-h-64 object-contain"
                  />
                </div>
              </div>
            )}

            {/* Evidence summary badges */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                incident.evidence.hasImage ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}>
                <span className="flex items-center gap-1 font-semibold"><ImageIcon className="w-3.5 h-3.5" /> Photo</span>
                <span className="font-bold">{incident.evidence.hasImage ? 'Attached ✓' : 'None'}</span>
              </div>

              <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                incident.evidence.hasVoice ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}>
                <span className="flex items-center gap-1 font-semibold"><Mic className="w-3.5 h-3.5" /> Voice</span>
                <span className="font-bold">{incident.evidence.hasVoice ? 'Yes' : 'None'}</span>
              </div>

              <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                incident.evidence.hasGps ? 'bg-cyan-50 border-cyan-200 text-cyan-800' : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}>
                <span className="flex items-center gap-1 font-semibold"><MapPin className="w-3.5 h-3.5" /> GPS</span>
                <span className="font-bold">{incident.evidence.hasGps ? '±18m' : 'No'}</span>
              </div>
            </div>
          </div>

          {/* Section: MULTIMODAL AI TRIAGE ANALYSIS */}
          {incident.aiAnalysisData ? (
            incident.aiAnalysisData.severity === 'UNKNOWN' || (incident.aiAnalysisData.severity_confidence || 0) === 0 ? (
              <div className="p-4 rounded-2xl bg-amber-950 text-white space-y-2.5 shadow-lg border border-amber-800 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-amber-900 pb-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      MULTIMODAL AI INCIDENT TRIAGE
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-900 px-2 py-0.5 rounded border border-amber-700">
                    MANUAL TRIAGE REQUIRED
                  </span>
                </div>
                <p className="text-amber-200 font-sans leading-relaxed text-xs font-bold">
                  AI analysis is unavailable; manual operational triage required.
                </p>
                <div className="text-[11px] text-amber-300/80 italic">
                  "{incident.aiAnalysisData.summary || 'Report logged into operational queue. Standard manual dispatcher assessment active.'}"
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-indigo-950 text-white space-y-3.5 shadow-xl border border-indigo-800">
                <div className="flex items-center justify-between border-b border-indigo-900 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-indigo-900 text-indigo-300 border border-indigo-700">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-mono font-extrabold uppercase tracking-widest text-white">
                        MULTIMODAL AI INCIDENT ANALYSIS
                      </h4>
                      <span className="text-[10px] text-indigo-300 font-mono">
                        GEMINI MULTIMODAL COMPUTER VISION TRIAGE
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800 font-bold">
                    {Math.round((incident.aiAnalysisData.severity_confidence || 0.85) * 100)}% CONFIDENCE
                  </span>
                </div>

                <div className="space-y-2.5 text-xs font-mono">
                  {/* Severity & Incident Type */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-xl bg-indigo-900/60 border border-indigo-800">
                      <span className="text-[10px] text-indigo-300 uppercase block">ASSESSED SEVERITY:</span>
                      <span className="font-bold text-red-400 text-sm">{incident.aiAnalysisData.severity || incident.priorityLabel}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-indigo-900/60 border border-indigo-800">
                      <span className="text-[10px] text-indigo-300 uppercase block">CLASSIFIED TYPE:</span>
                      <span className="font-bold text-cyan-300 text-sm">{(incident.aiAnalysisData.incident_type || 'ACCIDENT').replace('_', ' ')}</span>
                    </div>
                  </div>

                  {/* 1. Observed Facts */}
                  {incident.aiAnalysisData.evidence && incident.aiAnalysisData.evidence.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                        OBSERVED EVIDENCE FACTS:
                      </span>
                      <ul className="space-y-0.5 pl-2">
                        {incident.aiAnalysisData.evidence.map((ev: any, idx: number) => (
                          <li key={idx} className="text-[11px] text-slate-200 flex items-start gap-1.5">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>{ev.observation || ev}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 2. Inferred Risks & Hazards */}
                  {incident.aiAnalysisData.hazards && incident.aiAnalysisData.hazards.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                        INFERRED HAZARDS & RISKS:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {incident.aiAnalysisData.hazards.map((hz: string, idx: number) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800 text-[10px]">
                            {hz}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 3. Unknowns & Uncertainties */}
                  {incident.aiAnalysisData.uncertainties && incident.aiAnalysisData.uncertainties.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        UNKNOWN / UNCONFIRMED:
                      </span>
                      <ul className="space-y-0.5 pl-2">
                        {incident.aiAnalysisData.uncertainties.map((unc: string, idx: number) => (
                          <li key={idx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                            <span className="text-slate-400">•</span>
                            <span>{unc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 4. Required Capabilities */}
                  {incident.aiAnalysisData.required_resources && incident.aiAnalysisData.required_resources.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
                        REQUIRED RESPONSE CAPABILITIES:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {incident.aiAnalysisData.required_resources.map((res: string, idx: number) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800 text-[10px]">
                            {res.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5. Reasoning Summary */}
                  {(incident.aiAnalysisData.assessment_reason || incident.aiAnalysisData.summary) && (
                    <div className="pt-1 text-[11px] text-slate-300 italic border-t border-indigo-900">
                      "{incident.aiAnalysisData.assessment_reason || incident.aiAnalysisData.summary}"
                    </div>
                  )}

                </div>
              </div>
            )
          ) : null}

          {/* STEP 6A: INCIDENT → RELEVANT SERVICES → NEARBY ELIGIBLE RESPONDERS (<= 5.0 KM) → DISTANCE → ADMIN REVIEW */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-4 shadow-xl border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-800">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-extrabold uppercase tracking-widest text-white">
                    OPERATIONAL GEOGRAPHY & ELIGIBLE RESPONDERS
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">
                    POSTGIS AUTHORITATIVE GEODESIC TELEMETRY
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                5.0 KM RADIUS RULE
              </span>
            </div>

            {loadingGis ? (
              <div className="py-4 text-center text-slate-400 text-xs font-mono animate-pulse">
                Evaluating spatial proximity and eligibility...
              </div>
            ) : gisData ? (
              <div className="space-y-3.5 text-xs font-mono">
                {/* 1. Relevant Emergency Services */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    1. EMERGENCY SERVICES (GEOGRAPHIC DISTANCE):
                  </span>
                  <div className="space-y-1">
                    {gisData.services?.slice(0, 3).map((svc: any) => (
                      <div key={svc.id} className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white block">{svc.name}</span>
                          <span className="text-[10px] text-slate-400">{svc.type}</span>
                        </div>
                        <span className="text-cyan-400 font-bold">
                          {svc.distance_from_incident_km} km away
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Nearby Eligible Responders (<= 5.0 km) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      2. NEARBY ELIGIBLE RESPONDERS (≤ 5.0 KM):
                    </span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                      {gisData.nearby_count} within 5.0 km
                    </span>
                  </div>

                  {gisData.nearby_responders?.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-[11px] text-center">
                      No verified responders currently within 5.0 km radius.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {gisData.nearby_responders?.map((r: any) => {
                        const isAssigned = activeAssignment?.responder_id === r.id || incident.assignedResponderId === r.id;
                        return (
                          <div key={r.id} className={`p-3 rounded-xl bg-slate-950 border transition-all space-y-2 ${
                            isAssigned ? 'border-cyan-500 shadow-sm shadow-cyan-900/30' : 'border-emerald-900/60'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-bold text-white block">{r.name}</span>
                                <span className="text-[10px] text-slate-400">{r.agency_name} &bull; {r.role || 'Responder'}</span>
                              </div>
                              <span className="text-emerald-400 font-bold font-mono text-xs">{r.distance_from_incident_km} km away</span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-900 text-[10px] text-slate-400">
                              <div className="flex items-center gap-2">
                                <span>Radius: {r.operating_radius_km} km</span>
                                <span>•</span>
                                <span className="text-emerald-300">Status: {r.availability_status}</span>
                              </div>

                              {isAssigned ? (
                                <span className="px-2.5 py-1 rounded-lg bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold flex items-center gap-1 font-mono">
                                  <Check className="w-3 h-3 text-cyan-400" /> ASSIGNED UNIT
                                </span>
                              ) : (
                                <button
                                  onClick={() => {
                                    setSelectedResponderForDispatch(r);
                                    setShowDispatchModal(true);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>ASSIGN RESPONDER</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Admin Command & Operational Overview */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    3. ADMIN COMMAND & OPERATIONAL OVERVIEW:
                  </span>
                  <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white block">Admin Command Center</span>
                      <span className="text-[10px] text-slate-400">{gisData.admin?.location_name}</span>
                    </div>
                    <span className="text-indigo-300 font-bold">
                      {gisData.admin?.distance_from_incident_km} km to incident
                    </span>
                  </div>

                  {/* Responder -> Admin Distances */}
                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                      RESPONDER → ADMIN DISTANCE (OPERATIONAL OVERVIEW ONLY):
                    </span>
                    {gisData.nearby_responders?.map((r: any) => (
                      <div key={r.id} className="text-[10px] text-slate-400 flex items-center justify-between px-2 py-1 bg-slate-950/60 rounded border border-slate-800/80">
                        <span>{r.name} ({r.agency_name})</span>
                        <span className="text-slate-300 font-mono">{r.distance_to_admin_km} km to Admin</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ) : null}
          </div>

          {/* ACTIVE DISPATCH UNIT & OPERATIONAL TIMELINE */}
          {activeAssignment && (
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3.5 border border-cyan-800/60 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    ACTIVE DISPATCH RECORD
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase ${
                  activeAssignment.status === 'ACCEPTED' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' :
                  activeAssignment.status === 'EN_ROUTE' ? 'bg-indigo-950 text-indigo-300 border border-indigo-800' :
                  activeAssignment.status === 'ARRIVED' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                  activeAssignment.status === 'RESPONDING' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                  activeAssignment.status === 'RESOLVED' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                  'bg-slate-800 text-slate-300'
                }`}>
                  {activeAssignment.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">ASSIGNED UNIT:</span>
                  <span className="font-bold text-white truncate block">{activeAssignment.responder_name || 'Assigned Responder'}</span>
                  <span className="text-[10px] text-cyan-400">{activeAssignment.agency_name}</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">TACTICAL CONTACT:</span>
                  <span className="font-bold text-white block">{activeAssignment.responder_phone || 'Radio Channel 1'}</span>
                  <span className="text-[10px] text-slate-400">{activeAssignment.distance_km} km response distance</span>
                </div>
              </div>

              {/* Chronological Milestone Timeline (Requirement 11) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                  DISPATCH OPERATIONAL TIMELINE:
                </span>
                <div className="space-y-1 text-[11px] font-mono pl-1 border-l-2 border-slate-800 ml-1">
                  <div className="flex items-center justify-between py-0.5 pl-2">
                    <span className="text-slate-300">Incident reported</span>
                    <span className="text-slate-400">{incident.reportedAt || 'Just now'}</span>
                  </div>
                  <div className="flex items-center justify-between py-0.5 pl-2">
                    <span className="text-slate-300">Admin notified</span>
                    <span className="text-slate-400">{incident.reportedAt || 'Just now'}</span>
                  </div>
                  <div className="flex items-center justify-between py-0.5 pl-2">
                    <span className="text-slate-300">Responder assigned</span>
                    <span className="text-cyan-400 font-bold">{activeAssignment.assigned_at ? new Date(activeAssignment.assigned_at).toLocaleTimeString() : 'Logged'}</span>
                  </div>
                  {activeAssignment.accepted_at && (
                    <div className="flex items-center justify-between py-0.5 pl-2">
                      <span className="text-slate-300">Responder accepted</span>
                      <span className="text-cyan-400 font-bold">{new Date(activeAssignment.accepted_at).toLocaleTimeString()}</span>
                    </div>
                  )}
                  {activeAssignment.en_route_at && (
                    <div className="flex items-center justify-between py-0.5 pl-2">
                      <span className="text-slate-300">Responder en route</span>
                      <span className="text-indigo-400 font-bold">{new Date(activeAssignment.en_route_at).toLocaleTimeString()}</span>
                    </div>
                  )}
                  {activeAssignment.arrived_at && (
                    <div className="flex items-center justify-between py-0.5 pl-2">
                      <span className="text-slate-300">Responder arrived</span>
                      <span className="text-emerald-400 font-bold">{new Date(activeAssignment.arrived_at).toLocaleTimeString()}</span>
                    </div>
                  )}
                  {activeAssignment.responding_at && (
                    <div className="flex items-center justify-between py-0.5 pl-2">
                      <span className="text-slate-300">Response started</span>
                      <span className="text-amber-400 font-bold">{new Date(activeAssignment.responding_at).toLocaleTimeString()}</span>
                    </div>
                  )}
                  {incident.status === 'RESOLVED' && (
                    <div className="flex items-center justify-between py-0.5 pl-2">
                      <span className="text-emerald-400 font-bold">Incident resolved</span>
                      <span className="text-emerald-400 font-bold">{activeAssignment.completed_at ? new Date(activeAssignment.completed_at).toLocaleTimeString() : 'Completed'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STATUS WORKFLOW CONTROLS (SECTION 8) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 uppercase">CURRENT RESPONSE STAGE</span>
              <span className="font-mono font-bold text-cyan-800 bg-cyan-100 px-2 py-0.5 rounded">
                {incident.status.replace('_', ' ')}
              </span>
            </div>

            {/* Workflow Action Buttons */}
            {incident.status === 'AWAITING_RESPONSE' && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => acceptResponseRequest(incident.id)}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  ACCEPT RESPONSE ASSIGNMENT
                </button>
                <button
                  onClick={() => setShowDeclineModal(true)}
                  className="py-3 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  DECLINE
                </button>
              </div>
            )}

            {incident.status === 'ACCEPTED' && (
              <button
                onClick={() => advanceIncidentStatus(incident.id)}
                className="w-full py-3 bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>START ROUTE (MARK AS EN ROUTE)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {incident.status === 'EN_ROUTE' && (
              <button
                onClick={() => advanceIncidentStatus(incident.id)}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>MARK AS ARRIVED ON SCENE</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}

            {incident.status === 'ARRIVED' && (
              <button
                onClick={() => advanceIncidentStatus(incident.id)}
                className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>START ACTIVE RESPONSE</span>
              </button>
            )}

            {incident.status === 'RESPONDING' && (
              <button
                onClick={() => advanceIncidentStatus(incident.id)}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>MARK INCIDENT RESOLVED</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}

            {incident.status !== 'RESOLVED' && (
              <button
                onClick={() => setShowOutcomeModal(true)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>RECORD RESCUE OUTCOME & SUMMARY</span>
              </button>
            )}
          </div>

        </div>

        {/* Outcome Modal */}
        <IncidentOutcomeModal
          isOpen={showOutcomeModal}
          incidentId={incident.id}
          incidentTitle={incident.title}
          onClose={() => setShowOutcomeModal(false)}
          onOutcomeRecorded={() => {
            advanceIncidentStatus(incident.id);
            onClose();
          }}
        />

        {/* Decline Confirmation Modal */}
        {showDeclineModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
              <h4 className="text-base font-extrabold text-slate-900">
                Decline Response Assignment?
              </h4>
              <p className="text-xs text-slate-600">
                Please select the operational reason for declining:
              </p>

              <select
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                className="w-full text-xs font-medium p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900"
              >
                <option>Unit unavailable</option>
                <option>Insufficient equipment</option>
                <option>Outside operating capacity</option>
                <option>Assigned to higher priority P1</option>
              </select>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowDeclineModal(false)}
                  className="w-1/2 py-2.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeclineSubmit}
                  className="w-1/2 py-2.5 text-xs font-bold bg-red-600 text-white rounded-xl shadow-md"
                >
                  Confirm Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Human-Controlled Dispatch Confirmation Modal (Requirement 4) */}
        {showDispatchModal && selectedResponderForDispatch && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-100">
                    <UserPlus className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-slate-900">
                      Confirm Dispatch Assignment
                    </h4>
                    <span className="text-[11px] text-slate-500 font-mono">
                      HUMAN-CONTROLLED EMERGENCY DISPATCH
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowDispatchModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {dispatchError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {dispatchError}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Target Incident:</span>
                  <span className="font-mono font-bold text-slate-900">{incident.id} ({incident.title})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Selected Responder:</span>
                  <span className="font-bold text-slate-900">{selectedResponderForDispatch.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Agency:</span>
                  <span className="font-medium text-slate-700">{selectedResponderForDispatch.agency_name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Geodesic Distance:</span>
                  <span className="font-mono font-bold text-cyan-700">{selectedResponderForDispatch.distance_from_incident_km} km away</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Operating Radius:</span>
                  <span className="font-mono text-slate-700">{selectedResponderForDispatch.operating_radius_km || 5.0} km</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Current Availability:</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {selectedResponderForDispatch.availability_status}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                Assign this responder to {incident.id}? Immediate real-time dispatch alerts and tactical notifications will be sent to the responder.
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setShowDispatchModal(false)}
                  disabled={dispatching}
                  className="w-1/2 py-3 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDispatch}
                  disabled={dispatching}
                  className="w-1/2 py-3 text-xs font-extrabold bg-cyan-700 hover:bg-cyan-800 text-white rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {dispatching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Dispatching...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirm Dispatch</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

      </motion.div>
    </div>
  );
};
