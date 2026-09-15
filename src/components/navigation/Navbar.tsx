import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Activity, Menu, X, ArrowRight, Radio, Lock } from 'lucide-react';
import { AuthModal } from '../auth/AuthModal';

interface NavbarProps {
  onOpenReportModal?: () => void;
  onOpenExploreModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenReportModal, onOpenExploreModal }) => {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const handleReportEmergency = () => {
    navigate('/emergency');
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Response Network', href: '#response-network' },
    { name: 'Intelligence', href: '#intelligence' },
    { name: 'For Agencies', href: '#roles' },
    { name: 'Trust & Safety', href: '#trust' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'py-3 glass-nav shadow-xs'
          : 'py-5 bg-transparent border-b border-slate-200/50'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Brand Logo & Name */}
          <a href="#" className="flex items-center gap-3 group focus:outline-hidden">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 text-white shadow-md shadow-slate-900/10 group-hover:bg-cyan-700 transition-colors duration-200">
              <ShieldAlert className="w-5.5 h-5.5 text-cyan-400" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white"></span>
              </span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-cyan-800 transition-colors">
                  ResQ AI
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-cyan-800 uppercase px-1.5 py-0.5 rounded bg-cyan-50 border border-cyan-200/80 font-mono">
                  LIVE
                </span>
              </div>
              <span className="text-[10px] font-bold tracking-widest text-cyan-700 uppercase -mt-0.5">
                DISASTER RESPONSE
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.name === 'For Agencies' ? '/agency' : link.href}
                onClick={link.name === 'For Agencies' ? (e) => { e.preventDefault(); navigate('/agency'); } : undefined}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors duration-200 relative py-1 hover:after:w-full after:w-0 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-cyan-600 after:transition-all after:duration-200"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right Action CTAs */}
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => navigate('/volunteer')}
              className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 rounded-lg transition-colors duration-200 cursor-pointer flex items-center gap-1.5"
            >
              <span>Volunteer Portal</span>
            </button>

            <button
              onClick={() => navigate('/agency')}
              className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 rounded-lg transition-colors duration-200 cursor-pointer flex items-center gap-1.5"
            >
              <span>Agency Portal</span>
            </button>

            <button
              onClick={() => setIsAuthOpen(true)}
              className="px-3 py-2 text-sm font-semibold text-cyan-700 hover:text-cyan-900 bg-cyan-50/90 hover:bg-cyan-100 border border-cyan-200/80 rounded-lg transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Lock className="w-3.5 h-3.5 text-cyan-600" />
              <span>Operational Login</span>
            </button>

            <button
              onClick={handleReportEmergency}
              className="relative inline-flex items-center justify-center px-4.5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 gap-2 cursor-pointer group overflow-hidden"
            >
              <Radio className="w-4 h-4 text-white animate-pulse" />
              <span>Report Emergency</span>
              <ArrowRight className="w-4 h-4 text-red-100 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={handleReportEmergency}
              className="px-3 py-1.5 text-xs font-bold text-white bg-red-600 rounded-md shadow-xs"
            >
              SOS
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg focus:outline-hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-nav border-b border-slate-200 px-4 pt-4 pb-6 mt-2 space-y-4 animate-in slide-in-from-top duration-200">
          <div className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.name === 'For Agencies' ? '/agency' : link.href}
                onClick={link.name === 'For Agencies' ? (e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/agency'); } : () => setMobileMenuOpen(false)}
                className="text-base font-semibold text-slate-700 hover:text-cyan-700 py-1.5 border-b border-slate-100"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setIsAuthOpen(true);
              }}
              className="w-full py-2.5 text-sm font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 rounded-lg text-center flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 text-cyan-600" />
              Operational Login (Admin / Agency / Field)
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleReportEmergency();
              }}
              className="w-full py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg flex items-center justify-center gap-2 shadow-sm"
            >
              <Radio className="w-4 h-4 animate-pulse" />
              Report Emergency Now
            </button>
          </div>
        </div>
      )}

      {/* Unified Operational Authentication Modal */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </header>
  );
};
