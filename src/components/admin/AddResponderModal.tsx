import React, { useState } from 'react';
import { X, UserPlus, Shield, Phone, Mail, Lock, CheckCircle, Plus } from 'lucide-react';

interface AddResponderModalProps {
  isOpen: boolean;
  agencyId: string;
  agencyName: string;
  onClose: () => void;
  onResponderAdded: () => void;
}

export const AddResponderModal: React.FC<AddResponderModalProps> = ({
  isOpen,
  agencyId,
  agencyName,
  onClose,
  onResponderAdded,
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Fire Captain');
  const [designation, setDesignation] = useState('Senior Station Commander');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Responder@123');
  const [phone, setPhone] = useState('+91 98450 12345');
  const [operatingRadius, setOperatingRadius] = useState('15');
  const [latitude, setLatitude] = useState('12.9141');
  const [longitude, setLongitude] = useState('74.8560');
  const [selectedCapabilities, setSelectedCapabilities] = useState<string[]>(['FIRE_SUPPRESSION', 'SEARCH_RESCUE']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  if (!isOpen) return null;

  const availableCaps = [
    { key: 'FIRE_SUPPRESSION', label: 'Fire Suppression' },
    { key: 'SEARCH_RESCUE', label: 'Search & Rescue' },
    { key: 'URBAN_SEARCH_RESCUE', label: 'Urban Search & Rescue' },
    { key: 'MEDICAL_RESPONSE', label: 'Medical Response' },
    { key: 'FIRST_AID', label: 'First Aid' },
    { key: 'AMBULANCE_RESPONSE', label: 'Ambulance Response' },
    { key: 'FLOOD_RESCUE', label: 'Flood Rescue' },
    { key: 'EVACUATION', label: 'Evacuation' },
    { key: 'SECURITY', label: 'Security & Law Enforcement' },
    { key: 'TRAFFIC_CONTROL', label: 'Traffic Control' },
    { key: 'HAZMAT_RESPONSE', label: 'HazMat Containment' },
  ];

  const toggleCapability = (key: string) => {
    if (selectedCapabilities.includes(key)) {
      setSelectedCapabilities(selectedCapabilities.filter((c) => c !== key));
    } else {
      setSelectedCapabilities([...selectedCapabilities, key]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/agencies/${agencyId}/responders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agency_id: agencyId,
          name,
          role,
          designation,
          email,
          password,
          phone,
          operating_radius_km: parseFloat(operatingRadius) || 15.0,
          latitude: parseFloat(latitude) || 12.9141,
          longitude: parseFloat(longitude) || 74.8560,
          capabilities: selectedCapabilities,
          source: 'DEMO_SIMULATION',
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to add responder');
      }

      onResponderAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add responder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-700 text-white flex items-center justify-center shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Add Registered Responder</h2>
              <span className="text-[11px] text-slate-500 font-medium block truncate max-w-xs">
                Affiliated with: <span className="font-bold text-slate-700">{agencyName}</span>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-800 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Captain Rajesh Rao"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Role / Function *</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Fire Captain, Paramedic"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Official Rank / Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Senior Station Commander"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Official Email (Login ID) *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rajesh.fire@resq.ai"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Login Password *</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Responder@123"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 11223"
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Operating Radius (km)</label>
              <input
                type="number"
                value={operatingRadius}
                onChange={(e) => setOperatingRadius(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 md:col-span-2">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-700 font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">Responder Capabilities</label>
            <div className="grid grid-cols-2 gap-2">
              {availableCaps.slice(0, 8).map((cap) => {
                const isSelected = selectedCapabilities.includes(cap.key);
                return (
                  <button
                    key={cap.key}
                    type="button"
                    onClick={() => toggleCapability(cap.key)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-cyan-50 border-cyan-300 text-cyan-800 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-700' : 'text-slate-300'}`} />
                    <span className="truncate">{cap.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-extrabold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {loading ? 'Adding Responder...' : 'Save & Provision Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
