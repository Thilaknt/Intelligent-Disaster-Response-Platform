import React, { useState, useEffect } from 'react';
import { Search, Plus, Award, ShieldCheck, HeartHandshake, User, Phone, Calendar, AlertCircle } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

interface ContributorItem {
  id: string;
  contributor_code: string;
  name: string;
  phone?: string;
  email?: string;
  verification_status: 'UNVERIFIED' | 'VERIFIED' | 'SUSPENDED';
  total_contributions: number;
  total_incidents_helped: number;
  created_at: string;
  contributions?: any[];
}

export const CommunityContributorsTab: React.FC = () => {
  const { incidents } = useAgency();
  const [contributors, setContributors] = useState<ContributorItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showContribModal, setShowContribModal] = useState(false);
  const [selectedContributor, setSelectedContributor] = useState<ContributorItem | null>(null);

  // New contributor form
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  // New contribution form
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [contribType, setContribType] = useState('RESCUE_ASSISTANCE');
  const [contribDesc, setContribDesc] = useState('');
  const [peopleAssisted, setPeopleAssisted] = useState(1);
  const [modalError, setModalError] = useState('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const fetchContributors = (query = '') => {
    setLoading(true);
    const url = query ? `${API_BASE}/contributors?query=${encodeURIComponent(query)}` : `${API_BASE}/contributors`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setContributors(data);
      })
      .catch((err) => console.warn('Error fetching contributors:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchContributors();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchContributors(searchQuery);
  };

  const handleCreateContributor = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    try {
      const res = await fetch(`${API_BASE}/contributors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          phone: newPhone || undefined,
          email: newEmail || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to create contributor');

      setShowAddModal(false);
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      fetchContributors();
    } catch (err: any) {
      setModalError(err.message);
    }
  };

  const handleRecordContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    if (!selectedContributor) return;

    try {
      const res = await fetch(`${API_BASE}/contributors/contributions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contributor_id: selectedContributor.id,
          incident_id: selectedIncidentId || (incidents[0]?.id ?? 'INC-1024'),
          contribution_type: contribType,
          description: contribDesc,
          people_assisted: Number(peopleAssisted),
          points_awarded: 20,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to record contribution');

      setShowContribModal(false);
      setContribDesc('');
      fetchContributors();
    } catch (err: any) {
      setModalError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Search */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              COMMUNITY RESCUE CONTRIBUTORS
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1.5">
              Community Heroes & Contributors
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              Track local citizen responders who assist in emergencies without requiring account login. 
              Cumulative contributions, rescues, and verified badges accumulate across incidents.
            </p>
          </div>

          <button
            onClick={() => {
              setModalError('');
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Register Hero Profile
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Hero Code (RC-000001), name, or phone number..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {/* Contributors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contributors.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-slate-200 p-8">
            <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No community contributors found</p>
            <p className="text-xs text-slate-400 mt-1">
              Use "Register Hero Profile" or search by name to record citizen assistance.
            </p>
          </div>
        )}

        {contributors.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-black text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-lg border border-cyan-200">
                  {c.contributor_code}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  {c.verification_status}
                </span>
              </div>

              <h3 className="text-sm font-extrabold text-slate-900">{c.name}</h3>
              {c.phone && (
                <p className="text-xs text-slate-500 font-mono flex items-center gap-1.5 mt-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {c.phone}
                </p>
              )}

              {/* Stats Bar */}
              <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100">
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <span className="text-[10px] text-slate-500 block">Assisted In</span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {c.total_incidents_helped} {c.total_incidents_helped === 1 ? 'Incident' : 'Incidents'}
                  </span>
                </div>
                <div className="bg-amber-50 rounded-xl p-2.5">
                  <span className="text-[10px] text-amber-700 block">Total Contributions</span>
                  <span className="text-sm font-extrabold text-amber-900 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    {c.total_contributions}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedContributor(c);
                setModalError('');
                setShowContribModal(true);
              }}
              className="mt-4 w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Assistance
            </button>
          </div>
        ))}
      </div>

      {/* CREATE CONTRIBUTOR MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Register Community Contributor</h3>
            <p className="text-xs text-slate-500">
              Create a persistent record for a civilian hero who provided assistance. No login password required.
            </p>

            {modalError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-xl border border-red-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateContributor} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Ramesh Gowda"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98450 12345"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-full py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD CONTRIBUTION MODAL */}
      {showContribModal && selectedContributor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Record Heroic Contribution</h3>
            <p className="text-xs text-slate-500">
              Link rescue assistance by <strong>{selectedContributor.name}</strong> ({selectedContributor.contributor_code}) to an active incident.
            </p>

            {modalError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-xl border border-red-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleRecordContribution} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Incident</label>
                <select
                  value={selectedIncidentId}
                  onChange={(e) => setSelectedIncidentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                >
                  {incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.id}: {inc.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contribution Type</label>
                <select
                  value={contribType}
                  onChange={(e) => setContribType(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                >
                  <option value="RESCUE_ASSISTANCE">Rescue Assistance</option>
                  <option value="EVACUATION_ASSISTANCE">Evacuation Assistance</option>
                  <option value="FIRST_AID">First Aid & Medical Aid</option>
                  <option value="SEARCH_ASSISTANCE">Search Assistance</option>
                  <option value="RELIEF_DISTRIBUTION">Relief Supplies Distribution</option>
                  <option value="INFORMATION_SUPPORT">Critical Information Support</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">People Assisted / Rescued</label>
                <input
                  type="number"
                  min={0}
                  value={peopleAssisted}
                  onChange={(e) => setPeopleAssisted(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Action Description</label>
                <textarea
                  required
                  rows={3}
                  value={contribDesc}
                  onChange={(e) => setContribDesc(e.target.value)}
                  placeholder="e.g. Assisted first responders in pulling 2 civilians clear of smoke-filled hallway."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowContribModal(false)}
                  className="w-full py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Record Contribution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
