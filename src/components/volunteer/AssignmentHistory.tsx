import React from 'react';
import { CheckSquare, ShieldCheck, ShieldX, Clock } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const AssignmentHistory: React.FC = () => {
  const { assignmentHistory } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            My Volunteer Assignments History
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Archived record of completed relief support and safety restriction logs
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {assignmentHistory.length} RECORDS
        </span>
      </div>

      {/* History List */}
      <div className="space-y-3">
        {assignmentHistory.map((item, idx) => {
          const isCompleted = item.status === 'Completed';

          return (
            <div
              key={idx}
              className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900">{item.assignmentId}</span>
                  <span className="text-slate-300">•</span>
                  <h4 className="font-extrabold text-slate-900">{item.incidentTitle}</h4>
                </div>

                <div className="flex items-center gap-3 text-slate-500 font-medium">
                  <span>Role: <strong className="text-slate-800">{item.role}</strong></span>
                  <span>•</span>
                  <span>Date: {item.date}</span>
                </div>
              </div>

              <div>
                {isCompleted ? (
                  <span className="px-3 py-1 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Completed
                  </span>
                ) : (
                  <span className="px-3 py-1 text-xs font-mono font-bold text-slate-700 bg-slate-200 border border-slate-300 rounded-lg flex items-center gap-1">
                    <ShieldX className="w-3.5 h-3.5 text-slate-500" /> {item.status}
                  </span>
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
