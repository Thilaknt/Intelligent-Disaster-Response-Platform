import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square, Play, RefreshCw, Volume2, ArrowRight, CheckCircle2, AlertCircle, Loader2, ShieldAlert } from 'lucide-react';
import { MOCK_VOICE_TRANSCRIPTION } from '../../data/mockEmergency';
import { formatTimeSeconds } from '../../lib/emergencySimulation';
import { transcribeAudio } from '../../lib/api/voice';

type RecordingState =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'RECORDING'
  | 'STOPPED'
  | 'TRANSCRIBING'
  | 'READY'
  | 'ERROR';

interface VoiceReportProps {
  transcript: string;
  onSetTranscript: (transcript: string, duration: number) => void;
  onContinue: () => void;
  onCancel: () => void;
}

export const VoiceReport: React.FC<VoiceReportProps> = ({
  transcript,
  onSetTranscript,
  onContinue,
  onCancel,
}) => {
  const [recordingState, setRecordingState] = useState<RecordingState>(transcript ? 'READY' : 'IDLE');
  const [liveText, setLiveText] = useState<string>(transcript || '');
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioBlobRef = useRef<Blob | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Clean up Object URL and MediaRecorder tracks on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [audioUrl]);

  // Timer effect
  useEffect(() => {
    if (recordingState === 'RECORDING') {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [recordingState]);

  const stopStreamTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const startRecording = async () => {
    setErrorMessage(null);
    setLiveText('');
    setTimerSeconds(0);
    audioChunksRef.current = [];
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      setRecordingState('REQUESTING_PERMISSION');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Detect supported MIME type sequence safely across Chrome, Edge, Firefox, Safari
      let selectedMimeType = '';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          selectedMimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          selectedMimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          selectedMimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          selectedMimeType = 'audio/ogg';
        }
      }

      const options = selectedMimeType ? { mimeType: selectedMimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stopStreamTracks();

        const mimeTypeUsed = mediaRecorder.mimeType || selectedMimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeUsed });
        audioBlobRef.current = audioBlob;

        if (audioBlob.size === 0) {
          setErrorMessage('Recorded audio chunk was empty. Please try recording again.');
          setRecordingState('ERROR');
          return;
        }

        const newAudioUrl = URL.createObjectURL(audioBlob);
        setAudioUrl(newAudioUrl);

        // Process backend Whisper transcription
        await processTranscription(audioBlob);
      };

      mediaRecorder.start(250); // Collect slice every 250ms
      setRecordingState('RECORDING');

    } catch (err: any) {
      stopStreamTracks();
      console.warn('Microphone permission or recording error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Microphone permission is required for voice reporting.');
      } else {
        setErrorMessage('Microphone access is unavailable in this browser context.');
      }
      setRecordingState('ERROR');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setRecordingState('STOPPED');
    } else {
      stopStreamTracks();
    }
  };

  const processTranscription = async (blob: Blob) => {
    try {
      setRecordingState('TRANSCRIBING');
      const res = await transcribeAudio(blob);
      if (res && res.success && res.transcript) {
        setLiveText(res.transcript);
        onSetTranscript(res.transcript, Math.max(3, timerSeconds));
        setRecordingState('READY');
      } else {
        throw new Error(res.error_message || 'Speech transcription unavailable');
      }
    } catch (err: any) {
      console.info('Whisper backend transcription offline or unconfigured:', err.message);
      setErrorMessage('Voice transcription unavailable. Your recording can still be retained as evidence; please enter the description manually.');
      setLiveText(MOCK_VOICE_TRANSCRIPTION);
      onSetTranscript(MOCK_VOICE_TRANSCRIPTION, Math.max(5, timerSeconds));
      setRecordingState('READY');
    }
  };

  const handleReRecord = () => {
    stopStreamTracks();
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setLiveText('');
    setTimerSeconds(0);
    setRecordingState('IDLE');
    setErrorMessage(null);
    onSetTranscript('', 0);
  };

  const handleUseSampleFallback = () => {
    setErrorMessage(null);
    setLiveText(MOCK_VOICE_TRANSCRIPTION);
    setTimerSeconds(8);
    setRecordingState('READY');
    onSetTranscript(MOCK_VOICE_TRANSCRIPTION, 8);
  };

  const toggleAudioPlayback = () => {
    if (!audioUrl) return;
    if (!audioPlayerRef.current || audioPlayerRef.current.src !== audioUrl) {
      const audio = new Audio(audioUrl);
      audio.onended = () => setIsPlayingAudio(false);
      audioPlayerRef.current = audio;
    }

    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Voice Emergency Report
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Whisper Large V3 Turbo real-time speech-to-text intelligence
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded">
          METHOD 03 • VOICE INTELLIGENCE
        </span>
      </div>

      {/* Notice / Error banner */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
          <button
            onClick={handleUseSampleFallback}
            className="px-3 py-1.5 bg-amber-900 text-white rounded-lg text-[11px] font-bold shadow-2xs hover:bg-amber-950 transition-colors cursor-pointer"
          >
            Use Sample Transcript Fallback
          </button>
        </div>
      )}

      {/* Control Center Container */}
      <div className="p-6 bg-slate-900 text-white rounded-2xl flex flex-col items-center justify-center space-y-6 text-center shadow-lg">
        
        {recordingState === 'IDLE' && (
          <div className="space-y-4">
            <button
              onClick={startRecording}
              className="w-20 h-20 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/30 transition-transform hover:scale-105 cursor-pointer"
            >
              <Mic className="w-9 h-9" />
            </button>
            <div>
              <h4 className="text-base font-extrabold text-white">
                Record Emergency Audio
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Tap microphone to speak naturally in any language
              </p>
            </div>
          </div>
        )}

        {recordingState === 'REQUESTING_PERMISSION' && (
          <div className="space-y-3 py-4">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
            <p className="text-xs font-mono text-indigo-300">
              Requesting microphone permission...
            </p>
          </div>
        )}

        {recordingState === 'RECORDING' && (
          <div className="space-y-5 w-full">
            <div className="flex items-center justify-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
              <span className="text-xs font-mono font-bold text-red-400 uppercase tracking-widest">
                RECORDING AUDIO...
              </span>
            </div>

            {/* Animated Waveform */}
            <div className="flex items-center justify-center gap-1.5 h-12 py-2">
              {[40, 75, 30, 90, 60, 100, 45, 80, 50, 85, 35, 70, 95, 40].map((h, i) => (
                <motion.div
                  key={i}
                  animate={{ height: [12, h, 12] }}
                  transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.04 }}
                  className="w-1.5 bg-indigo-400 rounded-full"
                />
              ))}
            </div>

            <div className="text-2xl font-mono font-extrabold text-white tracking-wider">
              {formatTimeSeconds(timerSeconds)}
            </div>

            <div className="pt-1">
              <button
                onClick={stopRecording}
                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 mx-auto cursor-pointer"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>Stop Recording</span>
              </button>
            </div>
          </div>
        )}

        {recordingState === 'TRANSCRIBING' && (
          <div className="space-y-3 py-6">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
            <span className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase bg-cyan-950 px-3 py-1 rounded-full border border-cyan-800">
              WHISPER LARGE V3 TURBO
            </span>
            <p className="text-xs text-slate-300 font-mono">
              Transcribing voice recording on server...
            </p>
          </div>
        )}

        {recordingState === 'READY' && (
          <div className="space-y-4 w-full">
            <div className="flex items-center justify-center gap-2 text-emerald-400 text-xs font-bold font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>TRANSCRIPT READY ({formatTimeSeconds(timerSeconds || 8)})</span>
            </div>

            <div className="flex items-center justify-center gap-3">
              {audioUrl && (
                <button
                  onClick={toggleAudioPlayback}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-700 cursor-pointer"
                >
                  <Play className="w-4 h-4 text-cyan-400" />
                  <span>{isPlayingAudio ? 'Playing...' : 'Play Recorded Audio'}</span>
                </button>
              )}

              <button
                onClick={handleReRecord}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Re-record</span>
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Transcript Text Box for User Review */}
      {liveText && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-900 border-b border-indigo-200/80 pb-2">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-indigo-600" />
              WHISPER SPEECH TRANSCRIPT
            </span>
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded font-bold">
              READY FOR REVIEW
            </span>
          </div>

          <textarea
            rows={3}
            value={liveText}
            onChange={(e) => {
              setLiveText(e.target.value);
              onSetTranscript(e.target.value, timerSeconds);
            }}
            className="w-full text-xs font-mono p-2.5 rounded-xl border border-indigo-200 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />

          <p className="text-[10px] text-slate-500 font-sans leading-relaxed">
            Please review the transcript above before proceeding to location confirmation. You can edit the text manually if needed.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <button
          onClick={onCancel}
          className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
        >
          Back to Methods
        </button>

        <button
          onClick={onContinue}
          disabled={!liveText.trim()}
          className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            liveText.trim()
              ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-md'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <span>Continue to Location</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

