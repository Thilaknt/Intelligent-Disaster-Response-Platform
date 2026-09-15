import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { EmergencyHeader } from '../components/emergency/EmergencyHeader';
import { EmergencyIntro } from '../components/emergency/EmergencyIntro';
import { ReportMethodSelector } from '../components/emergency/ReportMethodSelector';
import { SOSActivation } from '../components/emergency/SOSActivation';
import { TextReport } from '../components/emergency/TextReport';
import { VoiceReport } from '../components/emergency/VoiceReport';
import { MediaReport } from '../components/emergency/MediaReport';
import { LocationPanel } from '../components/emergency/LocationPanel';
import { IncidentPreview } from '../components/emergency/IncidentPreview';
import { IncidentProcessing } from '../components/emergency/IncidentProcessing';
import { ResponseTracking } from '../components/emergency/ResponseTracking';
import {
  EmergencyStage,
  ReportMethod,
  EmergencyIncidentReport,
  MediaAttachment,
  LocationData,
} from '../types/emergency';
import { createInitialReport } from '../lib/emergencySimulation';
import { syncPendingOfflineReports } from '../lib/offline/offlineStorage';
import { EarlyWarningBanner } from '../components/emergency/EarlyWarningBanner';

export const EmergencyPage: React.FC = () => {
  const navigate = useNavigate();
  const [stage, setStage] = useState<EmergencyStage>('REPORT_METHOD');
  const [report, setReport] = useState<EmergencyIncidentReport>(createInitialReport('SOS'));
  const [assignedIncidentId, setAssignedIncidentId] = useState<string>('INC-2026-000124');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Online / Offline Connectivity Detection & Idempotent Auto-Sync
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      setSyncStatus('Connection restored. Synchronizing pending offline emergencies...');
      const res = await syncPendingOfflineReports();
      if (res.synced > 0) {
        setSyncStatus(`✓ Synchronized ${res.synced} offline emergency reports with response grid.`);
      } else {
        setSyncStatus(null);
      }
      setTimeout(() => setSyncStatus(null), 5000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('Device is offline. Reports will be safely stored locally in IndexedDB.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Stage-Aware Back Navigation State Machine (Problem 1)
  const handleGoBack = () => {
    if (stage === 'REPORT_METHOD') {
      navigate('/');
      return;
    }

    if (stage === 'SOS' || stage === 'TEXT' || stage === 'VOICE' || stage === 'MEDIA') {
      setStage('REPORT_METHOD');
      return;
    }

    if (stage === 'LOCATION') {
      // Return to whichever intake method was active
      switch (report.method) {
        case 'SOS':
          setStage('SOS');
          break;
        case 'TEXT':
          setStage('TEXT');
          break;
        case 'VOICE':
          setStage('VOICE');
          break;
        case 'MEDIA':
          setStage('MEDIA');
          break;
        default:
          setStage('REPORT_METHOD');
      }
      return;
    }

    if (stage === 'REVIEW') {
      setStage('LOCATION');
      return;
    }

    if (stage === 'PROCESSING' || stage === 'EN_ROUTE' || stage === 'COORDINATION') {
      // In active response tracking, back goes to method selection reset
      setStage('REPORT_METHOD');
      return;
    }

    setStage('REPORT_METHOD');
  };

  // Handle report method selection (Problem 5)
  const handleSelectMethod = (method: ReportMethod) => {
    let methodDisasterType = 'Emergency Incident';
    if (method === 'SOS') methodDisasterType = 'SOS Distress';
    else if (method === 'TEXT') methodDisasterType = 'Emergency Incident';
    else if (method === 'VOICE') methodDisasterType = 'Voice Emergency';
    else if (method === 'MEDIA') methodDisasterType = 'Visual Evidence Report';

    setReport((prev) => ({
      ...prev,
      method,
      disasterType: methodDisasterType,
      description: prev.description || '',
    }));
    switch (method) {
      case 'SOS':
        setStage('SOS');
        break;
      case 'TEXT':
        setStage('TEXT');
        break;
      case 'VOICE':
        setStage('VOICE');
        break;
      case 'MEDIA':
        setStage('MEDIA');
        break;
      default:
        setStage('REPORT_METHOD');
    }
  };

  // SOS Activation complete
  const handleSOSActivate = () => {
    setReport((prev) => ({
      ...prev,
      sosHoldCompleted: true,
      description: 'SOS Emergency signal activated. Immediate high-priority dispatch requested.',
    }));
  };

  // Text report update
  const handleTextChange = (text: string) => {
    setReport((prev) => ({ ...prev, description: text }));
  };

  // Voice transcript update
  const handleVoiceTranscript = (transcript: string, duration: number) => {
    setReport((prev) => ({
      ...prev,
      voiceTranscript: transcript,
      voiceDurationSeconds: duration,
      hasVoiceRecording: Boolean(transcript),
      description: transcript || prev.description,
    }));
  };

  // Media add & remove
  const handleAddMedia = (file: MediaAttachment) => {
    setReport((prev) => ({ ...prev, mediaFiles: [...prev.mediaFiles, file] }));
  };

  const handleRemoveMedia = (id: string) => {
    setReport((prev) => ({
      ...prev,
      mediaFiles: prev.mediaFiles.filter((f) => f.id !== id),
    }));
  };

  // Location update
  const handleUpdateLocation = (loc: LocationData) => {
    setReport((prev) => ({ ...prev, location: loc }));
  };

  // Reset entire workflow
  const handleResetWorkflow = () => {
    setReport(createInitialReport('SOS'));
    setStage('REPORT_METHOD');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0A192F] font-sans antialiased selection:bg-red-100 selection:text-red-900 pb-20">
      
      {/* Top Header with Stage-Aware Back Action */}
      <EmergencyHeader
        currentStage={stage}
        onGoBack={handleGoBack}
        onReset={handleResetWorkflow}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Phase 3 Early Warning & Spatial Hazard Banner */}
        <EarlyWarningBanner />

        {/* Offline / Auto-Sync Indicator Banner */}
        {(!isOnline || syncStatus) && (
          <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-sm ${
            !isOnline
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-2.5">
              {!isOnline ? (
                <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>
                {syncStatus || 'Device is currently offline. Emergencies will be securely cached locally and sent once connection is restored.'}
              </span>
            </div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/80 border">
              {!isOnline ? 'OFFLINE MODE' : 'NETWORK SYNC'}
            </span>
          </div>
        )}
        
        <AnimatePresence mode="wait">
          
          {/* STAGE 1: INTRO & METHOD SELECTOR */}
          {stage === 'REPORT_METHOD' && (
            <motion.div
              key="REPORT_METHOD"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-10"
            >
              <EmergencyIntro />
              <ReportMethodSelector
                selectedMethod={report.method}
                onSelectMethod={handleSelectMethod}
              />
            </motion.div>
          )}

          {/* STAGE 2: SOS ACTIVATION */}
          {stage === 'SOS' && (
            <motion.div
              key="SOS"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <SOSActivation
                location={report.location}
                isActivated={report.sosHoldCompleted}
                onActivate={handleSOSActivate}
                onContinue={() => setStage('LOCATION')}
                onCancel={() => setStage('REPORT_METHOD')}
              />
            </motion.div>
          )}

          {/* STAGE 3: TEXT REPORT */}
          {stage === 'TEXT' && (
            <motion.div
              key="TEXT"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <TextReport
                textValue={report.description}
                onChangeText={handleTextChange}
                location={report.location}
                onContinue={() => setStage('LOCATION')}
                onCancel={() => setStage('REPORT_METHOD')}
              />
            </motion.div>
          )}

          {/* STAGE 4: VOICE REPORT */}
          {stage === 'VOICE' && (
            <motion.div
              key="VOICE"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <VoiceReport
                transcript={report.voiceTranscript || ''}
                onSetTranscript={handleVoiceTranscript}
                onContinue={() => setStage('LOCATION')}
                onCancel={() => setStage('REPORT_METHOD')}
              />
            </motion.div>
          )}

          {/* STAGE 5: MEDIA REPORT */}
          {stage === 'MEDIA' && (
            <motion.div
              key="MEDIA"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <MediaReport
                mediaFiles={report.mediaFiles}
                onAddMedia={handleAddMedia}
                onRemoveMedia={handleRemoveMedia}
                onContinue={() => setStage('LOCATION')}
                onCancel={() => setStage('REPORT_METHOD')}
              />
            </motion.div>
          )}

          {/* STAGE 6: LOCATION CONFIRMATION */}
          {stage === 'LOCATION' && (
            <motion.div
              key="LOCATION"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <LocationPanel
                location={report.location}
                onUpdateLocation={handleUpdateLocation}
                onContinue={() => setStage('REVIEW')}
                onCancel={() => handleGoBack()}
              />
            </motion.div>
          )}

          {/* STAGE 7: INCIDENT PREVIEW & REVIEW */}
          {stage === 'REVIEW' && (
            <motion.div
              key="REVIEW"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <IncidentPreview
                report={report}
                onEdit={() => handleGoBack()}
                onSubmit={() => setStage('PROCESSING')}
              />
            </motion.div>
          )}

          {/* STAGE 8: PROCESSING TRANSITION */}
          {stage === 'PROCESSING' && (
            <motion.div
              key="PROCESSING"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3 }}
            >
              <IncidentProcessing
                report={report}
                onCompleteProcessing={(id) => {
                  setAssignedIncidentId(id);
                  setStage('EN_ROUTE');
                }}
              />
            </motion.div>
          )}

          {/* STAGE 9: RESPONSE TRACKING */}
          {(stage === 'COORDINATION' || stage === 'RESPONDER_ASSIGNED' || stage === 'EN_ROUTE') && (
            <motion.div
              key="RESPONSE_TRACKING"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <ResponseTracking
                incidentId={assignedIncidentId}
                report={report}
                onReset={handleResetWorkflow}
              />
            </motion.div>
          )}

        </AnimatePresence>

      </main>
    </div>
  );
};
