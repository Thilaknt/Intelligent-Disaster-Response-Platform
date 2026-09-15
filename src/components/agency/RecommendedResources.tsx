import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Truck,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  Activity,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
  Radio,
} from 'lucide-react';
import {
  RecommendationItem,
  getMatchingRecommendations,
} from '../../lib/api/matching';

interface RecommendedResourcesProps {
  incidentId: string;
  incidentTitle: string;
  onAssignCandidate?: (candidate: RecommendationItem) => void;
}

export const RecommendedResources: React.FC<RecommendedResourcesProps> = ({
  incidentId,
  incidentTitle,
  onAssignCandidate,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [status, setStatus] = useState<string>('RECOMMENDATIONS_AVAILABLE');
  const [reason, setReason] = useState<string | null>(null);
  const [expandedRank, setExpandedRank] = useState<number | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<RecommendationItem | null>(null);
  const [confirmingCandidate, setConfirmingCandidate] = useState<RecommendationItem | null>(null);
  const [assignmentSubmitted, setAssignmentSubmitted] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setAssignmentSubmitted(false);

    getMatchingRecommendations({ incident_id: incidentId })
      .then((res) => {
        if (!isMounted) return;
        setStatus(res.status);
        setReason(res.reason || null);
        setRecommendations(res.recommendations || []);
        if (res.recommendations && res.recommendations.length > 0) {
          setExpandedRank(1); // Default expand #1
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Error fetching recommendations:', err);
        setStatus('NO_ELIGIBLE_RESOURCE');
        setReason('Failed to retrieve candidate resources.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [incidentId]);

  const handleConfirmAssignment = () => {
    if (confirmingCandidate) {
      if (onAssignCandidate) {
        onAssignCandidate(confirmingCandidate);
      }
      setAssignmentSubmitted(true);
      setConfirmingCandidate(null);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-4 shadow-xl border border-slate-800">
      
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-800">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-mono font-extrabold uppercase tracking-widest text-white">
              RECOMMENDED RESPONSE RESOURCES
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">
              STEP 8 DETERMINISTIC MATCHING ENGINE [NORMALIZED 100 PTS]
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
            HUMAN-CONTROLLED DISPATCH
          </span>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-6 text-center space-y-2">
          <div className="inline-block w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono text-slate-400">
            Evaluating candidates via PostGIS spatial & Google Routes engine...
          </p>
        </div>
      )}

      {/* No Eligible Resource Banner */}
      {!loading && status === 'NO_ELIGIBLE_RESOURCE' && (
        <div className="p-4 rounded-xl bg-amber-950/70 border border-amber-800/80 space-y-1.5">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold font-mono">
            <AlertTriangle className="w-4 h-4" />
            <span>NO ELIGIBLE RESOURCES CURRENTLY AVAILABLE</span>
          </div>
          <p className="text-[11px] text-amber-200/90 leading-relaxed font-mono">
            {reason || 'No candidates match mandatory operational capabilities and proximity constraints.'}
          </p>
        </div>
      )}

      {/* Recommendations List */}
      {!loading && recommendations.length > 0 && (
        <div className="space-y-3">
          {recommendations.map((rec) => {
            const isTopRank = rec.rank === 1;
            const isExpanded = expandedRank === rec.rank;

            return (
              <div
                key={rec.candidate_id}
                className={`rounded-xl border transition-all ${
                  isTopRank
                    ? 'bg-slate-950/80 border-cyan-800/80 ring-1 ring-cyan-500/20'
                    : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header Row */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-mono font-extrabold flex items-center justify-center border ${
                          isTopRank
                            ? 'bg-cyan-900 text-cyan-200 border-cyan-700'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        #{rec.rank}
                      </span>
                      <div>
                        <h5 className="text-xs font-extrabold text-white tracking-tight">
                          {rec.candidate_name}
                        </h5>
                        {rec.agency_name && rec.candidate_type !== 'AGENCY' && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {rec.agency_name}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Match Score Badge */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                        {rec.candidate_type}
                      </span>
                      <span
                        className={`text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-md border ${
                          rec.match_score >= 90
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : rec.match_score >= 75
                            ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                            : 'bg-amber-950 text-amber-300 border-amber-800'
                        }`}
                      >
                        {rec.match_score}/100
                      </span>
                    </div>
                  </div>

                  {/* Fact Badges Row */}
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                    {/* Capabilities */}
                    {rec.matched_capabilities.map((cap) => (
                      <span
                        key={cap}
                        className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-900 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                        {cap.replace(/_/g, ' ')} ✓
                      </span>
                    ))}

                    {/* Equipment */}
                    {rec.matched_equipment.map((eq) => (
                      <span
                        key={eq}
                        className="px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-900 flex items-center gap-1"
                      >
                        <Truck className="w-3 h-3 text-indigo-400" />
                        {eq} ✓
                      </span>
                    ))}

                    {/* Availability */}
                    <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-900 flex items-center gap-1">
                      Available ✓
                    </span>

                    {/* Distance */}
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      {rec.distance_text}
                    </span>

                    {/* ETA */}
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-cyan-400" />
                      {rec.duration_text}
                    </span>

                    {/* Workload */}
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 flex items-center gap-1">
                      <Activity className="w-3 h-3 text-slate-500" />
                      {rec.workload.split('(')[0]}
                    </span>
                  </div>

                  {/* Factual Recommendation Reason */}
                  <p className="text-[11px] text-slate-300 leading-relaxed font-mono italic border-l-2 border-cyan-600 pl-2.5 py-0.5">
                    "{rec.recommendation_reason}"
                  </p>

                  {/* Action Buttons: [VIEW] & [RECOMMEND ASSIGNMENT] */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-900">
                    <button
                      onClick={() => setExpandedRank(isExpanded ? null : rec.rank)}
                      className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Score Breakdown</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedCandidate(rec)}
                        className="px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition-colors cursor-pointer"
                      >
                        VIEW
                      </button>
                      <button
                        onClick={() => setConfirmingCandidate(rec)}
                        className="px-3 py-1 text-[10px] font-mono font-bold bg-cyan-700 hover:bg-cyan-600 text-white rounded shadow-sm transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <span>RECOMMEND ASSIGNMENT</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Collapsible Score Breakdown Matrix */}
                {isExpanded && (
                  <div className="p-3 bg-slate-900/90 border-t border-slate-800 space-y-2 text-[10px] font-mono">
                    <div className="font-bold text-slate-400 uppercase tracking-wider">
                      SCORE BREAKDOWN [NORMALIZED TO 100 PTS]:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Capability:</span>
                        <span className="text-cyan-300 font-bold">{rec.score_breakdown.capability} / 30</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Equipment:</span>
                        <span className="text-indigo-300 font-bold">{rec.score_breakdown.equipment} / 20</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Availability:</span>
                        <span className="text-emerald-300 font-bold">{rec.score_breakdown.availability} / 15</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Routes ETA:</span>
                        <span className="text-cyan-300 font-bold">{rec.score_breakdown.eta} / 15</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Workload:</span>
                        <span className="text-slate-200 font-bold">{rec.score_breakdown.workload} / 10</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Proximity:</span>
                        <span className="text-slate-200 font-bold">{rec.score_breakdown.distance} / 10</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Telemetry View Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 font-mono text-xs font-bold border border-cyan-800">
                  RANK #{selectedCandidate.rank}
                </span>
                <h4 className="text-sm font-bold text-white font-mono">
                  {selectedCandidate.candidate_name}
                </h4>
              </div>
              <button
                onClick={() => setSelectedCandidate(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Candidate Type:</span>
                <span className="text-white font-bold">{selectedCandidate.candidate_type}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Agency Affiliation:</span>
                <span className="text-cyan-300 font-bold">{selectedCandidate.agency_name || 'Autonomous'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Distance & ETA:</span>
                <span className="text-emerald-400 font-bold">
                  {selectedCandidate.distance_text} • {selectedCandidate.duration_text}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Workload State:</span>
                <span className="text-slate-200 font-bold">{selectedCandidate.workload}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Total Match Score:</span>
                <span className="text-cyan-400 font-extrabold text-sm">
                  {selectedCandidate.match_score}/100
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  setConfirmingCandidate(selectedCandidate);
                  setSelectedCandidate(null);
                }}
                className="w-full py-2.5 bg-cyan-700 hover:bg-cyan-600 text-white font-bold font-mono text-xs rounded-xl shadow-md transition-colors"
              >
                DISPATCH RECOMMENDATION
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Human Assignment Confirmation Modal */}
      {confirmingCandidate && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
            <div className="flex items-center gap-2 text-cyan-400 font-bold font-mono text-sm">
              <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
              <span>Confirm Human Dispatch</span>
            </div>

            <p className="text-xs text-slate-300 font-mono leading-relaxed">
              Confirm dispatch recommendation for <strong className="text-white">{confirmingCandidate.candidate_name}</strong> to incident <strong className="text-cyan-400">{incidentId}</strong>?
            </p>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1">
              <div className="text-slate-400">ETA: <span className="text-cyan-300 font-bold">{confirmingCandidate.duration_text}</span></div>
              <div className="text-slate-400">Distance: <span className="text-slate-200">{confirmingCandidate.distance_text}</span></div>
              <div className="text-slate-400">Match: <span className="text-emerald-400 font-bold">{confirmingCandidate.match_score}/100</span></div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConfirmingCandidate(null)}
                className="w-1/2 py-2.5 text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAssignment}
                className="w-1/2 py-2.5 text-xs font-mono font-bold bg-cyan-700 hover:bg-cyan-600 text-white rounded-xl shadow-md transition-colors"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Success Alert */}
      {assignmentSubmitted && (
        <div className="p-3 rounded-xl bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs font-mono flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Response recommendation recorded for command dispatch.
          </span>
          <button
            onClick={() => setAssignmentSubmitted(false)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
};
