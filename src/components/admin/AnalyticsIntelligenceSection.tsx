import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Activity,
  ShieldCheck,
  Building2,
  Package,
  Home,
  HeartHandshake,
  Wrench,
  AlertTriangle,
  Clock,
  RefreshCw,
  Zap,
  CheckCircle2,
  XCircle,
  Radio,
  Layers,
  Database,
  CloudSun,
  Rss,
  Info
} from 'lucide-react';
import {
  AnalyticsOverview,
  AnalyticsResponseTiming,
  AnalyticsAgency,
  AnalyticsResource,
  AnalyticsShelter,
  AnalyticsRelief,
  AnalyticsRecovery,
  AnalyticsDamage,
  AnalyticsRisk,
  SystemHealthStatus,
  fetchAnalyticsOverview,
  fetchAnalyticsResponse,
  fetchAnalyticsAgencies,
  fetchAnalyticsResources,
  fetchAnalyticsShelters,
  fetchAnalyticsRelief,
  fetchAnalyticsRecovery,
  fetchAnalyticsDamage,
  fetchAnalyticsRisk,
  fetchSystemHealth
} from '../../lib/api/analytics';

export const AnalyticsIntelligenceSection: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'overview' | 'response' | 'agencies' | 'resources_shelters' | 'relief_recovery' | 'risk' | 'health'>('overview');

  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [responseStats, setResponseStats] = useState<AnalyticsResponseTiming | null>(null);
  const [agenciesStats, setAgenciesStats] = useState<AnalyticsAgency[]>([]);
  const [resourcesStats, setResourcesStats] = useState<AnalyticsResource | null>(null);
  const [shelterStats, setShelterStats] = useState<AnalyticsShelter | null>(null);
  const [reliefStats, setReliefStats] = useState<AnalyticsRelief | null>(null);
  const [recoveryStats, setRecoveryStats] = useState<AnalyticsRecovery | null>(null);
  const [damageStats, setDamageStats] = useState<AnalyticsDamage | null>(null);
  const [riskStats, setRiskStats] = useState<AnalyticsRisk | null>(null);
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus | null>(null);

  const loadAllAnalytics = async () => {
    setLoading(true);
    try {
      const [o, resp, ag, res, sh, rel, rec, dam, rsk, h] = await Promise.all([
        fetchAnalyticsOverview().catch(() => null),
        fetchAnalyticsResponse().catch(() => null),
        fetchAnalyticsAgencies().catch(() => []),
        fetchAnalyticsResources().catch(() => null),
        fetchAnalyticsShelters().catch(() => null),
        fetchAnalyticsRelief().catch(() => null),
        fetchAnalyticsRecovery().catch(() => null),
        fetchAnalyticsDamage().catch(() => null),
        fetchAnalyticsRisk().catch(() => null),
        fetchSystemHealth().catch(() => null)
      ]);

      setOverview(o);
      setResponseStats(resp);
      setAgenciesStats(ag);
      setResourcesStats(res);
      setShelterStats(sh);
      setReliefStats(rel);
      setRecoveryStats(rec);
      setDamageStats(dam);
      setRiskStats(rsk);
      setHealthStatus(h);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAnalytics();
  }, []);

  const getHealthBadge = (val: string = 'UNKNOWN') => {
    if (val === 'HEALTHY' || val === 'ok') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5" />
          HEALTHY
        </span>
      );
    }
    if (val === 'DEGRADED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="w-3.5 h-3.5" />
          DEGRADED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
        <XCircle className="w-3.5 h-3.5" />
        UNAVAILABLE
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                PHASE 6 INTELLIGENCE
              </span>
              <span className="text-xs text-slate-400 font-mono">STEPS 19–21</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-indigo-400" />
              Operational Analytics & System Resilience
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Calculated metrics from active records, milestone timing analytics, and component health.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAllAnalytics}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Analytics
            </button>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
              LIVE OPERATIONAL DATA
            </span>
          </div>
        </div>

        {/* Sub-Tab Navigation Bar */}
        <div className="flex flex-wrap items-center gap-1.5 mt-6 pt-4 border-t border-slate-800/80">
          <button
            onClick={() => setSubTab('overview')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Operational Overview
          </button>

          <button
            onClick={() => setSubTab('response')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'response'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Response Performance
          </button>

          <button
            onClick={() => setSubTab('agencies')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'agencies'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Agencies & Workload
          </button>

          <button
            onClick={() => setSubTab('resources_shelters')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'resources_shelters'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Resources & Shelters
          </button>

          <button
            onClick={() => setSubTab('relief_recovery')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'relief_recovery'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            Relief & Recovery
          </button>

          <button
            onClick={() => setSubTab('risk')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'risk'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Risk & Preparedness
          </button>

          <button
            onClick={() => setSubTab('health')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'health'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            System Health & Resilience
          </button>
        </div>
      </div>

      {/* Main Tab Views */}
      {loading ? (
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
          Calculating operational analytics from persisted database records...
        </div>
      ) : (
        <>
          {/* SUB TAB 1: OPERATIONAL OVERVIEW */}
          {subTab === 'overview' && overview && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Total Incidents</div>
                  <div className="text-3xl font-extrabold text-white">{overview.total_incidents}</div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Active Incidents</div>
                  <div className="text-3xl font-extrabold text-amber-400">{overview.active_incidents}</div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Resolved Incidents</div>
                  <div className="text-3xl font-extrabold text-emerald-400">{overview.resolved_incidents}</div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Avg Resolution Time</div>
                  <div className="text-3xl font-extrabold text-indigo-400">{overview.avg_resolution_time_seconds}s</div>
                </div>
              </div>

              {/* Categorization Grids */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    Incidents by Severity
                  </h3>
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.incidents_by_severity).length === 0 ? (
                      <p className="text-slate-500 italic">No recorded incident severity data.</p>
                    ) : (
                      Object.entries(overview.incidents_by_severity).map(([sev, cnt]) => (
                        <div key={sev} className="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-800">
                          <span className="font-mono text-slate-300 font-semibold">{sev}</span>
                          <span className="font-extrabold text-white bg-slate-800 px-2 py-0.5 rounded">{cnt}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-cyan-400" />
                    Incidents by Source
                  </h3>
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.incidents_by_source).length === 0 ? (
                      <p className="text-slate-500 italic">No recorded incident source data.</p>
                    ) : (
                      Object.entries(overview.incidents_by_source).map(([src, cnt]) => (
                        <div key={src} className="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-800">
                          <span className="font-mono text-slate-300 font-semibold">{src}</span>
                          <span className="font-extrabold text-white bg-slate-800 px-2 py-0.5 rounded">{cnt}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-amber-400" />
                    Incidents by Type
                  </h3>
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.incidents_by_type).length === 0 ? (
                      <p className="text-slate-500 italic">No recorded incident type data.</p>
                    ) : (
                      Object.entries(overview.incidents_by_type).map(([t, cnt]) => (
                        <div key={t} className="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-800">
                          <span className="font-mono text-slate-300 font-semibold">{t}</span>
                          <span className="font-extrabold text-white bg-slate-800 px-2 py-0.5 rounded">{cnt}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB TAB 2: RESPONSE PERFORMANCE */}
          {subTab === 'response' && responseStats && (
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-indigo-400" />
                  Lifecycle Response Pipeline Milestones
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  Aggregate times calculated strictly from recorded assignment milestone timestamps across {responseStats.total_assignments_analyzed} assignments.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">Report Intake → Assignment</div>
                    <div className="text-2xl font-bold text-indigo-400">{responseStats.report_to_assignment.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.report_to_assignment.min}s | Max: {responseStats.report_to_assignment.max}s ({responseStats.report_to_assignment.observations} obs)
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">Assignment → Acceptance</div>
                    <div className="text-2xl font-bold text-blue-400">{responseStats.assignment_to_acceptance.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.assignment_to_acceptance.min}s | Max: {responseStats.assignment_to_acceptance.max}s ({responseStats.assignment_to_acceptance.observations} obs)
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">Acceptance → En Route</div>
                    <div className="text-2xl font-bold text-cyan-400">{responseStats.acceptance_to_en_route.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.acceptance_to_en_route.min}s | Max: {responseStats.acceptance_to_en_route.max}s ({responseStats.acceptance_to_en_route.observations} obs)
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">En Route → Arrived</div>
                    <div className="text-2xl font-bold text-amber-400">{responseStats.en_route_to_arrived.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.en_route_to_arrived.min}s | Max: {responseStats.en_route_to_arrived.max}s ({responseStats.en_route_to_arrived.observations} obs)
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">Arrived → Responding</div>
                    <div className="text-2xl font-bold text-orange-400">{responseStats.arrived_to_responding.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.arrived_to_responding.min}s | Max: {responseStats.arrived_to_responding.max}s ({responseStats.arrived_to_responding.observations} obs)
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400 font-semibold">Responding → Resolved</div>
                    <div className="text-2xl font-bold text-emerald-400">{responseStats.responding_to_resolved.average}s avg</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Min: {responseStats.responding_to_resolved.min}s | Max: {responseStats.responding_to_resolved.max}s ({responseStats.responding_to_resolved.observations} obs)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB TAB 3: AGENCIES & WORKLOAD */}
          {subTab === 'agencies' && (
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-indigo-400" />
                  Registered Emergency Services & Workload Summary
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Agency</th>
                        <th className="px-4 py-3">Service Type</th>
                        <th className="px-4 py-3">Active Responders</th>
                        <th className="px-4 py-3">Incidents Assigned</th>
                        <th className="px-4 py-3">Incidents Resolved</th>
                        <th className="px-4 py-3">Active Workload</th>
                        <th className="px-4 py-3">Completion Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {agenciesStats.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                            No registered agencies found.
                          </td>
                        </tr>
                      ) : (
                        agenciesStats.map((ag) => (
                          <tr key={ag.agency_id} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-semibold text-white">{ag.agency_name}</td>
                            <td className="px-4 py-3 font-mono text-indigo-300">{ag.service_type}</td>
                            <td className="px-4 py-3 font-bold text-slate-200">{ag.responders_count}</td>
                            <td className="px-4 py-3 font-bold text-slate-200">{ag.incidents_assigned}</td>
                            <td className="px-4 py-3 font-bold text-emerald-400">{ag.incidents_resolved}</td>
                            <td className="px-4 py-3 font-bold text-amber-400">{ag.active_assignments}</td>
                            <td className="px-4 py-3 font-bold text-cyan-400">{ag.completion_rate_pct}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUB TAB 4: RESOURCES & SHELTERS */}
          {subTab === 'resources_shelters' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Resources Card */}
                {resourcesStats && (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Package className="w-5 h-5 text-blue-400" />
                      Pre-Positioned Resource Inventory
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Total Inventory Stock</span>
                        <strong className="text-xl font-bold text-white">{resourcesStats.total_inventory_units} units</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Available Inventory</span>
                        <strong className="text-xl font-bold text-emerald-400">{resourcesStats.available_units} units</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Deployed Stock</span>
                        <strong className="text-xl font-bold text-amber-400">{resourcesStats.deployed_units} units</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Stock Utilization</span>
                        <strong className="text-xl font-bold text-indigo-400">{resourcesStats.utilization_percentage}%</strong>
                      </div>
                    </div>

                    {resourcesStats.resource_shortages.length > 0 && (
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-300 space-y-1">
                        <strong className="block text-amber-400 font-semibold">Low Stock Inventory Alerts (&lt; 5 units):</strong>
                        {resourcesStats.resource_shortages.map((item) => (
                          <div key={item.id} className="flex justify-between font-mono">
                            <span>{item.resource_name}</span>
                            <strong>{item.quantity} {item.unit}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Shelters Card */}
                {shelterStats && (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Home className="w-5 h-5 text-emerald-400" />
                      Evacuation Shelter Capacities
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Operational Shelters</span>
                        <strong className="text-xl font-bold text-emerald-400">{shelterStats.operational_shelters} / {shelterStats.total_shelters}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Total Occupancy</span>
                        <strong className="text-xl font-bold text-white">{shelterStats.current_occupancy} / {shelterStats.total_capacity}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Available Capacity</span>
                        <strong className="text-xl font-bold text-blue-400">{shelterStats.available_capacity} beds</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Shelter Utilization</span>
                        <strong className="text-xl font-bold text-indigo-400">{shelterStats.utilization_percentage}%</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB TAB 5: RELIEF & RECOVERY */}
          {subTab === 'relief_recovery' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reliefStats && (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <HeartHandshake className="w-5 h-5 text-blue-400" />
                      Relief Request Metrics
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Requested Items</span>
                        <strong className="text-xl font-bold text-white">{reliefStats.total_quantity_requested}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Allocated Items</span>
                        <strong className="text-xl font-bold text-blue-400">{reliefStats.total_quantity_allocated}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Distributed Items</span>
                        <strong className="text-xl font-bold text-emerald-400">{reliefStats.total_quantity_distributed}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Distribution Progress</span>
                        <strong className="text-xl font-bold text-indigo-400">{reliefStats.distribution_progress_pct}%</strong>
                      </div>
                    </div>
                  </div>
                )}

                {recoveryStats && (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-emerald-400" />
                      Longer-Term Recovery Progress
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Total Recovery Tasks</span>
                        <strong className="text-xl font-bold text-white">{recoveryStats.total_tasks}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Completed Tasks</span>
                        <strong className="text-xl font-bold text-emerald-400">{recoveryStats.completed_tasks}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">In Progress</span>
                        <strong className="text-xl font-bold text-blue-400">{recoveryStats.in_progress_tasks}</strong>
                      </div>
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Overall Recovery</span>
                        <strong className="text-xl font-bold text-indigo-400">{recoveryStats.overall_recovery_pct}%</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB TAB 6: RISK & PREPAREDNESS */}
          {subTab === 'risk' && riskStats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Active Risk Zones
                  </h3>
                  <div className="text-3xl font-extrabold text-emerald-400">{riskStats.active_risk_zones} / {riskStats.total_risk_zones}</div>
                  <div className="space-y-1 text-xs text-slate-400 pt-2 border-t border-slate-800">
                    {Object.entries(riskStats.risk_zones_by_hazard).map(([h, c]) => (
                      <div key={h} className="flex justify-between">
                        <span>{h}</span>
                        <strong className="text-white">{c}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-400" />
                    Preparedness Plan Readiness
                  </h3>
                  <div className="text-3xl font-extrabold text-blue-400">{riskStats.overall_readiness_pct}%</div>
                  <p className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                    {riskStats.completed_plans} of {riskStats.total_preparedness_plans} plans fully verified and ready.
                  </p>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-amber-400" />
                    Early Warning Intelligence
                  </h3>
                  <div className="space-y-2 text-xs pt-1">
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex justify-between items-center">
                      <span className="text-slate-300 font-medium">ResQ AI Internal Alerts</span>
                      <span className="font-bold text-amber-400 text-sm">{riskStats.active_resq_internal_alerts}</span>
                    </div>
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex justify-between items-center">
                      <span className="text-slate-300 font-medium">NDMA SACHET Feed Alerts</span>
                      <span className="font-bold text-cyan-400 text-sm">{riskStats.active_external_sachet_alerts}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB TAB 7: SYSTEM HEALTH & RESILIENCE (STEP 21) */}
          {subTab === 'health' && healthStatus && (
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Zap className="w-5 h-5 text-emerald-400" />
                      Platform Resilience & Dependency Health Dashboard
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Granular health monitoring across core platform components and external integrations.
                    </p>
                  </div>

                  <div>
                    {getHealthBadge(healthStatus.status)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Database className="w-5 h-5 text-indigo-400" />
                      <div>
                        <div className="text-sm font-bold text-white">Application API Core</div>
                        <div className="text-[11px] text-slate-500">FastAPI REST Services</div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.application)}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Database className="w-5 h-5 text-blue-400" />
                      <div>
                        <div className="text-sm font-bold text-white">Database Integrity</div>
                        <div className="text-[11px] text-slate-500">SQLite / PostGIS Schema</div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.database)}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Zap className="w-5 h-5 text-purple-400" />
                      <div>
                        <div className="text-sm font-bold text-white">Gemini AI Vision</div>
                        <div className="text-[11px] text-slate-500">Multimodal Classification</div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.gemini)}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CloudSun className="w-5 h-5 text-amber-400" />
                      <div>
                        <div className="text-sm font-bold text-white">Open-Meteo Weather</div>
                        <div className="text-[11px] text-slate-500">Weather Intelligence Feed</div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.weather)}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Rss className="w-5 h-5 text-cyan-400" />
                      <div>
                        <div className="text-sm font-bold text-white">NDMA SACHET / CAP</div>
                        <div className="text-[11px] text-slate-500">Official Disaster Alerts Feed</div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.sachet)}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Radio className="w-5 h-5 text-emerald-400" />
                      <div>
                        <div className="text-sm font-bold text-white">WebSocket Gateway</div>
                        <div className="text-[11px] text-slate-500">
                          {healthStatus.active_websocket_connections ?? 0} active connections
                        </div>
                      </div>
                    </div>
                    {getHealthBadge(healthStatus.components.websocket)}
                  </div>
                </div>

                <div className="mt-6 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 text-xs text-slate-400 leading-relaxed flex items-start gap-3">
                  <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-200 block mb-1">GRACEFUL DEGRADATION ARCHITECTURE:</strong>
                    Optional services (Gemini Vision, Open-Meteo Weather, NDMA SACHET feed) are non-blocking. If any optional service becomes degraded or unavailable, the core emergency intake, PostGIS routing, responder dispatch, shelter occupancy, and recovery tracking continue to operate with 100% data integrity.
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
