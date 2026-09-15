import React, { useState } from 'react';
import { ShieldAlert, FileText, MapPin, Mic, Image as ImageIcon, Edit3, Send, CheckCircle2, AlertTriangle, Video, Loader2 } from 'lucide-react';
import { EmergencyIncidentReport } from '../../types/emergency';

interface IncidentPreviewProps {
  report: EmergencyIncidentReport;
  onEdit: () => void;
  onSubmit: () => void;
}

export const IncidentPreview: React.FC<IncidentPreviewProps> = ({
  report,
  onEdit,
  onSubmit,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    onSubmit();
  };
  const getActualNarrative = () => {
    if (report.method === 'TEXT' && report.description.trim()) {
      return report.description;
    }
    if (report.method === 'VOICE' && report.voiceTranscript?.trim()) {
      return report.voiceTranscript;
    }
    if (report.method === 'SOS') {
      return 'SOS Emergency signal activated. High-priority entrapment & distress telemetry attached.';
    }
    if (report.method === 'MEDIA' && report.mediaFiles.length > 0) {
      return `Visual evidence attached (${report.mediaFiles.map((m) => m.name).join(', ')}). Immediate triage requested.`;
    }
    return report.description || 'Emergency incident reported.';
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700">
            <ShieldAlert className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Review your emergency report
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Verify actual intake information before broadcasting to emergency network
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
          READY TO SUBMIT
        </span>
      </div>

      {/* Structured Summary Card */}
      <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4 shadow-md">
        
        {/* Top Summary Banner */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block">
              INCIDENT CATEGORY
            </span>
            <h4 className="text-base font-extrabold text-cyan-300">
              {report.disasterType}
            </h4>
          </div>
          <span className="px-2.5 py-1 text-xs font-mono font-bold text-red-400 bg-red-950 border border-red-800 rounded">
            PRIORITY {report.priority} CRITICAL
          </span>
        </div>

        {/* Report Method & Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 font-semibold block">Intake Method:</span>
            <span className="font-bold text-white uppercase flex items-center gap-1.5 font-mono">
              <FileText className="w-3.5 h-3.5 text-cyan-400" /> {report.method} REPORT
            </span>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold block">Location Telemetry:</span>
              <span className="text-[9px] font-mono text-amber-400 bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800">
                PROTOTYPE LOCATION
              </span>
            </div>
            <span className="font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {report.location.address}, {report.location.city} (±{report.location.accuracyMeters}m)
            </span>
          </div>
        </div>

        {/* Narrative Description (Actual User Text / Transcript) */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
          <span className="text-slate-400 font-semibold text-xs block">Report Narrative / Details:</span>
          <p className="text-xs text-slate-200 leading-relaxed font-mono italic">
            "{getActualNarrative()}"
          </p>
        </div>

        {/* Media Evidence Preview if present */}
        {report.mediaFiles.length > 0 && (
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <span className="text-slate-400 font-semibold text-xs block">Attached Evidence Files:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {report.mediaFiles.map((m) => (
                <div key={m.id} className="p-2 bg-slate-900 rounded-lg border border-slate-800 flex items-center gap-2 text-xs">
                  {m.type === 'image' ? <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" /> : <Video className="w-4 h-4 text-indigo-400 shrink-0" />}
                  <span className="truncate font-mono text-slate-200">{m.name} ({m.sizeMb} MB)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Status Line */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
          <span className="flex items-center gap-1 text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Intake Ready for Dispatch
          </span>
          <span className="text-[10px] font-mono text-slate-400">TELEMETRY LOCK OK</span>
        </div>

      </div>

      {/* Safety Disclaimer Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Submitting will simulate broadcasting this incident telemetry to nearby emergency dispatch nodes.</span>
      </div>

      {/* Action CTAs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <button
          onClick={onEdit}
          className="w-full sm:w-auto px-4 py-3 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Edit3 className="w-4 h-4" />
          <span>Edit Report</span>
        </button>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className={`w-full sm:w-auto px-6 py-3.5 text-sm font-extrabold text-white rounded-xl shadow-lg transition-all flex items-center justify-center gap-2.5 tracking-wide ${
            isSubmitting
              ? 'bg-red-400 cursor-not-allowed opacity-80'
              : 'bg-red-600 hover:bg-red-700 shadow-red-600/30 cursor-pointer hover:-translate-y-0.5'
          }`}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4.5 h-4.5 animate-spin" />
              <span>SENDING...</span>
            </>
          ) : (
            <>
              <Send className="w-4.5 h-4.5" />
              <span>SEND EMERGENCY</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
};
