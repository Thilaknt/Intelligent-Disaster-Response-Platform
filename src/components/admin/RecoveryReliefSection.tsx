import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HeartHandshake,
  Wrench,
  Plus,
  ArrowRight,
  PackageCheck,
  Building,
  Truck,
  Layers,
  Clock,
  UserCheck,
  Search,
  Activity,
  Check,
  X,
  RefreshCw,
  FileCheck
} from 'lucide-react';
import {
  DamageAssessment,
  fetchIncidentDamage,
  createIncidentDamage,
  verifyDamageAssessment,
  DamageLevel,
  AssessmentStatus
} from '../../lib/api/damage';
import {
  ReliefRequest,
  fetchReliefRequests,
  createReliefRequest,
  approveReliefRequest,
  allocateReliefRequest,
  distributeReliefRequest,
  ReliefType,
  ReliefPriority,
  ReliefStatus
} from '../../lib/api/relief';
import {
  RecoveryTask,
  RecoveryOverviewMetrics,
  fetchRecoveryTasks,
  createRecoveryTask,
  startRecoveryTask,
  completeRecoveryTask,
  blockRecoveryTask,
  RecoveryTaskType,
  RecoveryPriority,
  RecoveryStatus
} from '../../lib/api/recovery';
import {
  getShelters,
  getPrePositionedResources,
  EvacuationShelter,
  PrePositionedResource
} from '../../lib/api/shelters';
import { Incident } from '../../types';

interface RecoveryReliefSectionProps {
  incidents: Incident[];
  agencies: any[];
}

