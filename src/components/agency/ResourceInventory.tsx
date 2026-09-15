import React from 'react';
import { Package, AlertTriangle, Plus, Minus, CheckCircle2 } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const ResourceInventory: React.FC = () => {
  const { resources, adjustResourceCount } = useAgency();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Equipment & Resource Inventory
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Operational reserve thresholds & telemetry stock levels
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {resources.filter((r) => r.isLowStock).length} LOW STOCK WARNINGS
        </span>
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resources.map((res) => {
          const pct = Math.round((res.availableCount / res.totalCount) * 100);

          return (
            <div
              key={res.id}
              className={`p-5 rounded-2xl border transition-all space-y-3 shadow-2xs ${
                res.isLowStock
                  ? 'bg-amber-50/60 border-amber-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl border ${
                    res.isLowStock ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-white text-cyan-700 border-slate-200'
                  }`}>
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {res.category}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      {res.name}
                    </h4>
                  </div>
                </div>

                {res.isLowStock && (
                  <span className="px-2 py-0.5 text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 rounded flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> LOW STOCK
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-800">
                  <span>AVAILABILITY:</span>
                  <span>{res.availableCount} / {res.totalCount} {res.unitLabel} ({pct}%)</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      res.isLowStock ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Controls */}
              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-500 font-mono">
                  MIN THRESHOLD: {res.minThreshold} {res.unitLabel}
                </span>

                <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg p-1">
                  <button
                    onClick={() => adjustResourceCount(res.id, -1)}
                    className="p-1 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                    title="Decrease count"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono font-bold text-slate-900 px-2 text-xs">
                    {res.availableCount}
                  </span>
                  <button
                    onClick={() => adjustResourceCount(res.id, 1)}
                    className="p-1 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                    title="Increase count"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
