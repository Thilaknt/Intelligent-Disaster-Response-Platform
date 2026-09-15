import React, { useState, useEffect } from 'react';
import { Home, Box, Plus, Users, Phone, MapPin, CheckCircle, AlertTriangle, ShieldCheck, RefreshCw, Activity } from 'lucide-react';
import { EvacuationShelter, PrePositionedResource, getShelters, updateShelter, getPrePositionedResources } from '../../lib/api/shelters';

export const SheltersPrepositioningTab: React.FC = () => {
  const [shelters, setShelters] = useState<EvacuationShelter[]>([]);
  const [resources, setResources] = useState<PrePositionedResource[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sData, rData] = await Promise.all([
        getShelters(),
        getPrePositionedResources()
      ]);
      setShelters(sData);
      setResources(rData);
    } catch (err: any) {
      setError(err.message || 'Failed to load shelters and pre-positioned resources');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOccupancyChange = async (shelter: EvacuationShelter, newOccupancy: number) => {
    if (newOccupancy < 0) return;
    setUpdatingId(shelter.id);
    try {
      const updated = await updateShelter(shelter.id, { current_occupancy: newOccupancy });
      setShelters(prev => prev.map(s => s.id === shelter.id ? updated : s));
    } catch (err: any) {
      alert(err.message || 'Failed to update occupancy');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading && shelters.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
        <p className="text-sm">Loading Evacuation Shelters & Pre-Positioned Inventory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-100">
      {/* Top Banner Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block font-medium">TOTAL SHELTERS</span>
            <span className="text-xl font-bold text-white">{shelters.length}</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block font-medium">SHELTER CAPACITY</span>
            <span className="text-xl font-bold text-white">
              {shelters.reduce((acc, s) => acc + s.current_occupancy, 0)} / {shelters.reduce((acc, s) => acc + s.capacity, 0)}
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Box className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block font-medium">PRE-POSITIONED ASSETS</span>
            <span className="text-xl font-bold text-white">{resources.length} Units</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block font-medium">OPERATIONAL STATUS</span>
            <span className="text-xl font-bold text-emerald-400">READY</span>
          </div>
        </div>
      </div>

      {/* Shelters Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            <Home className="w-5 h-5 text-indigo-400" />
            EVACUATION SHELTERS & OCCUPANCY MONITORING
          </h3>
          <button
            onClick={loadData}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {shelters.map(shelter => {
            const occupancyPct = Math.round((shelter.current_occupancy / shelter.capacity) * 100);
            let barColor = 'bg-emerald-500';
            if (occupancyPct >= 85) barColor = 'bg-red-500';
            else if (occupancyPct >= 50) barColor = 'bg-amber-500';

            let facilitiesList: string[] = [];
            try {
              if (shelter.facilities) facilitiesList = JSON.parse(shelter.facilities);
            } catch (e) {
              facilitiesList = shelter.facilities ? shelter.facilities.split(',') : [];
            }

            return (
              <div
                key={shelter.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {shelter.shelter_type.replace('_', ' ')}
                      </span>
                      <h4 className="font-bold text-sm text-white mt-1.5 leading-snug">
                        {shelter.name}
                      </h4>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                      shelter.status === 'OPERATIONAL'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {shelter.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 flex items-center gap-1 mb-4">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    {shelter.address || `Lat: ${shelter.latitude}, Lng: ${shelter.longitude}`}
                  </p>

                  {/* Occupancy Gauge Bar */}
                  <div className="mb-4 bg-slate-800/80 p-3 rounded-lg border border-slate-700/50">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Live Occupancy
                      </span>
                      <span className="font-bold text-white">
                        {shelter.current_occupancy} / {shelter.capacity} ({occupancyPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full ${barColor} transition-all duration-300`}
                        style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                      />
                    </div>

                    {/* Quick Occupancy Adjustment Buttons */}
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-[11px] text-slate-400">Quick Update:</span>
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => handleOccupancyChange(shelter, shelter.current_occupancy - 10)}
                          disabled={updatingId === shelter.id || shelter.current_occupancy <= 0}
                          className="px-2 py-0.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs rounded transition disabled:opacity-40"
                        >
                          -10
                        </button>
                        <button
                          onClick={() => handleOccupancyChange(shelter, shelter.current_occupancy + 10)}
                          disabled={updatingId === shelter.id || shelter.current_occupancy >= shelter.capacity}
                          className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded transition disabled:opacity-40"
                        >
                          +10
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Facilities Chips */}
                  {facilitiesList.length > 0 && (
                    <div className="mb-4">
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">Available Facilities:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {facilitiesList.map((fac, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-slate-800 text-slate-300 text-[10px] rounded border border-slate-700"
                          >
                            ✓ {fac}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {shelter.contact_phone && (
                  <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-indigo-400" />
                      {shelter.contact_phone}
                    </span>
                    <span className="text-[10px] text-slate-500">Contact Desk</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pre-Positioned Disaster Resources Inventory Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
        <h3 className="font-bold text-base text-white flex items-center gap-2 mb-4">
          <Box className="w-5 h-5 text-cyan-400" />
          PRE-POSITIONED DISASTER RESPONSE ASSET INVENTORY
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/80 text-slate-400 uppercase font-semibold border-b border-slate-700">
              <tr>
                <th className="p-3">Resource Asset</th>
                <th className="p-3">Category</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Status</th>
                <th className="p-3">Shelter / Location</th>
                <th className="p-3">Operational Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {resources.map(res => (
                <tr key={res.id} className="hover:bg-slate-800/30 transition">
                  <td className="p-3 font-semibold text-white">
                    {res.resource_name}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 text-[10px] font-mono">
                      {res.resource_category}
                    </span>
                  </td>
                  <td className="p-3 font-bold text-slate-200">
                    {res.quantity} {res.unit}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                      {res.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-300">
                    {res.shelter_name || `Coordinates (${res.latitude}, ${res.longitude})`}
                  </td>
                  <td className="p-3 text-slate-400 text-[11px]">
                    {res.notes || 'Pre-positioned for rapid emergency deployment.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
