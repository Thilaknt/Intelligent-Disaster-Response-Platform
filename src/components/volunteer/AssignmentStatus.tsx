import React from 'react';
import { ShieldCheck, Navigation, MapPin, CheckCircle2, Clock, Truck, ArrowRight, HeartHandshake } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const AssignmentStatus: React.FC = () => {
  const { activeAssignment, advanceAssignmentStatus } = useVolunteer();

  if (!activeAssignment) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <HeartHandshake className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900">No Active Assignment</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          You are currently ready to receive new assistance requests matching your verified skills.
        </p>
      </div>
    );
  }

  const { status } = activeAssignment;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 uppercase">
            ASSIGNMENT ID: {activeAssignment.assignmentId}
          </span>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
            {activeAssignment.incidentTitle}
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Assigned Role: <strong>{activeAssignment.role}</strong>
          </p>
        </div>

        <span className="px-3.5 py-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-xl">
          {status.replace('_', ' ')}
        </span>
      </div>

      {/* Visual Route Simulation SVG Canvas (Section 8) */}
      <div className="relative w-full h-[220px] rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden select-none p-4 flex flex-col justify-between text-white">
        
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30">
          <line x1="15%" y1="70%" x2="80%" y2="35%" stroke="#10b981" strokeWidth="3" strokeDasharray="8 8" className="animate-dash-flow" />
        </svg>

        {/* Volunteer Origin Marker */}
        <div className="absolute left-[15%] top-[70%] -translate-x-1/2 -translate-y-1/2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-600 border-2 border-white flex items-center justify-center shadow-lg">
            <HeartHandshake className="w-4 h-4 text-white" />
          </div>
          <span className="text-[10px] font-mono text-emerald-300 bg-slate-900/90 px-2 py-0.5 rounded border border-slate-700 hidden sm:inline">
            Ananya (Volunteer)
          </span>
        </div>

        {/* Target Incident Destination Marker */}
        <div className="absolute left-[80%] top-[35%] -translate-x-1/2 -translate-y-1/2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-600 border-2 border-white flex items-center justify-center shadow-lg animate-bounce">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="text-[10px] font-mono text-amber-300 bg-slate-900/90 px-2 py-0.5 rounded border border-slate-700 hidden sm:inline">
            {activeAssignment.locationName}
          </span>
        </div>

        {/* Route Telemetry Bar */}
        <div className="relative z-10 flex items-center justify-between text-xs bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-800">
          <div className="flex items-center gap-3">
            <Navigation className="w-4 h-4 text-emerald-400" />
            <span>Route to {activeAssignment.locationName}</span>
          </div>
          <div className="flex items-center gap-3 font-mono">
            <span>DIST: <strong>{activeAssignment.distanceRemainingKm} km</strong></span>
            <span>ETA: <strong>{activeAssignment.etaMinutes} min</strong></span>
          </div>
        </div>

        <div className="relative z-10 text-[11px] font-mono text-slate-400">
          ROUTE ENGINE: MOCK GIS SECTOR OVERLAY
        </div>

      </div>

      {/* State Machine Action Controls (Section 7) */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>ASSIGNMENT PROGRESS:</span>
          <span className="font-mono text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded">
            STAGE: {status.replace('_', ' ')}
          </span>
        </div>

        {status === 'ASSIGNED' && (
          <button
            onClick={advanceAssignmentStatus}
            className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>START TRAVEL (MARK EN ROUTE)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {status === 'EN_ROUTE' && (
          <button
            onClick={advanceAssignmentStatus}
            className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>MARK ARRIVED ON SCENE</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}

        {status === 'ARRIVED' && (
          <button
            onClick={advanceAssignmentStatus}
            className="w-full py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>START ASSISTANCE</span>
          </button>
        )}

        {status === 'ASSISTING' && (
          <button
            onClick={advanceAssignmentStatus}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>COMPLETE ASSISTANCE</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}

      </div>

    </div>
  );
};
