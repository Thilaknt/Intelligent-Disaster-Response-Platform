import React from 'react';
import { AlertTriangle, ArrowRight, Package } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

interface CapacityAlertProps {
  onReviewResources: () => void;
}

export const CapacityAlert: React.FC<CapacityAlertProps> = ({ onReviewResources }) => {
  const { vehicles, resources } = useAgency();

  const availableEngines = vehicles.filter((v) => v.type === 'Fire Engine' && v.status === 'Available').length;
  const totalEngines = vehicles.filter((v) => v.type === 'Fire Engine').length;

  const availableRescue = vehicles.filter((v) => v.type === 'Rescue Vehicle' && v.status === 'Available').length;
  const totalRescue = vehicles.filter((v) => v.type === 'Rescue Vehicle').length;

  return (
    <div className="p-5 rounded-3xl bg-amber-50/90 border border-amber-300 text-amber-950 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded">
              RESOURCE CAPACITY WARNING
            </span>
          </div>

          <h4 className="text-sm font-extrabold text-amber-950">
            Your agency is approaching reduced response capacity.
          </h4>

          <div className="flex flex-wrap gap-4 text-xs font-semibold text-amber-900 pt-0.5">
            <span>Fire Engine Availability: <strong>{availableEngines} / {totalEngines}</strong></span>
            <span>•</span>
            <span>Rescue Vehicle Availability: <strong>{availableRescue} / {totalRescue}</strong></span>
          </div>
        </div>
      </div>

      <button
        onClick={onReviewResources}
        className="w-full sm:w-auto px-4 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
      >
        <span>Review Resources</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>

    </div>
  );
};
