import React from 'react';
import { ArrowLeft, ShieldAlert, Radio } from 'lucide-react';
import { EmergencyStage } from '../../types/emergency';

interface EmergencyHeaderProps {
  currentStage: EmergencyStage;
  onGoBack: () => void;
  onReset: () => void;
}

export const EmergencyHeader: React.FC<EmergencyHeaderProps> = ({
  currentStage,
  onGoBack,
  onReset,
}) => {
  const getStageBadge = (stage: EmergencyStage) => {
    switch (stage) {
      case 'REPORT_METHOD':
        return { label: 'SELECT METHOD', color: 'bg-red-50 text-red-700 border-red-200' };
      case 'SOS':
      case 'TEXT':
      case 'VOICE':
      case 'MEDIA':
        return { label: `INTAKE: ${stage}`, color: 'bg-red-50 text-red-700 border-red-200' };
      case 'LOCATION':
        return { label: 'LOCATION VERIFICATION', color: 'bg-cyan-50 text-cyan-800 border-cyan-200' };
      case 'REVIEW':
        return { label: 'INCIDENT REVIEW', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      case 'PROCESSING':
        return { label: 'SYSTEM PROCESSING', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'COORDINATION':
      case 'RESPONDER_ASSIGNED':
      case 'EN_ROUTE':
        return { label: 'LIVE RESPONSE ACTIVE', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      default:
        return { label: 'EMERGENCY CENTER', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const badge = getStageBadge(currentStage);

  const getBackButtonLabel = () => {
    if (currentStage === 'REPORT_METHOD') return 'Back to Home';
    if (currentStage === 'SOS' || currentStage === 'TEXT' || currentStage === 'VOICE' || currentStage === 'MEDIA') {
      return 'Back to Methods';
    }
    if (currentStage === 'LOCATION') return 'Back to Input';
    if (currentStage === 'REVIEW') return 'Back to Location';
    return 'Back';
  };

  return (
    <header className="sticky top-0 z-40 glass-nav border-b border-slate-200 py-3.5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Left: Stage-Aware Back Button */}
        <button
          onClick={onGoBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200/90 rounded-lg px-3 py-1.5 transition-colors shadow-2xs cursor-pointer"
          aria-label={getBackButtonLabel()}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{getBackButtonLabel()}</span>
          <span className="sm:hidden">Back</span>
        </button>

        {/* Center: Brand Logo */}
        <div onClick={onReset} className="flex items-center gap-2.5 cursor-pointer group">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-xs group-hover:bg-cyan-700 transition-colors">
            <ShieldAlert className="w-4.5 h-4.5 text-cyan-400" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-slate-900">
                ResQ AI
              </span>
              <span className="text-[9px] font-bold text-cyan-800 uppercase px-1 rounded bg-cyan-50 border border-cyan-200/60 font-mono">
                CITIZEN INTAKE
              </span>
            </div>
            <span className="text-[9px] font-bold tracking-wider text-cyan-700 uppercase -mt-0.5">
              DISASTER RESPONSE
            </span>
          </div>
        </div>

        {/* Right: Stage Badge & Center Label */}
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md border ${badge.color} hidden sm:inline-block`}>
            {badge.label}
          </span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold shadow-2xs">
            <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
            <span>Emergency Center</span>
          </div>
        </div>

      </div>
    </header>
  );
};
