import React, { useState } from 'react';
import { X, CheckCircle, Users, HeartPulse, AlertTriangle, FileText } from 'lucide-react';

interface IncidentOutcomeModalProps {
  isOpen: boolean;
  incidentId: string;
  incidentTitle: string;
  onClose: () => void;
  onOutcomeRecorded?: () => void;
}

export const IncidentOutcomeModal: React.FC<IncidentOutcomeModalProps> = ({
  isOpen,
  incidentId,
  incidentTitle,
  onClose,
  onOutcomeRecorded,
}) => {
  const [rescued, setRescued] = useState<number>(0);
  const [evacuated, setEvacuated] = useState<number>(0);
  const [injured, setInjured] = useState<number>(0);
  const [transported, setTransported] = useState<number>(0);
  const [fatalities, setFatalities] = useState<number>(0);
  const [summary, setSummary] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/incidents/${incidentId}/outcome`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          people_rescued: Number(rescued),
          people_evacuated: Number(evacuated),
          people_injured: Number(injured),
          people_transported: Number(transported),
          fatalities: Number(fatalities),
          resolution_summary: summary,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to record outcome');
      }

      if (onOutcomeRecorded) onOutcomeRecorded();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error recording incident outcome');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Record Incident Resolution</h2>
              <span className="text-[11px] text-slate-500 font-mono block truncate max-w-xs">
                {incidentId}: {incidentTitle}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-emerald-600" /> Rescued
              </label>
              <input
                type="number"
                min={0}
                value={rescued}
                onChange={(e) => setRescued(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-cyan-600" /> Evacuated
              </label>
              <input
                type="number"
                min={0}
                value={evacuated}
                onChange={(e) => setEvacuated(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5 text-amber-600" /> Injured
              </label>
              <input
                type="number"
                min={0}
                value={injured}
                onChange={(e) => setInjured(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5 text-blue-600" /> Transported
              </label>
              <input
                type="number"
                min={0}
                value={transported}
                onChange={(e) => setTransported(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Fatalities
              </label>
              <input
                type="number"
                min={0}
                value={fatalities}
                onChange={(e) => setFatalities(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-500" /> Resolution Summary
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Structure stabilized and fire extinguished. All civilians relocated to Sector 4 Community Center."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Saving...' : 'Resolve & Close Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
