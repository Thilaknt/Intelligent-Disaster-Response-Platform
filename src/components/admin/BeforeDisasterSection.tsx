import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  AlertTriangle,
  Flame,
  Droplets,
  Mountain,
  Activity,
  CheckCircle2,
  Clock,
  Plus,
  Radio,
  Send,
  XCircle,
  Eye,
  FileCheck,
  Building2,
  Trash2,
  Edit,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  RiskZone,
  PreparednessPlan,
  PreparednessOverviewMetrics,
  Alert,
  getRiskZones,
  createRiskZone,
  deleteRiskZone,
  getPreparednessPlans,
  updateChecklistItem,
  getAlerts,
  createAlert,
  publishAlert,
  cancelAlert,
} from '../../lib/api/risk';
import { WeatherIntelligencePanel } from './WeatherIntelligencePanel';
import { SachetCapAlertsPanel } from './SachetCapAlertsPanel';
import { SheltersPrepositioningTab } from './SheltersPrepositioningTab';

export const BeforeDisasterSection: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'risk' | 'preparedness' | 'alerts' | 'shelters'>('risk');
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [prepMetrics, setPrepMetrics] = useState<PreparednessOverviewMetrics | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modals
  const [showCreateZoneModal, setShowCreateZoneModal] = useState(false);
  const [showCreateAlertModal, setShowCreateAlertModal] = useState(false);
  const [publishingAlertId, setPublishingAlertId] = useState<string | null>(null);

  // New Risk Zone Form State
  const [newZone, setNewZone] = useState({
    name: '',
    risk_type: 'FLOOD',
    severity: 'HIGH',
    latitude: 13.265,
    longitude: 76.476,
    radius_km: 2.0,
    description: '',
  });

  // New Alert Form State
  const [newAlert, setNewAlert] = useState({
    title: '',
    message: '',
    alert_type: 'FLOOD_WARNING',
    severity: 'WARNING',
    target_scope: 'GLOBAL',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [zonesData, prepData, alertsData] = await Promise.all([
        getRiskZones(),
        getPreparednessPlans(),
        getAlerts(),
      ]);
      setRiskZones(zonesData);
      setPrepMetrics(prepData);
      setAlerts(alertsData);
      setActionError(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to load preparedness data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateRiskZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRiskZone(newZone as any);
      setShowCreateZoneModal(false);
      setNewZone({
        name: '',
        risk_type: 'FLOOD',
        severity: 'HIGH',
        latitude: 13.265,
        longitude: 76.476,
        radius_km: 2.0,
        description: '',
      });
      fetchData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleDeleteRiskZone = async (id: string) => {
    if (!confirm('Are you sure you want to delete this risk zone?')) return;
    try {
      await deleteRiskZone(id);
      fetchData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleToggleChecklistStatus = async (itemId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await updateChecklistItem(itemId, { status: nextStatus as any });
      fetchData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAlert(newAlert as any);
      setShowCreateAlertModal(false);
      setNewAlert({
        title: '',
        message: '',
        alert_type: 'FLOOD_WARNING',
        severity: 'WARNING',
        target_scope: 'GLOBAL',
      });
      fetchData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handlePublishAlert = async (id: string) => {
    try {
      setPublishingAlertId(id);
      await publishAlert(id);
      setPublishingAlertId(null);
      fetchData();
    } catch (err: any) {
      setPublishingAlertId(null);
      setActionError(err.message);
    }
  };

  const handleCancelAlert = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this published alert?')) return;
    try {
      await cancelAlert(id);
      fetchData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // Metrics derived from database
  const activeZonesCount = riskZones.filter((z) => z.active).length;
  const criticalZonesCount = riskZones.filter((z) => z.severity === 'HIGH' || z.severity === 'CRITICAL').length;
  const activePlansCount = prepMetrics?.active_plans || 0;
  const readinessPct = prepMetrics?.overall_readiness_pct || 0.0;
  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              BEFORE-DISASTER OPERATIONS
            </span>
            <span className="text-slate-500 text-xs">• Risk Intelligence & Early Warning Grid</span>
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">Preparedness & Early Warning Command</h2>
        </div>

        {/* Operational Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateZoneModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition border border-slate-700"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            New Demo Risk Zone
          </button>
          <button
            onClick={() => setShowCreateAlertModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold transition border border-amber-500/30"
          >
            <Radio className="w-4 h-4 text-amber-400" />
            Draft Early Warning Alert
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>⚠️ {actionError}</span>
          <button onClick={() => setActionError(null)} className="text-rose-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Open-Meteo Weather Intelligence Widget */}
      <WeatherIntelligencePanel latitude={13.2650} longitude={76.4760} />

      {/* Database Derived Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Risk Zones</span>
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{activeZonesCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Authoritative PostGIS geometry</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>High/Critical Hazards</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 mt-2">{criticalZonesCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Elevated risk profiles</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Preparedness Plans</span>
            <FileCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{activePlansCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Agency action plans</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Overall Readiness</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 mt-2">{readinessPct}%</div>
          <div className="text-[10px] text-slate-500 mt-1">Checklist completion score</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Published Alerts</span>
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2">{activeAlertsCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Human-approved warnings</div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('risk')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'risk'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          1. Risk Intelligence ({riskZones.length})
        </button>

        <button
          onClick={() => setActiveSubTab('preparedness')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'preparedness'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          2. Preparedness Plans ({prepMetrics?.total_plans || 0})
        </button>

        <button
          onClick={() => setActiveSubTab('alerts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'alerts'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Radio className="w-4 h-4" />
          3. Early Warnings & Alerts ({alerts.length})
        </button>

        <button
          onClick={() => setActiveSubTab('shelters')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            activeSubTab === 'shelters'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          4. Shelters & Pre-Positioning
        </button>
      </div>

      {/* Sub-tab 1: Risk Intelligence */}
      {activeSubTab === 'risk' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>
                Risk zones define spatial hazard boundaries evaluated dynamically against citizen positions and service command grids using PostGIS geodesics.
              </span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-mono border border-slate-700">
              DEMO / SIMULATED DATA
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Zone Name</th>
                  <th className="p-3.5">Risk Type</th>
                  <th className="p-3.5">Severity</th>
                  <th className="p-3.5">Coordinates & Radius</th>
                  <th className="p-3.5">Source Label</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {riskZones.map((z) => (
                  <tr key={z.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3.5 font-medium text-white">
                      <div>{z.name}</div>
                      <div className="text-[11px] text-slate-400 font-normal mt-0.5 line-clamp-1">{z.description}</div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                        {z.risk_type}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          z.severity === 'CRITICAL'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : z.severity === 'HIGH'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {z.severity}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-400">
                      {z.latitude.toFixed(4)}, {z.longitude.toFixed(4)} ({z.radius_km} km)
                    </td>
                    <td className="p-3.5">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20">
                        {z.source}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {z.active ? (
                        <span className="text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                          ● Active
                        </span>
                      ) : (
                        <span className="text-slate-500 font-normal text-[11px]">Inactive</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleDeleteRiskZone(z.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                        title="Delete Risk Zone"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Preparedness Plans */}
      {activeSubTab === 'preparedness' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prepMetrics?.plans.map((plan) => (
              <div key={plan.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          plan.priority === 'CRITICAL'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : plan.priority === 'HIGH'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {plan.priority} PRIORITY
                      </span>
                      <span className="text-xs text-slate-400 font-mono">STATUS: {plan.status}</span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1.5">{plan.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{plan.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-xl font-bold text-emerald-400">{plan.readiness_percentage}%</div>
                    <div className="text-[10px] text-slate-500">Readiness Score</div>
                  </div>
                </div>

                {/* Readiness Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Task Completion</span>
                    <span>
                      {plan.completed_items} of {plan.total_items} Tasks
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                      style={{ width: `${plan.readiness_percentage}%` }}
                    />
                  </div>
                </div>

                {/* Checklist Items */}
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <h4 className="text-xs font-semibold text-slate-300">Action Checklist</h4>
                  <div className="space-y-2">
                    {plan.checklist_items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleToggleChecklistStatus(item.id, item.status)}
                        className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 cursor-pointer hover:border-slate-700 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2
                            className={`w-4 h-4 flex-shrink-0 ${
                              item.status === 'COMPLETED' ? 'text-emerald-400' : 'text-slate-600'
                            }`}
                          />
                          <div>
                            <div
                              className={`text-xs font-medium ${
                                item.status === 'COMPLETED' ? 'text-slate-400 line-through' : 'text-slate-200'
                              }`}
                            >
                              {item.task}
                            </div>
                            {item.required_equipment && (
                              <div className="text-[10px] text-slate-500">Req: {item.required_equipment}</div>
                            )}
                          </div>
                        </div>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            item.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : item.status === 'IN_PROGRESS'
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Early Warnings & Alerts */}
      {activeSubTab === 'alerts' && (
        <div className="space-y-6">
          {/* SACHET / CAP Official External Alerts Ingestion Panel */}
          <SachetCapAlertsPanel onAlertImported={fetchData} />

          {/* Mandatory Human Authorization Safety Notice */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200 space-y-1">
              <div className="font-bold text-amber-300">SAFETY & AUTHORIZATION RULE</div>
              <div>
                Official emergency warnings are <strong>NEVER issued autonomously by AI</strong>. Gemini assists solely with structuring/summarizing draft text. An authorized human Administrator must explicitly create and click <strong>[PUBLISH EMERGENCY ALERT]</strong>.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alerts.map((alt) => (
              <div
                key={alt.id}
                className={`p-5 rounded-2xl border space-y-3 ${
                  alt.status === 'ACTIVE'
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          alt.severity === 'CRITICAL' || alt.severity === 'WARNING'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {alt.severity}
                      </span>
                      <span className="text-xs font-mono text-slate-400">{alt.alert_type}</span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1.5">{alt.title}</h3>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      alt.status === 'ACTIVE'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
                        : alt.status === 'DRAFT'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {alt.status}
                  </span>
                </div>

                <p className="text-xs text-slate-300">{alt.message}</p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                  <div>Scope: <span className="text-white font-mono">{alt.target_scope}</span></div>
                  {alt.issued_at && (
                    <div>Issued: {new Date(alt.issued_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-end gap-2 pt-2">
                  {alt.status === 'DRAFT' && (
                    <button
                      onClick={() => handlePublishAlert(alt.id)}
                      disabled={publishingAlertId === alt.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-emerald-500/20"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {publishingAlertId === alt.id ? 'PUBLISHING...' : 'PUBLISH EMERGENCY ALERT'}
                    </button>
                  )}

                  {alt.status === 'ACTIVE' && (
                    <button
                      onClick={() => handleCancelAlert(alt.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold transition border border-rose-500/30"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      CANCEL ALERT
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Shelters & Pre-Positioning */}
      {activeSubTab === 'shelters' && (
        <SheltersPrepositioningTab />
      )}

      {/* Modal 1: Create Risk Zone */}
      <AnimatePresence>
        {showCreateZoneModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-white"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-emerald-400" />
                  Create Demo Risk Zone
                </h3>
                <button onClick={() => setShowCreateZoneModal(false)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateRiskZone} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Zone Name</label>
                  <input
                    type="text"
                    required
                    value={newZone.name}
                    onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    placeholder="e.g. Tiptur River Basin Flood Zone"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Risk Type</label>
                    <select
                      value={newZone.risk_type}
                      onChange={(e) => setNewZone({ ...newZone, risk_type: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="FLOOD">FLOOD</option>
                      <option value="FIRE">FIRE</option>
                      <option value="LANDSLIDE">LANDSLIDE</option>
                      <option value="CYCLONE">CYCLONE</option>
                      <option value="EARTHQUAKE">EARTHQUAKE</option>
                      <option value="INDUSTRIAL">INDUSTRIAL</option>
                      <option value="MULTI_HAZARD">MULTI_HAZARD</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Severity</label>
                    <select
                      value={newZone.severity}
                      onChange={(e) => setNewZone({ ...newZone, severity: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MODERATE">MODERATE</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={newZone.latitude}
                      onChange={(e) => setNewZone({ ...newZone, latitude: parseFloat(e.target.value) })}
                      className="w-full p-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={newZone.longitude}
                      onChange={(e) => setNewZone({ ...newZone, longitude: parseFloat(e.target.value) })}
                      className="w-full p-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Radius (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newZone.radius_km}
                      onChange={(e) => setNewZone({ ...newZone, radius_km: parseFloat(e.target.value) })}
                      className="w-full p-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newZone.description}
                    onChange={(e) => setNewZone({ ...newZone, description: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    placeholder="Hazard context & vulnerable sectors"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateZoneModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
                  >
                    Create Risk Zone
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Create Alert */}
      <AnimatePresence>
        {showCreateAlertModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-white"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <Radio className="w-5 h-5 text-amber-400" />
                  Draft Emergency Alert
                </h3>
                <button onClick={() => setShowCreateAlertModal(false)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Alert Headline</label>
                  <input
                    type="text"
                    required
                    value={newAlert.title}
                    onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    placeholder="e.g. Flash Flood Advisory — Tiptur Sector 4"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Alert Type</label>
                    <select
                      value={newAlert.alert_type}
                      onChange={(e) => setNewAlert({ ...newAlert, alert_type: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="FLOOD_WARNING">FLOOD_WARNING</option>
                      <option value="FIRE_WARNING">FIRE_WARNING</option>
                      <option value="LANDSLIDE_WARNING">LANDSLIDE_WARNING</option>
                      <option value="GENERAL_EMERGENCY">GENERAL_EMERGENCY</option>
                      <option value="PREPAREDNESS_NOTICE">PREPAREDNESS_NOTICE</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Severity</label>
                    <select
                      value={newAlert.severity}
                      onChange={(e) => setNewAlert({ ...newAlert, severity: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="INFO">INFO</option>
                      <option value="ADVISORY">ADVISORY</option>
                      <option value="WARNING">WARNING</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Emergency Message & Safety Action</label>
                  <textarea
                    rows={3}
                    required
                    value={newAlert.message}
                    onChange={(e) => setNewAlert({ ...newAlert, message: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    placeholder="Clear guidance for citizens and responders"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateAlertModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                  >
                    Save Draft Alert
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
