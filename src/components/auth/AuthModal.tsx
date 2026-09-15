import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShieldCheck, Lock, User, Mail, Phone, AlertCircle, CheckCircle2, LogIn } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess?: (user: any) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const navigate = useNavigate();
  const [adminExists, setAdminExists] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Admin Register form state
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSuccessMsg('');

    // Check localStorage for existing session
    const storedUser = localStorage.getItem('resq_auth_user');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('resq_auth_user');
      }
    }

    // Check server auth status
    fetch(`${API_BASE}/auth/status`)
      .then((res) => res.json())
      .then((data) => {
        setAdminExists(data.admin_exists);
      })
      .catch((err) => {
        console.warn('Could not check auth status:', err);
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const redirectByRole = (user: any) => {
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      navigate('/admin');
    } else if (user.role === 'RESPONDER') {
      navigate('/responder');
    } else if (user.role === 'AGENCY_ADMIN' || user.role === 'AGENCY_OPERATOR') {
      navigate('/agency');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Authentication failed');
      }

      localStorage.setItem('resq_auth_token', data.access_token);
      localStorage.setItem('resq_auth_user', JSON.stringify(data.user));
      setCurrentUser(data.user);
      setSuccessMsg(`Authenticated successfully as ${data.user.name} (${data.user.role})`);
      if (onAuthSuccess) onAuthSuccess(data.user);
      setTimeout(() => {
        onClose();
        redirectByRole(data.user);
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterFirstAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/admin/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminName,
          email: adminEmail,
          phone: adminPhone || undefined,
          password: adminPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Admin registration failed');
      }

      localStorage.setItem('resq_auth_token', data.access_token);
      localStorage.setItem('resq_auth_user', JSON.stringify(data.user));
      setCurrentUser(data.user);
      setAdminExists(true);
      setSuccessMsg(`Primary Administrator account provisioned. Welcome, ${data.user.name}!`);
      if (onAuthSuccess) onAuthSuccess(data.user);
      setTimeout(() => {
        onClose();
        navigate('/admin');
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register administrator');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('resq_auth_token');
    localStorage.removeItem('resq_auth_user');
    setCurrentUser(null);
    setSuccessMsg('Signed out successfully.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-800 text-white flex items-center justify-center shadow-xs">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {currentUser
                  ? 'Authenticated Session'
                  : !adminExists
                  ? 'Initial Setup: Create Administrator'
                  : 'ResQ AI Authentication'}
              </h2>
              <span className="text-[11px] text-slate-500 font-mono block">
                {currentUser
                  ? currentUser.role
                  : !adminExists
                  ? 'First-Time Admin Bootstrap'
                  : 'Admin & Responder Sign-In'}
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

        {/* Content */}
        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ACTIVE LOGGED IN USER STATE */}
          {currentUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{currentUser.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 font-bold">
                    {currentUser.role}
                  </span>
                </div>
                <div className="text-xs text-slate-600 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{currentUser.email}</span>
                  </div>
                  {currentUser.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{currentUser.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    redirectByRole(currentUser);
                  }}
                  className="w-full py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Open Command Portal ({currentUser.role})
                </button>
              </div>
            </div>
          ) : !adminExists ? (
            /* INITIAL ADMIN REGISTRATION FORM */
            <form onSubmit={handleRegisterFirstAdmin} className="space-y-3.5">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-relaxed">
                <strong>No Administrator Provisioned:</strong> Register the primary system administrator account below. Once provisioned, public registration is permanently disabled.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Commander Rajesh"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Official Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@resq.ai"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-cyan-800 hover:bg-cyan-700 text-white font-extrabold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Provisioning...' : 'Provision First Administrator'}
              </button>
            </form>
          ) : (
            /* STANDARD LOGIN FORM */
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@resq.ai or responder email"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-cyan-800"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                <span className="font-bold text-slate-800 block">Demonstration Credentials (Click to fill):</span>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@resq.ai');
                      setPassword('Admin@ResQ2026');
                    }}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-cyan-600 transition-colors"
                  >
                    <div className="font-bold text-cyan-800">Admin</div>
                    <div className="text-slate-500 truncate">admin@resq.ai</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEmail('service1@resq.ai');
                      setPassword('Service@123');
                    }}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-cyan-600 transition-colors"
                  >
                    <div className="font-bold text-cyan-800">Service 1 (Fire)</div>
                    <div className="text-slate-500 truncate">service1@resq.ai</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEmail('service2@resq.ai');
                      setPassword('Service@123');
                    }}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-cyan-600 transition-colors"
                  >
                    <div className="font-bold text-cyan-800">Service 2 (Medical)</div>
                    <div className="text-slate-500 truncate">service2@resq.ai</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEmail('responder1a.fire@resq.ai');
                      setPassword('Responder@123');
                    }}
                    className="p-1.5 text-left rounded-lg bg-white border border-slate-200 hover:border-cyan-600 transition-colors"
                  >
                    <div className="font-bold text-cyan-800">Field Responder</div>
                    <div className="text-slate-500 truncate">responder1a.fire@resq.ai</div>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
