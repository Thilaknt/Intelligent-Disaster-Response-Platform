import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Cpu, CheckCircle2, Radio, Network, ShieldCheck, Loader2 } from 'lucide-react';
import { generateIncidentId } from '../../lib/emergencySimulation';
import { createBackendIncident, uploadIncidentMedia } from '../../lib/api/incidents';
import { queueOfflineReport } from '../../lib/offline/offlineStorage';
import { EmergencyIncidentReport } from '../../types/emergency';

interface IncidentProcessingProps {
  report?: EmergencyIncidentReport;
  onCompleteProcessing: (incidentId: string) => void;
}

export const IncidentProcessing: React.FC<IncidentProcessingProps> = ({ report, onCompleteProcessing }) => {
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [assignedId, setAssignedId] = useState<string>(generateIncidentId());
  const [isOfflineSaved, setIsOfflineSaved] = useState<boolean>(false);
  const hasSubmittedRef = useRef<boolean>(false);
  const assignedIdRef = useRef<string>(assignedId);

  const processingSteps = [
    { title: 'REPORT RECEIVED', desc: 'Secure distress intake logged into operational queue' },
    { title: 'STRUCTURING INCIDENT', desc: 'Gemini multimodal analysis assessing hazard telemetry' },
    { title: 'ASSESSING RESPONSE NEEDS', desc: 'Evaluating fire, medical, and extraction capabilities required' },
    { title: 'LOCATING AVAILABLE SERVICES', desc: 'Querying nearby verified emergency units via GIS engine' },
  ];

  useEffect(() => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;

    // Use stable client idempotency key from report
    const clientIncidentId = report?.clientIncidentId || (
      typeof crypto !== 'undefined' && crypto.randomUUID 
        ? crypto.randomUUID() 
        : `client-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
    );

    // Map actual citizen report inputs
    let incType = 'OTHER';
    if (report?.disasterType) {
      const dt = report.disasterType.toUpperCase();
      if (dt.includes('FLOOD')) incType = 'FLOOD';
      else if (dt.includes('COLLAPSE') || dt.includes('EARTHQUAKE')) incType = 'BUILDING_COLLAPSE';
      else if (dt.includes('MEDICAL')) incType = 'MEDICAL';
      else if (dt.includes('ACCIDENT')) incType = 'ROAD_ACCIDENT';
      else if (dt.includes('FIRE')) incType = 'FIRE';
      else if (report?.method === 'MEDIA') incType = 'ROAD_ACCIDENT';
    } else if (report?.method === 'MEDIA') {
      incType = 'ROAD_ACCIDENT';
    }

    const reportDesc = report?.description?.trim() 
      || report?.voiceTranscript?.trim() 
      || (report?.method === 'SOS' 
            ? 'SOS distress signal triggered by citizen.' 
            : report?.method === 'MEDIA' 
              ? 'Visual evidence attached for automated multimodal AI emergency assessment.'
              : 'Emergency incident reported via citizen portal.');

    const locName = report?.location?.address
      ? `${report.location.address}${report.location.city ? ', ' + report.location.city : ''}`
      : 'Tiptur Incident Sector';

    const lat = report?.location?.coordinates?.lat || 13.2555;
    const lng = report?.location?.coordinates?.lng || 76.4777;
    const accuracy = report?.location?.accuracyMeters || 18.0;

    const initialTitle = report?.disasterType && !report.disasterType.includes('Building Fire')
      ? `${report.disasterType} Emergency`
      : report?.method === 'MEDIA'
        ? 'Visual Evidence Emergency'
        : 'Emergency Incident';

    const payload = {
      client_incident_id: clientIncidentId,
      title: initialTitle,
      incident_type: incType,
      description: reportDesc,
      severity: report?.priority === 'P1' ? 'P1_CRITICAL' : report?.priority === 'P2' ? 'P2_HIGH' : 'P1_CRITICAL',
      source: report?.method || 'SOS',
      location_name: locName,
      latitude: lat,
      longitude: lng,
      location_accuracy: accuracy,
      voice_transcript: report?.voiceTranscript || undefined,
    };

    if (!navigator.onLine) {
      // Save offline in IndexedDB
      setIsOfflineSaved(true);
      queueOfflineReport({
        clientIncidentId,
        title: payload.title,
        incidentType: payload.incident_type,
        description: payload.description,
        severity: payload.severity,
        source: payload.source,
        locationName: payload.location_name,
        latitude: payload.latitude,
        longitude: payload.longitude,
        locationAccuracy: payload.location_accuracy,
        voiceTranscript: payload.voice_transcript,
        createdAt: new Date().toISOString(),
        syncState: 'PENDING',
      }).catch((err) => console.warn('Offline storage error:', err));
    } else {
      createBackendIncident(payload)
        .then(async (res) => {
          if (res && res.public_incident_id) {
            assignedIdRef.current = res.public_incident_id;
            setAssignedId(res.public_incident_id);

            // Upload attached media to associate with the exact incident & trigger Gemini analysis
            if (report?.mediaFiles && report.mediaFiles.length > 0) {
              for (const mediaItem of report.mediaFiles) {
                if (mediaItem.file) {
                  try {
                    await uploadIncidentMedia(res.public_incident_id, mediaItem.file, mediaItem.type);
                    console.info('Successfully uploaded media and triggered Gemini multimodal analysis for:', res.public_incident_id);
                  } catch (mediaErr) {
                    console.warn('Media upload error:', mediaErr);
                  }
                }
              }
            }
          }
        })
        .catch((err) => {
          console.warn('Backend intake failed, saving to local IndexedDB queue:', err.message);
          setIsOfflineSaved(true);
          queueOfflineReport({
            clientIncidentId,
            title: payload.title,
            incidentType: payload.incident_type,
            description: payload.description,
            severity: payload.severity,
            source: payload.source,
            locationName: payload.location_name,
            latitude: payload.latitude,
            longitude: payload.longitude,
            locationAccuracy: payload.location_accuracy,
            voiceTranscript: payload.voice_transcript,
            createdAt: new Date().toISOString(),
            syncState: 'PENDING',
          }).catch((queueErr) => console.error('IndexedDB queue error:', queueErr));
        });
    }

    const timer1 = setTimeout(() => setActiveStepIndex(1), 800);
    const timer2 = setTimeout(() => setActiveStepIndex(2), 1700);
    const timer3 = setTimeout(() => setActiveStepIndex(3), 2600);
    const timer4 = setTimeout(() => {
      onCompleteProcessing(assignedIdRef.current);
    }, 3600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [report, onCompleteProcessing]);

  return (
    <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-8 shadow-2xl space-y-8 text-center max-w-xl mx-auto">
      
      {/* Processing Animation Center */}
      <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
        <div className="absolute inset-0 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin" />
        <Cpu className="w-10 h-10 text-cyan-400" />
      </div>

      <div className="space-y-2">
        <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-400 uppercase bg-cyan-950 px-3 py-1 rounded-full border border-cyan-800">
          {isOfflineSaved ? 'OFFLINE SECURE QUEUE' : 'AUTOMATED INCIDENT TRIAGE ENGINE'}
        </span>
        <h3 className="text-2xl font-extrabold text-white tracking-tight">
          {isOfflineSaved ? 'Emergency Saved Offline' : 'Processing Emergency Incident...'}
        </h3>
        <p className="text-xs text-slate-400 font-mono">
          {isOfflineSaved 
            ? 'Saved offline — notification will occur when the report reaches ResQ AI.' 
            : `GENERATED ID: ${assignedId}`}
        </p>
      </div>

      {/* Step Progression Timeline */}
      <div className="space-y-3 text-left border-t border-b border-slate-800 py-6">
        {processingSteps.map((step, idx) => {
          const isDone = idx < activeStepIndex;
          const isCurrent = idx === activeStepIndex;

          return (
            <div key={step.title} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0">
                {isDone ? (
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-bold">
                    <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-7 h-7 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center animate-pulse">
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center text-xs font-mono font-bold">
                    {idx + 1}
                  </div>
                )}
              </div>

              <div>
                <span className={`text-xs font-mono font-bold block ${
                  isDone ? 'text-emerald-400' : isCurrent ? 'text-cyan-300' : 'text-slate-500'
                }`}>
                  {step.title}
                </span>
                <span className="text-[11px] text-slate-400 font-normal">
                  {step.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500 italic">
        Connecting with local emergency dispatch grid...
      </p>

    </div>
  );
};
