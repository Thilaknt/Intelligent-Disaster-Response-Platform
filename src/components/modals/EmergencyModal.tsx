import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Radio, MapPin, Camera, Mic, AlertTriangle, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'report' | 'explore';
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({ isOpen, onClose, mode }) => {
  const [reportStep, setReportStep] = useState<number>(1);
  const [selectedDisaster, setSelectedDisaster] = useState<string>('Road Accident / Vehicle Collision');
  const [voiceRecording, setVoiceRecording] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setReportStep(1);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden z-10 p-6 sm:p-8"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {mode === 'report' ? (
            <div>
              {!isSubmitted ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="p-2 rounded-xl bg-red-100 text-red-600">
                      <Radio className="w-5 h-5 animate-pulse" />
                    </span>
                    <div>
                      <span className="text-[10px] font-mono font-bold text-red-600 uppercase tracking-widest block">
                        RAPID EMERGENCY INTAKE PROTOCOL
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        Report Emergency Incident
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mb-6">
                    Multi-modal distress alert simulator. Live GPS coordinates and unstructured voice/text telemetry will be converted into structured triage.
                  </p>

                  <form onSubmit={handleSubmitReport} className="space-y-4">
                    {/* Disaster Category */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Emergency Type
                      </label>
                      <select
                        value={selectedDisaster}
                        onChange={(e) => setSelectedDisaster(e.target.value)}
                        className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-500"
                      >
                        <option>Road Accident / Vehicle Collision</option>
                        <option>Building Fire / Entrapment</option>
                        <option>Urban Flood & Stranded Citizens</option>
                        <option>Medical Crisis & Trauma</option>
                        <option>Structural Collapse & Debris</option>
                      </select>
                    </div>

                    {/* Geolocation Mock */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-700 font-medium">
                        <MapPin className="w-4 h-4 text-cyan-600" />
                        <span>GPS Location Attached</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        37.7749° N, 122.4194° W
                      </span>
                    </div>

                    {/* Multimodal Input Modes */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Details / Voice Note / Photo
                      </label>
                      <div className="relative">
                        <textarea
                          rows={3}
                          placeholder="Describe the situation, people affected, immediate hazards..."
                          defaultValue="Smoke in floor 3, two people trapped near south window."
                          className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-red-500 text-slate-900"
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => setVoiceRecording(!voiceRecording)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            voiceRecording
                              ? 'bg-red-50 text-red-600 border-red-300 animate-pulse'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>{voiceRecording ? 'Recording Audio...' : 'Record Voice Note'}</span>
                        </button>
                        <button
                          type="button"
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Attach Photo</span>
                        </button>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-1/3 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
                      >
                        <Radio className="w-4 h-4 animate-pulse" />
                        <span>Broadcast Incident Alert</span>
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-900">
                    Emergency Alert Broadcasted
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                    ResQ AI triage has parsed your report into a P1 Critical Incident and alerted nearby verified Fire Unit A (ETA 5m).
                  </p>

                  <div className="p-3 bg-slate-900 text-white rounded-xl text-xs font-mono text-left space-y-1">
                    <div className="text-emerald-400 font-bold">INCIDENT ID: INC-2026-889</div>
                    <div>STATUS: DISPATCHED & EN ROUTE</div>
                    <div>ASSIGNED UNIT: Fire Rescue Unit A</div>
                  </div>

                  <button
                    onClick={handleReset}
                    className="w-full py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md transition-colors"
                  >
                    Return to Operational Dashboard
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="p-2 rounded-xl bg-cyan-100 text-cyan-700">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <span className="text-[10px] font-mono font-bold text-cyan-800 uppercase tracking-widest block">
                    OPERATIONAL NETWORK PORTAL
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    Response Network Portal
                  </h3>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Access verified emergency agency rosters, volunteer skill registration, or command dispatcher tools.
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-cyan-400 transition-colors cursor-pointer space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">Verified Emergency Service Portal</span>
                    <span className="text-[10px] font-bold text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded">Agencies</span>
                  </div>
                  <p className="text-[11px] text-slate-500">For Fire, Medical, Police, and EOC command personnel authentication.</p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-emerald-400 transition-colors cursor-pointer space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">CERT & Volunteer Registry</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">Volunteers</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Register certified skills, availability, and receive safety-filtered tasks.</p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full mt-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Close Window
              </button>
            </div>
          )}

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