export const RecoveryReliefSection: React.FC<RecoveryReliefSectionProps> = ({ incidents, agencies }) => {
  const [subTab, setSubTab] = useState<'damage' | 'relief' | 'recovery'>('damage');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Damage state
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>('');
  const [damageAssessment, setDamageAssessment] = useState<DamageAssessment | null>(null);
  const [isAiAnalysing, setIsAiAnalysing] = useState(false);
  const [showCreateDamageForm, setShowCreateDamageForm] = useState(false);

  // New damage assessment form state
  const [peopleAffected, setPeopleAffected] = useState(0);
  const [peopleEvacuated, setPeopleEvacuated] = useState(0);
  const [peopleInjured, setPeopleInjured] = useState(0);
  const [fatalities, setFatalities] = useState(0);
  const [buildingsDamaged, setBuildingsDamaged] = useState(0);
  const [roadsDamaged, setRoadsDamaged] = useState(0);
  const [vehiclesDamaged, setVehiclesDamaged] = useState(0);
  const [infrastructureDamaged, setInfrastructureDamaged] = useState(0);
  const [damageLevel, setDamageLevel] = useState<DamageLevel>('MODERATE');
  const [damageSummary, setDamageSummary] = useState('');

  // Relief state
  const [reliefRequests, setReliefRequests] = useState<ReliefRequest[]>([]);
  const [shelters, setShelters] = useState<EvacuationShelter[]>([]);
  const [resources, setResources] = useState<PrePositionedResource[]>([]);
  const [showCreateReliefModal, setShowCreateReliefModal] = useState(false);
  const [allocateModalRequest, setAllocateModalRequest] = useState<ReliefRequest | null>(null);
  const [distributeModalRequest, setDistributeModalRequest] = useState<ReliefRequest | null>(null);
  
  // Create Relief Form state
  const [reliefType, setReliefType] = useState<ReliefType>('WATER');
  const [reliefItemName, setReliefItemName] = useState('');
  const [reliefQtyRequested, setReliefQtyRequested] = useState<number>(100);
  const [reliefUnit, setReliefUnit] = useState('Liters');
  const [reliefPriority, setReliefPriority] = useState<ReliefPriority>('HIGH');
  const [reliefIncidentId, setReliefIncidentId] = useState('');
  const [reliefShelterId, setReliefShelterId] = useState('');

  // Allocation state
  const [allocQty, setAllocQty] = useState<number>(0);
  const [selectedResourceId, setSelectedResourceId] = useState<string>('');

  // Distribution state
  const [distribQty, setDistribQty] = useState<number>(0);

  // Recovery state
  const [recoveryMetrics, setRecoveryMetrics] = useState<RecoveryOverviewMetrics>({
    total_tasks: 0,
    completed_tasks: 0,
    in_progress_tasks: 0,
    overall_recovery_pct: 0,
    tasks: []
  });
  const [showCreateRecoveryModal, setShowCreateRecoveryModal] = useState(false);
  
  // Create Recovery Task Form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskType, setTaskType] = useState<RecoveryTaskType>('ROAD_REPAIR');
  const [taskAgencyId, setTaskAgencyId] = useState('');
  const [taskPriority, setTaskPriority] = useState<RecoveryPriority>('MEDIUM');
  const [taskIncidentId, setTaskIncidentId] = useState('');
  const [taskTargetDate, setTaskTargetDate] = useState('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  // Load initial data
  useEffect(() => {
    loadReliefData();
    loadRecoveryData();
    loadSheltersData();
    if (incidents.length > 0 && !selectedIncidentId) {
      // Pick first incident (preferably resolved or active)
      const target = incidents.find(i => i.status === 'RESOLVED') || incidents[0];
      if (target) {
        setSelectedIncidentId(target.id);
      }
    }
  }, [incidents]);

  useEffect(() => {
    if (selectedIncidentId) {
      loadDamageData(selectedIncidentId);
    }
  }, [selectedIncidentId]);

  const loadDamageData = async (incId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchIncidentDamage(incId);
      setDamageAssessment(data);
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to load damage assessment');
    } finally {
      setLoading(false);
    }
  };

  const loadReliefData = async () => {
    try {
      const data = await fetchReliefRequests();
      setReliefRequests(data);
    } catch (e: any) {
      console.error(e);
    }
  };

  const loadRecoveryData = async () => {
    try {
      const data = await fetchRecoveryTasks();
      setRecoveryMetrics(data);
    } catch (e: any) {
      console.error(e);
    }
  };

  const loadSheltersData = async () => {
    try {
      const sData = await getShelters();
      const rData = await getPrePositionedResources();
      setShelters(sData || []);
      setResources(rData || []);
    } catch (e: any) {
      console.error(e);
    }
  };

  // AI Damage Analysis Helper
  const handleRunAiAnalysis = async () => {
    if (!selectedIncidentId) return;
    setIsAiAnalysing(true);
    setErrorMsg(null);
    try {
      const inc = incidents.find(i => i.id === selectedIncidentId);
      const mediaList = inc?.media || [];
      const imageUrls = mediaList
        .filter(m => m.media_type === 'IMAGE' && m.media_url)
        .map(m => m.media_url);

      const res = await fetch(`${API_BASE}/incidents/${selectedIncidentId}/analyze-damage-evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_urls: imageUrls })
      });

      if (!res.ok) throw new Error('AI damage analysis failed');
      const aiResult = await res.json();

      // If assessment exists, update AI findings
      if (damageAssessment) {
        setDamageAssessment({
          ...damageAssessment,
          is_ai_assisted: true,
          ai_findings: aiResult.ai_findings,
          ai_confidence: aiResult.confidence
        });
      } else {
        setDamageSummary(aiResult.ai_findings || '');
        setDamageLevel(aiResult.suggested_damage_level as DamageLevel || 'MODERATE');
        setShowCreateDamageForm(true);
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'AI analysis temporarily unavailable. Manual assessment can proceed.');
    } finally {
      setIsAiAnalysing(false);
    }
  };

  const handleCreateDamageAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const created = await createIncidentDamage(selectedIncidentId, {
        assessed_by: 'Admin Operator',
        people_affected: Number(peopleAffected),
        people_evacuated: Number(peopleEvacuated),
        people_injured: Number(peopleInjured),
        fatalities: Number(fatalities),
        buildings_damaged: Number(buildingsDamaged),
        roads_damaged: Number(roadsDamaged),
        vehicles_damaged: Number(vehiclesDamaged),
        infrastructure_damaged: Number(infrastructureDamaged),
        estimated_damage_level: damageLevel,
        summary: damageSummary
      });
      setDamageAssessment(created);
      setShowCreateDamageForm(false);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDamage = async () => {
    if (!damageAssessment) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const verified = await verifyDamageAssessment(damageAssessment.id, 'Senior Disaster Operator');
      setDamageAssessment(verified);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Relief Handlers
  const handleCreateRelief = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createReliefRequest({
        incident_id: reliefIncidentId || undefined,
        shelter_id: reliefShelterId || undefined,
        relief_type: reliefType,
        item_name: reliefItemName,
        quantity_requested: Number(reliefQtyRequested),
        unit: reliefUnit,
        priority: reliefPriority,
        requester_id: 'Admin Dispatch'
      });
      setShowCreateReliefModal(false);
      setReliefItemName('');
      loadReliefData();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRelief = async (id: string) => {
    try {
      await approveReliefRequest(id);
      loadReliefData();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocateModalRequest) return;
    try {
      await allocateReliefRequest(allocateModalRequest.id, {
        quantity_allocated: Number(allocQty),
        resource_id: selectedResourceId || undefined
      });
      setAllocateModalRequest(null);
      loadReliefData();
      loadSheltersData();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleDistributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distributeModalRequest) return;
    try {
      await distributeReliefRequest(distributeModalRequest.id, {
        quantity_distributed: Number(distribQty)
      });
      setDistributeModalRequest(null);
      loadReliefData();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  // Recovery Handlers
  const handleCreateRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskAgencyId) {
      setErrorMsg('Please select a responsible agency');
      return;
    }
    setLoading(true);
    try {
      await createRecoveryTask({
        title: taskTitle,
        description: taskDesc,
        task_type: taskType,
        responsible_agency_id: taskAgencyId,
        priority: taskPriority,
        incident_id: taskIncidentId || undefined,
        target_date: taskTargetDate || undefined,
        created_by: 'Admin Command'
      });
      setShowCreateRecoveryModal(false);
      setTaskTitle('');
      setTaskDesc('');
      loadRecoveryData();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async (id: string) => {
    try {
      await startRecoveryTask(id);
      loadRecoveryData();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleCompleteTask = async (id: string) => {
    try {
      await completeRecoveryTask(id);
      loadRecoveryData();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const selectedIncident = incidents.find(i => i.id === selectedIncidentId);

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Tab Switcher */}
      <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                PHASE 5 RECOVERY & RELIEF
              </span>
              <span className="text-xs text-slate-400 font-mono">STEPS 16–18</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Post-Disaster Recovery & Relief Management
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Recorded impact, transparent resource allocation, and agency recovery task tracking.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setSubTab('damage')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                subTab === 'damage'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              Damage Assessment
            </button>
            <button
              onClick={() => setSubTab('relief')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                subTab === 'relief'
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              Relief Requests
            </button>
            <button
              onClick={() => setSubTab('recovery')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                subTab === 'recovery'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Wrench className="w-4 h-4" />
              Recovery Tasks
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-center justify-between text-rose-300 text-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUB TAB 1: DAMAGE ASSESSMENT */}
      {subTab === 'damage' && (
        <div className="space-y-6">
          {/* Selector & AI Trigger bar */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <label className="text-sm font-medium text-slate-300 whitespace-nowrap">Target Incident:</label>
              <select
                value={selectedIncidentId}
                onChange={(e) => setSelectedIncidentId(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500 outline-none w-full md:w-80"
              >
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    [{inc.status}] {inc.title || inc.type} - {inc.location_name || 'Tiptur Zone'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                onClick={handleRunAiAnalysis}
                disabled={isAiAnalysing || !selectedIncidentId}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium transition-all shadow-md disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${isAiAnalysing ? 'animate-spin' : ''}`} />
                {isAiAnalysing ? 'Running AI Vision...' : 'AI Damage Analysis'}
              </button>

              {!damageAssessment && (
                <button
                  onClick={() => setShowCreateDamageForm(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-all shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  Record Impact
                </button>
              )}
            </div>
          </div>

          {/* Damage Assessment Body */}
          {loading ? (
            <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-xl border border-slate-800">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-400" />
              Loading damage assessment details...
            </div>
          ) : damageAssessment ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Detailed Impact Metrics & Evidence */}
              <div className="lg:col-span-2 space-y-6">
                {/* Header Badge & Level */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        damageAssessment.estimated_damage_level === 'CATASTROPHIC' || damageAssessment.estimated_damage_level === 'SEVERE'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : damageAssessment.estimated_damage_level === 'HIGH'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}>
                        {damageAssessment.estimated_damage_level} DAMAGE LEVEL
                      </span>
                      <span className="text-slate-400 text-xs font-mono">
                        Status: <strong className="text-slate-200">{damageAssessment.assessment_status}</strong>
                      </span>
                    </div>

                    {damageAssessment.is_human_verified ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        Human Verified by {damageAssessment.verified_by || 'Admin'}
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          <AlertTriangle className="w-4 h-4" />
                          Pending Human Verification
                        </span>
                        <button
                          onClick={handleVerifyDamage}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all"
                        >
                          Verify Impact
                        </button>
                      </div>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-white mb-2">Impact Summary</h3>
                  <p className="text-slate-300 text-sm bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                    {damageAssessment.summary || 'No narrative summary entered yet.'}
                  </p>

                  {/* Numerical Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">People Affected</div>
                      <div className="text-2xl font-bold text-amber-400">{damageAssessment.people_affected}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Evacuated</div>
                      <div className="text-2xl font-bold text-blue-400">{damageAssessment.people_evacuated}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Injured</div>
                      <div className="text-2xl font-bold text-orange-400">{damageAssessment.people_injured}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Fatalities</div>
                      <div className="text-2xl font-bold text-rose-400">{damageAssessment.fatalities}</div>
                    </div>

                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Buildings Damaged</div>
                      <div className="text-2xl font-bold text-slate-200">{damageAssessment.buildings_damaged}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Roads Damaged</div>
                      <div className="text-2xl font-bold text-slate-200">{damageAssessment.roads_damaged}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Vehicles Damaged</div>
                      <div className="text-2xl font-bold text-slate-200">{damageAssessment.vehicles_damaged}</div>
                    </div>
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 text-center">
                      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Infra Structures</div>
                      <div className="text-2xl font-bold text-slate-200">{damageAssessment.infrastructure_damaged}</div>
                    </div>
                  </div>
                </div>

                {/* Evidence Section */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                  <h3 className="text-md font-semibold text-white mb-3 flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-indigo-400" />
                    Incident Damage Media & Evidence
                  </h3>
                  {selectedIncident?.media && selectedIncident.media.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {selectedIncident.media.map((med, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                          {med.media_type === 'IMAGE' ? (
                            <img src={med.media_url} alt="Damage Evidence" className="w-full h-32 object-cover" />
                          ) : (
                            <div className="p-4 text-xs text-slate-400 text-center">
                              {med.media_type} Evidence
                            </div>
                          )}
                          <div className="absolute bottom-0 inset-x-0 bg-slate-900/90 text-[10px] text-slate-300 p-1 text-center truncate">
                            {med.caption || med.media_type}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-xs italic">No attached incident media files found for this assessment.</p>
                  )}
                </div>
              </div>

              {/* Right Col: AI Findings & Verification Disclaimer */}
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-purple-950/50 border border-indigo-500/30 rounded-2xl p-6 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      AI Assistive Intelligence
                    </span>
                    {damageAssessment.is_ai_assisted && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                        ASSISTED ({damageAssessment.ai_confidence || 'HIGH'})
                      </span>
                    )}
                  </div>

                  <div className="p-4 bg-slate-950/70 border border-indigo-500/20 rounded-xl mb-4 text-xs text-indigo-200 leading-relaxed font-mono">
                    {damageAssessment.ai_findings || 'Run AI Damage Analysis above to summarize multimodal damage evidence.'}
                  </div>

                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300/90 text-[11px] leading-snug">
                    <strong className="block text-amber-400 mb-1">MANDATORY AUDIT RULE:</strong>
                    {damageAssessment.disclaimer || 'AI-assisted assessment — requires human verification'}
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-xs text-slate-400 space-y-2">
                  <div className="font-semibold text-slate-200 text-sm mb-1">Assessment Timeline</div>
                  <div>Created: <span className="text-slate-300">{new Date(damageAssessment.created_at).toLocaleString()}</span></div>
                  <div>Last Updated: <span className="text-slate-300">{new Date(damageAssessment.updated_at).toLocaleString()}</span></div>
                  {damageAssessment.verified_at && (
                    <div>Verified At: <span className="text-emerald-400 font-medium">{new Date(damageAssessment.verified_at).toLocaleString()}</span></div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center">
              <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-200">No Recorded Damage Assessment</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto mt-1 mb-6">
                This incident does not have a recorded impact assessment yet. Use AI Vision assistance or record verified impact data manually.
              </p>
              <button
                onClick={() => setShowCreateDamageForm(true)}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-xl text-sm shadow-lg transition-all"
              >
                Record Impact Assessment
              </button>
            </div>
          )}

          {/* Modal / Form for Creating Damage Assessment */}
          {showCreateDamageForm && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-400" />
                    Record Impact Assessment
                  </h3>
                  <button onClick={() => setShowCreateDamageForm(false)} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateDamageAssessment} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Estimated Damage Level</label>
                    <select
                      value={damageLevel}
                      onChange={(e) => setDamageLevel(e.target.value as DamageLevel)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="LOW">LOW DAMAGE</option>
                      <option value="MODERATE">MODERATE DAMAGE</option>
                      <option value="HIGH">HIGH DAMAGE</option>
                      <option value="SEVERE">SEVERE DAMAGE</option>
                      <option value="CATASTROPHIC">CATASTROPHIC DAMAGE</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">People Affected</label>
                      <input
                        type="number"
                        min="0"
                        value={peopleAffected}
                        onChange={(e) => setPeopleAffected(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Evacuated</label>
                      <input
                        type="number"
                        min="0"
                        value={peopleEvacuated}
                        onChange={(e) => setPeopleEvacuated(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Injured</label>
                      <input
                        type="number"
                        min="0"
                        value={peopleInjured}
                        onChange={(e) => setPeopleInjured(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Fatalities</label>
                      <input
                        type="number"
                        min="0"
                        value={fatalities}
                        onChange={(e) => setFatalities(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Buildings Damaged</label>
                      <input
                        type="number"
                        min="0"
                        value={buildingsDamaged}
                        onChange={(e) => setBuildingsDamaged(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Roads Damaged</label>
                      <input
                        type="number"
                        min="0"
                        value={roadsDamaged}
                        onChange={(e) => setRoadsDamaged(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Vehicles Damaged</label>
                      <input
                        type="number"
                        min="0"
                        value={vehiclesDamaged}
                        onChange={(e) => setVehiclesDamaged(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Infra Structures</label>
                      <input
                        type="number"
                        min="0"
                        value={infrastructureDamaged}
                        onChange={(e) => setInfrastructureDamaged(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Impact Narrative Summary</label>
                    <textarea
                      rows={3}
                      value={damageSummary}
                      onChange={(e) => setDamageSummary(e.target.value)}
                      placeholder="Describe observed infrastructure damage and relief needs..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowCreateDamageForm(false)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-xl shadow-lg"
                    >
                      Save Assessment
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB TAB 2: RELIEF REQUESTS */}
      {subTab === 'relief' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">Active Disaster Relief Requests</h3>
              <p className="text-xs text-slate-400">Manage item requests, inventory allocation, and distribution.</p>
            </div>
            <button
              onClick={() => setShowCreateReliefModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              New Relief Request
            </button>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Relief Item</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Shelter / Location</th>
                    <th className="px-4 py-3">Requested</th>
                    <th className="px-4 py-3">Allocated</th>
                    <th className="px-4 py-3">Distributed</th>
                    <th className="px-4 py-3">Remaining Alloc.</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {reliefRequests.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                        No relief requests recorded.
                      </td>
                    </tr>
                  ) : (
                    reliefRequests.map((req) => {
                      const remaining = Math.max(0, req.quantity_allocated - req.quantity_distributed);
                      const shelterName = shelters.find(s => s.id === req.shelter_id)?.name || req.location || 'Central Disaster Zone';
                      return (
                        <tr key={req.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-white">
                            <div>{req.item_name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{req.relief_type}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              req.priority === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                              req.priority === 'HIGH' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                              'bg-slate-800 text-slate-300'
                            }`}>
                              {req.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {shelterName}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-200">{req.quantity_requested} {req.unit}</td>
                          <td className="px-4 py-3 font-bold text-blue-400">{req.quantity_allocated} {req.unit}</td>
                          <td className="px-4 py-3 font-bold text-emerald-400">{req.quantity_distributed} {req.unit}</td>
                          <td className="px-4 py-3 font-bold text-amber-400">{remaining} {req.unit}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-950 border border-slate-700 text-slate-300">
                              {req.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                            {req.status === 'REQUESTED' && (
                              <button
                                onClick={() => handleApproveRelief(req.id)}
                                className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded border border-emerald-500/40 text-[11px] transition-all"
                              >
                                Approve
                              </button>
                            )}
                            {(req.status === 'APPROVED' || req.status === 'ALLOCATED') && req.quantity_allocated < req.quantity_requested && (
                              <button
                                onClick={() => {
                                  setAllocateModalRequest(req);
                                  setAllocQty(req.quantity_requested - req.quantity_allocated);
                                }}
                                className="px-2.5 py-1 bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white rounded border border-blue-500/40 text-[11px] transition-all"
                              >
                                Allocate
                              </button>
                            )}
                            {(req.status === 'ALLOCATED' || req.status === 'IN_DISTRIBUTION') && remaining > 0 && (
                              <button
                                onClick={() => {
                                  setDistributeModalRequest(req);
                                  setDistribQty(remaining);
                                }}
                                className="px-2.5 py-1 bg-purple-600/30 hover:bg-purple-600 text-purple-300 hover:text-white rounded border border-purple-500/40 text-[11px] transition-all"
                              >
                                Distribute
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Create Relief Modal */}
          {showCreateReliefModal && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <HeartHandshake className="w-5 h-5 text-blue-400" />
                    Create Relief Request
                  </h3>
                  <button onClick={() => setShowCreateReliefModal(false)} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateRelief} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Item Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Clean Drinking Water Packets"
                      value={reliefItemName}
                      onChange={(e) => setReliefItemName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Relief Category</label>
                      <select
                        value={reliefType}
                        onChange={(e) => setReliefType(e.target.value as ReliefType)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      >
                        <option value="WATER">WATER</option>
                        <option value="FOOD">FOOD</option>
                        <option value="MEDICAL">MEDICAL</option>
                        <option value="SHELTER">SHELTER</option>
                        <option value="CLOTHING">CLOTHING</option>
                        <option value="BLANKETS">BLANKETS</option>
                        <option value="HYGIENE">HYGIENE</option>
                        <option value="POWER">POWER</option>
                        <option value="COMMUNICATION">COMMUNICATION</option>
                        <option value="TRANSPORT">TRANSPORT</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Priority</label>
                      <select
                        value={reliefPriority}
                        onChange={(e) => setReliefPriority(e.target.value as ReliefPriority)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Quantity Requested</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={reliefQtyRequested}
                        onChange={(e) => setReliefQtyRequested(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Unit</label>
                      <input
                        type="text"
                        required
                        placeholder="Liters, Kits, Boxes..."
                        value={reliefUnit}
                        onChange={(e) => setReliefUnit(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Associated Evacuation Shelter</label>
                    <select
                      value={reliefShelterId}
                      onChange={(e) => setReliefShelterId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    >
                      <option value="">-- General Disaster Area --</option>
                      {shelters.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} (Occupancy: {s.current_occupancy}/{s.capacity})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowCreateReliefModal(false)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl shadow-lg"
                    >
                      Submit Request
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Allocation Modal */}
          {allocateModalRequest && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
                <h3 className="text-lg font-bold text-white mb-2">Allocate Relief Stock</h3>
                <p className="text-xs text-slate-400 mb-4">
                  Allocate from pre-positioned disaster resource inventory to fulfill <strong>{allocateModalRequest.item_name}</strong>.
                </p>

                <form onSubmit={handleAllocateSubmit} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Select Pre-Positioned Inventory Resource</label>
                    <select
                      value={selectedResourceId}
                      onChange={(e) => setSelectedResourceId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    >
                      <option value="">-- Reserve Stock directly --</option>
                      {resources.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.resource_name} (Stock: {r.quantity} {r.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Quantity to Allocate (Max Requested: {allocateModalRequest.quantity_requested})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={allocateModalRequest.quantity_requested - allocateModalRequest.quantity_allocated}
                      value={allocQty}
                      onChange={(e) => setAllocQty(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setAllocateModalRequest(null)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow"
                    >
                      Confirm Allocation
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Distribution Modal */}
          {distributeModalRequest && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
                <h3 className="text-lg font-bold text-white mb-2">Mark Relief Distributed</h3>
                <p className="text-xs text-slate-400 mb-4">
                  Confirm physical delivery of <strong>{distributeModalRequest.item_name}</strong> to disaster victims.
                </p>

                <form onSubmit={handleDistributeSubmit} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Quantity Distributed (Max Allocated: {distributeModalRequest.quantity_allocated})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={distributeModalRequest.quantity_allocated - distributeModalRequest.quantity_distributed}
                      value={distribQty}
                      onChange={(e) => setDistribQty(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setDistributeModalRequest(null)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl shadow"
                    >
                      Confirm Distribution
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB TAB 3: RECOVERY TASKS */}
      {subTab === 'recovery' && (
        <div className="space-y-6">
          {/* Recovery Overview Cards (Computed strictly from DB) */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Total Tasks</div>
              <div className="text-3xl font-extrabold text-white">{recoveryMetrics.total_tasks}</div>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Completed</div>
              <div className="text-3xl font-extrabold text-emerald-400">{recoveryMetrics.completed_tasks}</div>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">In Progress</div>
              <div className="text-3xl font-extrabold text-blue-400">{recoveryMetrics.in_progress_tasks}</div>
            </div>
            <div className="bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-lg">
              <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider mb-1">Overall Recovery</div>
              <div className="text-3xl font-extrabold text-emerald-300">{recoveryMetrics.overall_recovery_pct.toFixed(1)}%</div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">Longer-Term Recovery Task Tracking</h3>
              <p className="text-xs text-slate-400">Assigned agency reconstruction, infrastructure repairs, and sanitation.</p>
            </div>
            <button
              onClick={() => setShowCreateRecoveryModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-xl shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              New Recovery Task
            </button>
          </div>

          {/* Recovery Tasks List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recoveryMetrics.tasks.length === 0 ? (
              <div className="col-span-2 p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
                No recovery tasks created yet.
              </div>
            ) : (
              recoveryMetrics.tasks.map((t) => {
                const agencyName = agencies.find(a => a.id === t.responsible_agency_id)?.name || 'Assigned Agency';
                return (
                  <div key={t.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3 relative">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                          {t.task_type}
                        </span>
                        <h4 className="text-base font-bold text-white mt-1">{t.title}</h4>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        t.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        t.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                        t.status === 'BLOCKED' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        'bg-slate-800 text-slate-300'
                      }`}>
                        {t.status}
                      </span>
                    </div>

                    <p className="text-slate-400 text-xs line-clamp-2">{t.description || 'No description provided.'}</p>

                    <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                      <div>Agency: <strong className="text-slate-200">{agencyName}</strong></div>
                      <div>Priority: <strong className="text-amber-400">{t.priority}</strong></div>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Completion Progress</span>
                        <span className="font-bold text-slate-200">{t.progress_percent}%</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-500 ${
                            t.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${t.progress_percent}%` }}
                        />
                      </div>
                    </div>

                    {/* Task Actions */}
                    <div className="flex justify-end gap-2 pt-2">
                      {t.status === 'PLANNED' && (
                        <button
                          onClick={() => handleStartTask(t.id)}
                          className="px-3 py-1 bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white rounded-lg text-xs font-semibold border border-blue-500/40 transition-all"
                        >
                          Start Task
                        </button>
                      )}
                      {t.status === 'IN_PROGRESS' && (
                        <button
                          onClick={() => handleCompleteTask(t.id)}
                          className="px-3 py-1 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-lg text-xs font-semibold border border-emerald-500/40 transition-all"
                        >
                          Mark Complete (100%)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Create Recovery Task Modal */}
          {showCreateRecoveryModal && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-emerald-400" />
                    Create Recovery Task
                  </h3>
                  <button onClick={() => setShowCreateRecoveryModal(false)} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateRecovery} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Task Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. NH-206 Road Surface & Debris Clearance"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Task Type</label>
                      <select
                        value={taskType}
                        onChange={(e) => setTaskType(e.target.value as RecoveryTaskType)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      >
                        <option value="ROAD_REPAIR">ROAD REPAIR</option>
                        <option value="BUILDING_REPAIR">BUILDING REPAIR</option>
                        <option value="POWER_RESTORATION">POWER RESTORATION</option>
                        <option value="WATER_RESTORATION">WATER RESTORATION</option>
                        <option value="DEBRIS_CLEARANCE">DEBRIS CLEARANCE</option>
                        <option value="SHELTER_REPAIR">SHELTER REPAIR</option>
                        <option value="MEDICAL_RECOVERY">MEDICAL RECOVERY</option>
                        <option value="INFRASTRUCTURE_REPAIR">INFRASTRUCTURE REPAIR</option>
                        <option value="ENVIRONMENTAL_CLEANUP">ENVIRONMENTAL CLEANUP</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Responsible Agency</label>
                      <select
                        required
                        value={taskAgencyId}
                        onChange={(e) => setTaskAgencyId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      >
                        <option value="">-- Select Agency --</option>
                        {agencies.map(a => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Description & Scope</label>
                    <textarea
                      rows={2}
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      placeholder="Detailed repair goals..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Priority</label>
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as RecoveryPriority)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Target Completion Date</label>
                      <input
                        type="date"
                        value={taskTargetDate}
                        onChange={(e) => setTaskTargetDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowCreateRecoveryModal(false)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl shadow-lg"
                    >
                      Create Recovery Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
