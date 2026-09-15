import React from 'react';
import { Truck, Flame, ShieldCheck, Wrench, Navigation } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const VehicleList: React.FC = () => {
  const { vehicles, toggleVehicleStatus } = useAgency();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Emergency Vehicle Fleet
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Active pumper engines, rescue rigs, and ambulances
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {vehicles.filter((v) => v.status === 'Available').length} / {vehicles.length} READY
        </span>
      </div>

      {/* Vehicles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vehicles.map((vehicle) => {
          const isAvailable = vehicle.status === 'Available';

          return (
            <div
              key={vehicle.id}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all space-y-3 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-900 text-white">
                      <Truck className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                        {vehicle.code}
                      </span>
                      <h4 className="font-extrabold text-sm text-slate-900">
                        {vehicle.name}
                      </h4>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 text-xs font-mono font-bold rounded border ${
                      isAvailable
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : vehicle.status === 'Responding'
                        ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {vehicle.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600 font-medium">
                  <div>Capacity: <span className="text-slate-900 font-semibold">{vehicle.capacity}</span></div>
                  <div>Equipment: <span className="text-slate-700 font-normal">{vehicle.equipmentSummary}</span></div>
                </div>

                {vehicle.currentAssignment && (
                  <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-900 font-bold">
                    ASSIGNMENT: {vehicle.currentAssignment}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-500">FLEET ID: {vehicle.id}</span>
                <button
                  onClick={() => toggleVehicleStatus(vehicle.id)}
                  className="px-3 py-1 text-xs font-bold rounded-lg border bg-white border-slate-300 hover:bg-slate-100 text-slate-800 transition-colors cursor-pointer"
                >
                  {isAvailable ? 'Mark Maintenance' : 'Mark Available'}
                </button>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
