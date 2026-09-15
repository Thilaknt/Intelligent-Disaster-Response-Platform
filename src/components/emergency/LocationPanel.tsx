import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Compass, RefreshCw, CheckCircle2, Layers, ArrowRight, Crosshair, Building, Edit3 } from 'lucide-react';
import { LocationData } from '../../types/emergency';
import { SingleIncidentMap } from '../agency/SingleIncidentMap';

interface LocationPanelProps {
  location: LocationData;
  onUpdateLocation: (loc: LocationData) => void;
  onContinue: () => void;
  onCancel: () => void;
}

const LANDMARK_PRESETS = [
  { name: 'Arsikere, Karnataka', lat: 13.1500, lng: 76.2500, address: 'Arsikere Junction Sector' },
  { name: 'Tiptur Town Center', lat: 13.2555, lng: 76.4777, address: 'Tiptur Main Emergency Sector' },
  { name: 'Hiriyur Operational Base', lat: 13.9454, lng: 76.6186, address: 'Hiriyur Admin Sector' },
  { name: 'Guwahati Sector', lat: 26.1445, lng: 91.7362, address: 'Guwahati Northeast Grid' },
];

export const LocationPanel: React.FC<LocationPanelProps> = ({
  location,
  onUpdateLocation,
  onContinue,
  onCancel,
}) => {
  const [isAdjusting, setIsAdjusting] = useState<boolean>(false);
  const [addressInput, setAddressInput] = useState<string>(location.address);
  const [latInput, setLatInput] = useState<string>(location.coordinates.lat.toString());
  const [lngInput, setLngInput] = useState<string>(location.coordinates.lng.toString());
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Using reference coordinates.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        const accuracy = Math.round(pos.coords.accuracy || 15);

        setLatInput(lat.toString());
        setLngInput(lng.toString());

        onUpdateLocation({
          ...location,
          coordinates: { lat, lng },
          accuracyMeters: accuracy,
          status: '✓ Current GPS location detected',
          address: location.address || 'Live Citizen GPS Coordinates',
        });
      },
      (err) => {
        setIsLocating(false);
        console.warn('Geolocation access denied or timed out:', err.message);
        setLocationError('Location permission denied or unavailable. You can enter or select location manually below.');
        onUpdateLocation({
          ...location,
          status: 'Manual / Reference Location',
          accuracyMeters: 50,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSelectPreset = (preset: typeof LANDMARK_PRESETS[0]) => {
    setAddressInput(preset.address);
    setLatInput(preset.lat.toString());
    setLngInput(preset.lng.toString());

    onUpdateLocation({
      ...location,
      address: preset.address,
      city: preset.name.split(',')[0],
      coordinates: { lat: preset.lat, lng: preset.lng },
      status: `✓ Manually set to ${preset.name}`,
      accuracyMeters: 5,
    });
  };

  const handleSaveAdjusted = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(latInput);
    const lng = parseFloat(lngInput);

    if (isNaN(lat) || isNaN(lng)) {
      setLocationError('Please enter valid numeric latitude and longitude coordinates.');
      return;
    }

    setIsAdjusting(false);
    onUpdateLocation({
      ...location,
      address: addressInput || 'Manual Custom Coordinates',
      coordinates: { lat, lng },
      status: '✓ Manually Adjusted Location',
      accuracyMeters: 10,
    });
  };

  const handleMapCanvasClick = (lat: number, lng: number) => {
    setLatInput(lat.toString());
    setLngInput(lng.toString());
    onUpdateLocation({
      ...location,
      coordinates: { lat, lng },
      status: '✓ Pin-Selected Location',
      accuracyMeters: 10,
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-700">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Where is it happening?
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Geospatial location confirmation for emergency dispatchers
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-1 rounded">
          SECTION 07 • LOCATION
        </span>
      </div>

      {/* Scoped Single Incident Map Container */}
      <SingleIncidentMap
        incidentId="REPORT-DRAFT"
        latitude={location.coordinates.lat}
        longitude={location.coordinates.lng}
        title={location.address}
        locationName={location.address}
        heightClass="h-[250px] sm:h-[280px]"
        interactive={true}
        onCoordinatesChange={handleMapCanvasClick}
      />

      {/* Geolocation Notice / Error Banner */}
      {locationError && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <Compass className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{locationError}</p>
        </div>
      )}

      {/* Landmark Presets Bar */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
          QUICK LANDMARK PRESETS:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {LANDMARK_PRESETS.map((preset) => {
            const isSelected =
              Math.abs(location.coordinates.lat - preset.lat) < 0.001 &&
              Math.abs(location.coordinates.lng - preset.lng) < 0.001;

            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer font-mono ${
                  isSelected
                    ? 'bg-cyan-900 text-white border-cyan-700 shadow-sm font-bold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <div className="font-bold truncate text-[11px]">{preset.name}</div>
                <div className="text-[10px] opacity-80 font-mono">
                  {preset.lat.toFixed(4)}°, {preset.lng.toFixed(4)}°
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Location Confirmation Details & Manual Adjustment */}
      {!isAdjusting ? (
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-900">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {location.status}
            </span>
            <span className="text-slate-500 font-mono text-[11px]">Accuracy: ±{location.accuracyMeters} m</span>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">
              {location.address}, {location.city || 'Karnataka'}
            </p>
            <p className="text-xs font-mono text-cyan-800 font-bold">
              Persisted Coordinates: {location.coordinates.lat.toFixed(6)}° N, {location.coordinates.lng.toFixed(6)}° E
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="px-4 py-2.5 bg-cyan-700 hover:bg-cyan-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
            >
              {isLocating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Detecting GPS Location...</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Use my current location</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsAdjusting(true)}
              className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-600" />
              <span>Adjust Coordinates / Address</span>
            </button>
          </div>
        </div>
      ) : (
        /* Manual Location & Coordinate Form */
        <form onSubmit={handleSaveAdjusted} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <label className="block text-xs font-bold text-slate-800">
            Manual Address / Landmark Entry
          </label>
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Enter street address, building name, or landmark..."
            className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-cyan-500 text-slate-900 bg-white"
          />

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-mono font-bold text-slate-700">Latitude (°N)</label>
              <input
                type="text"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                placeholder="13.1500"
                className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono font-bold text-slate-700">Longitude (°E)</label>
              <input
                type="text"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                placeholder="76.2500"
                className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              Confirm Adjusted Location
            </button>
            <button
              type="button"
              onClick={() => setIsAdjusting(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <button
          onClick={onCancel}
          className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
        >
          Back to Report Method
        </button>

        <button
          onClick={onContinue}
          className="px-5 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
        >
          <span>Proceed to Review Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

