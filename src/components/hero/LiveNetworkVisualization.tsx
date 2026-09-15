import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Activity, ShieldCheck, Truck, Users, Radio, Navigation, AlertTriangle } from 'lucide-react';
import { MOCK_HERO_NODES, HERO_NETWORK_STATS } from '../../data/mockNetwork';
import { NetworkNode } from '../../types/network';

export const LiveNetworkVisualization: React.FC = () => {
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(MOCK_HERO_NODES[0]);

  // Color & Icon mapping for network nodes
  const getNodeConfig = (node: NetworkNode) => {
    switch (node.type) {
      case 'incident':
        return {
          bg: 'bg-red-500',
          ring: 'ring-red-300',
          text: 'text-red-600',
          badge: 'bg-red-50 text-red-700 border-red-200',
          icon: <Flame className="w-5 h-5 text-white" />,
        };
      case 'agency':
        return {
          bg: 'bg-cyan-600',
          ring: 'ring-cyan-300',
          text: 'text-cyan-600',
          badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
          icon: <ShieldCheck className="w-4 h-4 text-white" />,
        };
      case 'unit':
        return {
          bg: 'bg-indigo-600',
          ring: 'ring-indigo-300',
          text: 'text-indigo-600',
          badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: <Truck className="w-4 h-4 text-white" />,
        };
      case 'volunteer':
        return {
          bg: 'bg-emerald-600',
          ring: 'ring-emerald-300',
          text: 'text-emerald-600',
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <Users className="w-4 h-4 text-white" />,
        };
      default:
        return {
          bg: 'bg-slate-700',
          ring: 'ring-slate-300',
          text: 'text-slate-700',
          badge: 'bg-slate-50 text-slate-700 border-slate-200',
          icon: <Radio className="w-4 h-4 text-white" />,
        };
    }
  };

  return (
    <div className="relative w-full h-[460px] sm:h-[500px] lg:h-[540px] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col justify-between p-4 sm:p-6 select-none">
      
      {/* Background Topology Grid Lines & Radar Sweep Effect */}
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      <div className="absolute inset-0 bg-radial-hero opacity-30 pointer-events-none" />

      {/* Radar sweep line */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-cyan-500/10 pointer-events-none">
        <div className="w-full h-full rounded-full border border-cyan-500/5 animate-radar origin-center bg-gradient-to-tr from-transparent via-cyan-500/5 to-transparent" />
      </div>

      {/* Top Bar Status Indicator */}
      <div className="relative z-10 flex items-center justify-between bg-slate-950/70 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">
            LIVE OPERATIONAL NETWORK
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
          <Navigation className="w-3.5 h-3.5 text-cyan-400" />
          <span>GEO-INTELLIGENCE PROTOCOL ACTIVE</span>
        </div>
      </div>

      {/* SVG Network Canvas (Connection Lines & Signal Waves) */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <defs>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#ef4444" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Render Connection Paths between Nodes */}
        {MOCK_HERO_NODES.flatMap((node) =>
          node.connections.map((targetId) => {
            const targetNode = MOCK_HERO_NODES.find((n) => n.id === targetId);
            if (!targetNode) return null;

            return (
              <g key={`${node.id}-${targetNode.id}`}>
                {/* Base Connection Line */}
                <line
                  x1={`${node.x}%`}
                  y1={`${node.y}%`}
                  x2={`${targetNode.x}%`}
                  y2={`${targetNode.y}%`}
                  stroke="rgba(56, 189, 248, 0.25)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                
                {/* Flow Animation along active incident line */}
                {node.type === 'incident' && (
                  <line
                    x1={`${node.x}%`}
                    y1={`${node.y}%`}
                    x2={`${targetNode.x}%`}
                    y2={`${targetNode.y}%`}
                    stroke="url(#lineGrad)"
                    strokeWidth="2"
                    strokeDasharray="6 12"
                    className="animate-dash-flow"
                  />
                )}
              </g>
            );
          })
        )}
      </svg>

      {/* Interactive Network Nodes Overlay */}
      <div className="relative z-10 w-full h-full my-auto">
        {MOCK_HERO_NODES.map((node) => {
          const config = getNodeConfig(node);
          const isSelected = selectedNode?.id === node.id;

          return (
            <div
              key={node.id}
              onClick={() => setSelectedNode(node)}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group transition-all duration-300"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              {/* Outer Pulse ring for Incident */}
              {node.type === 'incident' && (
                <span className="absolute -inset-3 rounded-full bg-red-500/20 animate-ping-slow pointer-events-none" />
              )}

              {/* Node Icon Circle */}
              <div
                className={`relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${config.bg} shadow-lg transition-transform duration-200 group-hover:scale-110 ${
                  isSelected ? 'ring-4 ring-white/30 scale-110' : ''
                }`}
              >
                {config.icon}
              </div>

              {/* Label Pill */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 whitespace-nowrap">
                <span
                  className={`text-[10px] font-bold tracking-tight px-2 py-0.5 rounded-md border shadow-xs transition-colors ${
                    node.type === 'incident'
                      ? 'bg-red-950/90 text-red-300 border-red-800'
                      : 'bg-slate-900/90 text-slate-200 border-slate-700'
                  }`}
                >
                  {node.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Operational Panel (Bottom Left Overlay) */}
      <div className="relative z-20 mt-auto grid grid-cols-3 gap-2 sm:gap-3 bg-slate-950/90 backdrop-blur-md p-3 sm:p-3.5 rounded-xl border border-slate-800/90">
        {HERO_NETWORK_STATS.map((stat, idx) => (
          <div key={idx} className="flex flex-col border-r last:border-r-0 border-slate-800 px-1 sm:px-2">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider truncate">
              {stat.label}
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                {stat.value}
              </span>
              <span className="text-[10px] font-medium text-emerald-400">Live</span>
            </div>
            <span className="text-[9px] text-slate-500 truncate hidden sm:inline">
              {stat.subtext}
            </span>
          </div>
        ))}
      </div>

      {/* Selected Node Details Drawer Pill */}
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          key={selectedNode.id}
          className="absolute top-16 left-4 right-4 z-20 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-lg p-2.5 flex items-center justify-between text-xs text-slate-200 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-4 h-4 ${selectedNode.type === 'incident' ? 'text-red-400' : 'text-cyan-400'}`} />
            <span className="font-semibold">{selectedNode.label}:</span>
            <span className="text-slate-300">{selectedNode.details}</span>
          </div>
          <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded font-mono">
            STATUS: ACTIVE
          </span>
        </motion.div>
      )}

    </div>
  );
};
