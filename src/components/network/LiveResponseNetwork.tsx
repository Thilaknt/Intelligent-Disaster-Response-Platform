import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, ShieldCheck, Truck, Navigation, Clock, MapPin, CheckCircle, AlertCircle, Layers, Filter } from 'lucide-react';
import { MOCK_PRIMARY_INCIDENT, MOCK_NEARBY_UNITS } from '../../data/mockNetwork';
import { AgencyUnit } from '../../types/network';

export const LiveResponseNetwork: React.FC = () => {
  const [selectedUnit, setSelectedUnit] = useState<AgencyUnit | null>(MOCK_NEARBY_UNITS[0]);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Fire' | 'Medical' | 'Rescue'>('All');

  const filteredUnits = MOCK_NEARBY_UNITS.filter((unit) => {
    if (activeFilter === 'All') return true;
    return unit.type.toLowerCase().includes(activeFilter.toLowerCase());
  });

  return (
    <section id="response-network" className="py-24 bg-slate-900 text-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title & Subheading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div className="space-y-3">
            <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase bg-cyan-950 px-3 py-1 rounded-full border border-cyan-800">
              OPERATIONAL GIS ENGINE
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
              Know where help is. <br className="hidden sm:inline" />
              <span className="text-cyan-400">Know what help can do.</span>
            </h2>
          </div>

          <p className="mt-4 md:mt-0 text-slate-400 max-w-md text-sm font-normal">
            Real-time geospatial resource matching pairs verified emergency units with incident capability requirements.
          </p>
        </div>

        {/* GIS Map Panel & Side Information Cockpit Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl p-4 sm:p-6 lg:p-8 overflow-hidden">
          
          {/* Left Column — Mock GIS Prototype Map Canvas (8 Cols) */}
          <div className="lg:col-span-8 relative h-[480px] sm:h-[560px] rounded-2xl bg-[#090D16] border border-slate-800 overflow-hidden flex flex-col justify-between p-4 select-none">
            
            {/* Topo Contours & Road Grid Simulation */}
            <div className="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none" />

            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
              {/* Abstract Topo Contour Lines */}
              <path
                d="M -50 150 C 150 50, 300 250, 500 120 C 700 -10, 800 300, 1000 200"
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.5"
              />
              <path
                d="M -50 280 C 200 180, 400 350, 650 220 C 850 100, 950 400, 1100 320"
                fill="none"
                stroke="#0f766e"
                strokeWidth="1.5"
              />
              <path
                d="M -50 420 C 180 320, 350 480, 600 380 C 800 280, 1000 480, 1200 390"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1"
              />
              
              {/* Road Grid Axes */}
              <line x1="0" y1="35%" x2="100%" y2="35%" stroke="#334155" strokeWidth="1" strokeDasharray="6 6" />
              <line x1="0" y1="65%" x2="100%" y2="65%" stroke="#334155" strokeWidth="1" strokeDasharray="6 6" />
              <line x1="48%" y1="0" x2="48%" y2="100%" stroke="#334155" strokeWidth="1" strokeDasharray="6 6" />
            </svg>

            {/* Map Controls Header Pill */}
            <div className="relative z-10 flex items-center justify-between bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono font-bold text-slate-200">
                  MAPLIBRE GIS SIMULATOR [SECTOR 4 MAP CANVAS]
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-1 rounded border border-emerald-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                LIVE RASTER OVERLAY
              </div>
            </div>

            {/* Map Interactive Nodes Overlay */}
            <div className="relative z-10 w-full h-full my-auto">
              
              {/* Primary Central Incident Marker */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                style={{ left: `${MOCK_PRIMARY_INCIDENT.coordinates.x}%`, top: `${MOCK_PRIMARY_INCIDENT.coordinates.y}%` }}
              >
                <span className="absolute -inset-4 rounded-full bg-red-600/30 animate-ping-slow pointer-events-none" />
                <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-red-600 shadow-xl shadow-red-600/40 ring-4 ring-red-400/30">
                  <Flame className="w-6 h-6 text-white" />
                </div>
                
                {/* Incident Label */}
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-red-950/95 border border-red-700 text-red-200 text-[11px] font-extrabold px-2.5 py-1 rounded-md shadow-lg whitespace-nowrap flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  INCIDENT: BUILDING FIRE (P1)
                </div>
              </div>

              {/* Nearby Agency Responders Markers */}
              {MOCK_NEARBY_UNITS.map((unit) => {
                const isSelected = selectedUnit?.id === unit.id;

                return (
                  <div
                    key={unit.id}
                    onClick={() => setSelectedUnit(unit)}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group transition-transform duration-200 hover:scale-110"
                    style={{ left: `${unit.coordinates.x}%`, top: `${unit.coordinates.y}%` }}
                  >
                    {/* Signal line back to central incident */}
                    <svg className="absolute -top-32 -left-32 w-64 h-64 pointer-events-none opacity-40">
                      <line
                        x1="50%"
                        y1="50%"
                        x2={`${(MOCK_PRIMARY_INCIDENT.coordinates.x - unit.coordinates.x) * 2 + 50}%`}
                        y2={`${(MOCK_PRIMARY_INCIDENT.coordinates.y - unit.coordinates.y) * 2 + 50}%`}
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                    </svg>

                    <div
                      className={`relative flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 border-2 shadow-lg ${
                        isSelected
                          ? 'border-cyan-400 ring-4 ring-cyan-500/30 scale-110'
                          : 'border-slate-700 hover:border-cyan-500'
                      }`}
                    >
                      {unit.type.includes('Fire') && <Flame className="w-4.5 h-4.5 text-red-400" />}
                      {unit.type.includes('Medical') && <Truck className="w-4.5 h-4.5 text-cyan-400" />}
                      {unit.type.includes('Search') && <Navigation className="w-4.5 h-4.5 text-indigo-400" />}
                      {unit.type.includes('Evacuation') && <ShieldCheck className="w-4.5 h-4.5 text-emerald-400" />}
                    </div>

                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 bg-slate-900/90 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-700 whitespace-nowrap">
                      {unit.code} • {unit.etaMinutes}m
                    </div>
                  </div>
                );
              })}

            </div>

            {/* Bottom Map Legend */}
            <div className="relative z-10 flex flex-wrap items-center justify-between bg-slate-950/90 backdrop-blur-md p-3 rounded-xl border border-slate-800 text-xs text-slate-400 gap-2">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical Alert (P1)
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Verified Agency Unit
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available Status
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                EPSG:4326 GEO PROJECTION
              </span>
            </div>

          </div>

          {/* Right Column — Operational Side Cockpit Panel (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
            
            {/* Active Incident Operational Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 uppercase">
                    ACTIVE INCIDENT
                  </span>
                  <h3 className="text-lg font-extrabold text-white">
                    {MOCK_PRIMARY_INCIDENT.title}
                  </h3>
                </div>
                <span className="px-2.5 py-1 text-xs font-mono font-bold text-red-400 bg-red-950 border border-red-800 rounded-md">
                  {MOCK_PRIMARY_INCIDENT.priorityLabel}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Location:</span>
                  <span className="font-semibold text-slate-200">{MOCK_PRIMARY_INCIDENT.locationName}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Reported:</span>
                  <span className="font-semibold text-slate-200">{MOCK_PRIMARY_INCIDENT.reportedAt}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Estimated Impact:</span>
                  <span className="font-semibold text-red-400">{MOCK_PRIMARY_INCIDENT.affectedCountEstimate}</span>
                </div>
              </div>

              {/* Required Capabilities Pill List */}
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  REQUIRED CAPABILITIES
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {MOCK_PRIMARY_INCIDENT.requiredCapabilities.map((cap) => (
                    <span
                      key={cap}
                      className="px-2.5 py-1 text-[11px] font-semibold text-cyan-300 bg-cyan-950/80 border border-cyan-800 rounded-md"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Nearby Verified Services List */}
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  NEARBY VERIFIED SERVICES
                </h4>

                {/* Filter buttons */}
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-[10px]">
                  {(['All', 'Fire', 'Medical', 'Rescue'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setActiveFilter(filter)}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                        activeFilter === filter
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              {/* List of Responders */}
              <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
                {filteredUnits.map((unit) => {
                  const isSelected = selectedUnit?.id === unit.id;

                  return (
                    <div
                      key={unit.id}
                      onClick={() => setSelectedUnit(unit)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-slate-850 border-cyan-500 shadow-md'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">
                            {unit.agencyName}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                            Verified
                          </span>
                        </div>
                        <span className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> ETA {unit.etaMinutes} min
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" /> {unit.distanceKm} km away
                        </span>
                        <span className="text-emerald-400 font-semibold">{unit.status}</span>
                      </div>

                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-3 pt-2.5 border-t border-slate-700/80 text-[11px] text-slate-300 space-y-1"
                        >
                          <p>
                            <span className="text-slate-400 font-medium">Equipment:</span> {unit.equipmentSummary}
                          </p>
                          <p>
                            <span className="text-slate-400 font-medium">Personnel:</span> {unit.personnelCount} Certified Responders
                          </p>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
