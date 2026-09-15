import React, { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Video, UploadCloud, X, RefreshCw, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { MediaAttachment } from '../../types/emergency';

interface MediaReportProps {
  mediaFiles: MediaAttachment[];
  onAddMedia: (file: MediaAttachment) => void;
  onRemoveMedia: (id: string) => void;
  onContinue: () => void;
  onCancel: () => void;
}

export const MediaReport: React.FC<MediaReportProps> = ({
  mediaFiles,
  onAddMedia,
  onRemoveMedia,
  onContinue,
  onCancel,
}) => {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Clean up Object URLs on unmount or removal
  useEffect(() => {
    return () => {
      mediaFiles.forEach((m) => {
        if (m.previewUrl && m.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(m.previewUrl);
        }
      });
    };
  }, []);

  const validateAndProcessFile = (file: File) => {
    setErrorMessage(null);

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      setErrorMessage("This file type isn't supported. Please select an image or video.");
      return;
    }

    const maxImageMb = 10;
    const maxVideoMb = 50;
    const fileSizeMb = parseFloat((file.size / (1024 * 1024)).toFixed(2));

    if (isImage && fileSizeMb > maxImageMb) {
      setErrorMessage(`This image file is too large (${fileSizeMb} MB). Maximum limit is ${maxImageMb} MB.`);
      return;
    }

    if (isVideo && fileSizeMb > maxVideoMb) {
      setErrorMessage(`This video file is too large (${fileSizeMb} MB). Maximum limit is ${maxVideoMb} MB.`);
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    const newMedia: MediaAttachment = {
      id: `media-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      file,
      name: file.name,
      sizeMb: fileSizeMb,
      type: isImage ? 'image' : 'video',
      previewUrl: objectUrl,
      status: 'Ready for analysis',
    };

    onAddMedia(newMedia);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  };

  const handleRemoveItem = (id: string, previewUrl: string) => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    onRemoveMedia(id);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Share Visual Evidence
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Upload an image or video for automated computer vision hazard analysis
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
          METHOD 04 • MEDIA
        </span>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Error Alert Display */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      {mediaFiles.length === 0 ? (
        <div
          onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleFileDrop}
          className={`p-8 rounded-2xl border-2 border-dashed text-center space-y-4 transition-all ${
            dragActive
              ? 'border-emerald-500 bg-emerald-50/50 scale-[0.99]'
              : 'border-slate-300 bg-slate-50/50 hover:border-emerald-400'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <UploadCloud className="w-7 h-7" />
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-slate-900">
              Drag & Drop Image or Video
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Supports JPG, PNG, WEBP (Max 10MB) & MP4, WEBM (Max 50MB)
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 text-emerald-400" />
              <span>Choose Image / Video File</span>
            </button>
          </div>
        </div>
      ) : (
        /* Attached Media Preview Tray */
        <div className="space-y-4">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            ATTACHED EVIDENCE ({mediaFiles.length})
          </span>

          {mediaFiles.map((file) => (
            <div
              key={file.id}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
            >
              {/* Media Player / Image Display */}
              {file.type === 'image' ? (
                <div className="relative rounded-xl overflow-hidden bg-slate-900 max-h-56 flex items-center justify-center">
                  <img
                    src={file.previewUrl}
                    alt={file.name}
                    className="max-h-56 w-auto object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden bg-slate-900 max-h-64">
                  <video
                    controls
                    src={file.previewUrl}
                    className="w-full max-h-64 rounded-xl"
                  />
                </div>
              )}

              {/* Metadata Details */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <div>
                  <span className="font-bold text-slate-900 block truncate max-w-xs">
                    {file.name}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 font-mono">
                    <span>{file.sizeMb} MB</span>
                    <span>•</span>
                    <span className="uppercase font-bold text-slate-700">{file.type}</span>
                    <span>•</span>
                    <span className="text-emerald-600 font-semibold flex items-center gap-1 font-sans">
                      <CheckCircle2 className="w-3 h-3" /> {file.status}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(file.id, file.previewUrl)}
                    className="px-3 py-1.5 text-xs font-semibold bg-red-50 border border-red-200 text-red-700 rounded-lg hover:bg-red-100 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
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
          disabled={mediaFiles.length === 0}
          className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            mediaFiles.length > 0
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
