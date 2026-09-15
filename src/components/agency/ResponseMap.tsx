import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  ShieldCheck,
  Building2,
  Users,
  Layers,
  X,
  AlertTriangle,
  Radio,
  RefreshCw,
  MapPin,
  Compass,
  ArrowRight,
} from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';
import { AgencyIncident } from '../../types/agency';

interface ResponseMapProps {
  onSelectIncident: (id: string) => void;
}

// Dark theme map style for Google Maps
const GOOGLE_MAPS_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#090D16' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#090D16' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#38bdf8' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#064e3b' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#1e293b' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#0f172a' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#94a3b8' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#0369a1' }],
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#1e293b' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#0c4a6e' }],
  },
];

export const ResponseMap: React.FC<ResponseMapProps> = ({ onSelectIncident }) => {
  const { incidents, connectionStatus, selectedIncidentId } = useAgency();
  const [activePopupId, setActivePopupId] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<'GOOGLE_MAPS' | 'FALLBACK'>('GOOGLE_MAPS');
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Backend Authoritative GIS State
  const [gisOverview, setGisOverview] = useState<any>(null);
  const [relationshipData, setRelationshipData] = useState<any>(null);
  const [loadingGis, setLoadingGis] = useState<boolean>(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const googleMapRef = useRef<any>(null);
  const markersMapRef = useRef<Map<string, any>>(new Map());
  const polylinesRef = useRef<any[]>([]);

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  // 1. Fetch Backend GIS Operational Overview (Admin, Services, Responders)
  const fetchGisOverview = async () => {
    try {
      const res = await fetch(`${API_BASE}/gis/overview`);
      if (res.ok) {
        const data = await res.json();
        setGisOverview(data);
      }
    } catch (err) {
      console.warn('Failed to fetch GIS overview:', err);
    }
  };

  useEffect(() => {
    fetchGisOverview();
  }, []);

  // Determine which incident is currently active
  const effectiveIncidentId = activePopupId || selectedIncidentId || (incidents.length > 0 ? incidents[0].id : null);
  const currentIncident = incidents.find((i) => i.id === effectiveIncidentId) || null;

  // 2. Fetch Authoritative Geographic Relationship for selected incident
  useEffect(() => {
    if (!effectiveIncidentId && incidents.length === 0) {
      setRelationshipData(null);
      return;
    }

    setLoadingGis(true);
    const queryParam = effectiveIncidentId ? `?incident_id=${effectiveIncidentId}` : '';
    fetch(`${API_BASE}/gis/relationship${queryParam}`)
      .then((res) => res.json())
      .then((data) => setRelationshipData(data))
      .catch((err) => console.warn('Failed to fetch GIS relationship:', err))
      .finally(() => setLoadingGis(false));
  }, [effectiveIncidentId, incidents.length]);

  // Google Maps API Loader
  useEffect(() => {
    const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim().replace(/^["']|["']$/g, '');

    if (!apiKey) {
      setMapError('VITE_GOOGLE_MAPS_API_KEY is not configured in frontend environment.');
      setMapMode('FALLBACK');
      return;
    }

    (window as any).gm_authFailure = () => {
      console.warn('Google Maps authentication failure detected. Switching to safe fallback UX.');
      setMapError('Unable to load live map data (Google Maps authentication/referrer restricted). Incident information remains available.');
      setMapMode('FALLBACK');
    };

    const loadScript = () => {
      if ((window as any).google && (window as any).google.maps) {
        initializeGoogleMap();
        return;
      }

      const existingScript = document.getElementById('google-maps-script');
      if (existingScript) {
        existingScript.addEventListener('load', initializeGoogleMap);
        return;
      }

      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        initializeGoogleMap();
      };
      script.onerror = () => {
        setMapError('Failed to load Google Maps script. Network connectivity or content-security-policy blocked.');
        setMapMode('FALLBACK');
      };
      document.head.appendChild(script);
    };

    const initializeGoogleMap = () => {
      if (!mapContainerRef.current || !(window as any).google?.maps) return;

      try {
        // Center between Tiptur and Hiriyur
        const center = { lat: 13.3500, lng: 76.5100 };
        const map = new (window as any).google.maps.Map(mapContainerRef.current, {
          center,
          zoom: 11,
          styles: GOOGLE_MAPS_DARK_STYLE,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        googleMapRef.current = map;
        setMapLoaded(true);
        setMapMode('GOOGLE_MAPS');
      } catch (err: any) {
        console.warn('Google Maps initialization failed:', err);
        setMapError('Map initialization failed. Incident information remains available.');
        setMapMode('FALLBACK');
      }
    };

    loadScript();

    return () => {
      markersMapRef.current.forEach((marker) => marker.setMap(null));
      markersMapRef.current.clear();
      polylinesRef.current.forEach((line) => line.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  // 3. Update Authoritative Map Markers & Polylines (Requirement 8 & 11)
  useEffect(() => {
    if (!googleMapRef.current || !(window as any).google?.maps || mapMode !== 'GOOGLE_MAPS') return;

    const maps = (window as any).google.maps;
    const currentMarkerIds = new Set<string>();

    // Clear previous polylines
    polylinesRef.current.forEach((line) => line.setMap(null));
    polylinesRef.current = [];

    // ─────────────────────────────────────────────────────────────
    // MARKER F: ADMIN COMMAND CENTER (Hiriyur, Karnataka)
    // ─────────────────────────────────────────────────────────────
    const adminData = gisOverview?.admin || {
      name: 'Admin Command Center',
      latitude: 13.9454,
      longitude: 76.6186,
      location_name: 'Hiriyur, Karnataka',
    };
    const adminMarkerId = 'marker-f-admin';
    currentMarkerIds.add(adminMarkerId);

    const adminPos = { lat: adminData.latitude, lng: adminData.longitude };
    if (markersMapRef.current.has(adminMarkerId)) {
      markersMapRef.current.get(adminMarkerId).setPosition(adminPos);
    } else {
      const adminMarker = new maps.Marker({
        position: adminPos,
        map: googleMapRef.current,
        title: `MARKER F: Admin Command (${adminData.location_name})`,
        label: {
          text: '🏛️ F',
          color: '#ffffff',
          fontWeight: 'bold',
          fontSize: '11px',
        },
        icon: {
          path: maps.SymbolPath.CIRCLE,
          fillColor: '#9333ea',
          fillOpacity: 1,
          strokeWeight: 2.5,
          strokeColor: '#ffffff',
          scale: 14,
        },
      });
      adminMarker.addListener('click', () => {
        setActivePopupId('admin-command');
      });
      markersMapRef.current.set(adminMarkerId, adminMarker);
    }

    // ─────────────────────────────────────────────────────────────
    // MARKERS B & C: EMERGENCY SERVICES 1 & 2 (and Services 3–5)
    // ─────────────────────────────────────────────────────────────
    const services = gisOverview?.services || [];
    services.forEach((svc: any, idx: number) => {
      const svcMarkerId = `marker-service-${svc.id}`;
      currentMarkerIds.add(svcMarkerId);
      const svcPos = { lat: svc.latitude, lng: svc.longitude };
      const markerLabel = idx === 0 ? '🏢 B' : idx === 1 ? '🚑 C' : `🏢 ${idx + 1}`;
      const markerColor = idx === 0 ? '#0284c7' : idx === 1 ? '#06b6d4' : '#64748b';

      if (markersMapRef.current.has(svcMarkerId)) {
        markersMapRef.current.get(svcMarkerId).setPosition(svcPos);
      } else {
        const svcMarker = new maps.Marker({
          position: svcPos,
          map: googleMapRef.current,
          title: `MARKER ${idx === 0 ? 'B' : idx === 1 ? 'C' : ''}: ${svc.name} (${svc.type})`,
          label: {
            text: markerLabel,
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '10px',
          },
          icon: {
            path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
            fillColor: markerColor,
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 7,
          },
        });
        markersMapRef.current.set(svcMarkerId, svcMarker);
      }
    });

    // ─────────────────────────────────────────────────────────────
    // MARKERS D & E: RESPONDERS 1-A & 2-A (Radius 5.0 km)
    // ─────────────────────────────────────────────────────────────
    const responders = gisOverview?.responders || [];
    responders.forEach((resp: any, idx: number) => {
      const respMarkerId = `marker-resp-${resp.id}`;
      currentMarkerIds.add(respMarkerId);
      const respPos = { lat: resp.latitude, lng: resp.longitude };
      const respLabel = idx === 0 ? '🚒 D' : idx === 1 ? '🧑‍⚕️ E' : `🧑 ${idx + 1}`;

      if (markersMapRef.current.has(respMarkerId)) {
        markersMapRef.current.get(respMarkerId).setPosition(respPos);
      } else {
        const respMarker = new maps.Marker({
          position: respPos,
          map: googleMapRef.current,
          title: `MARKER ${idx === 0 ? 'D' : idx === 1 ? 'E' : ''}: ${resp.name} (${resp.agency_name}) - Radius: ${resp.operating_radius_km || 5.0} km`,
          label: {
            text: respLabel,
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '10px',
          },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            fillColor: '#10b981',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 12,
          },
        });
        markersMapRef.current.set(respMarkerId, respMarker);
      }
    });

    // ─────────────────────────────────────────────────────────────
    // MARKERS: EVACUATION SHELTERS (Tiptur / Hiriyur)
    // ─────────────────────────────────────────────────────────────
    const sheltersList = gisOverview?.shelters || [];
    sheltersList.forEach((shelter: any, idx: number) => {
      const shelterMarkerId = `marker-shelter-${shelter.id}`;
      currentMarkerIds.add(shelterMarkerId);
      const shelterPos = { lat: shelter.latitude, lng: shelter.longitude };

      if (markersMapRef.current.has(shelterMarkerId)) {
        markersMapRef.current.get(shelterMarkerId).setPosition(shelterPos);
      } else {
        const shelterMarker = new maps.Marker({
          position: shelterPos,
          map: googleMapRef.current,
          title: `SHELTER: ${shelter.name} (Capacity: ${shelter.current_occupancy}/${shelter.capacity})`,
          label: {
            text: '🏕️ S',
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '10px',
          },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            fillColor: '#6366f1',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 11,
          },
        });
        markersMapRef.current.set(shelterMarkerId, shelterMarker);
      }
    });

    // ─────────────────────────────────────────────────────────────
    // MARKERS: PRE-POSITIONED ASSETS (Pumps, Boats, Foam, Generators)
    // ─────────────────────────────────────────────────────────────
    const prepositionedList = gisOverview?.prepositioned_resources || [];
    prepositionedList.forEach((res: any, idx: number) => {
      const resMarkerId = `marker-prepositioned-${res.id}`;
      currentMarkerIds.add(resMarkerId);
      const resPos = { lat: res.latitude, lng: res.longitude };

      if (markersMapRef.current.has(resMarkerId)) {
        markersMapRef.current.get(resMarkerId).setPosition(resPos);
      } else {
        const resMarker = new maps.Marker({
          position: resPos,
          map: googleMapRef.current,
          title: `PRE-POSITIONED ASSET: ${res.resource_name} (${res.quantity} ${res.unit})`,
          label: {
            text: '📦 R',
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '9px',
          },
          icon: {
            path: maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            fillColor: '#06b6d4',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 6,
          },
        });
        markersMapRef.current.set(resMarkerId, resMarker);
      }
    });

    // ─────────────────────────────────────────────────────────────
    // MARKER A: 🚨 INCIDENT / CITIZEN (Live GPS Coordinates)
    // ─────────────────────────────────────────────────────────────
    let incidentPos: any = null;
    if (currentIncident && currentIncident.latitude && currentIncident.longitude) {
      const incMarkerId = `marker-a-incident-${currentIncident.id}`;
      currentMarkerIds.add(incMarkerId);
      incidentPos = { lat: currentIncident.latitude, lng: currentIncident.longitude };

      if (markersMapRef.current.has(incMarkerId)) {
        markersMapRef.current.get(incMarkerId).setPosition(incidentPos);
      } else {
        const incMarker = new maps.Marker({
          position: incidentPos,
          map: googleMapRef.current,
          title: `MARKER A: 🚨 INCIDENT ${currentIncident.id} (${currentIncident.title})`,
          label: {
            text: '🚨 A',
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '11px',
          },
          icon: {
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
            fillColor: '#dc2626',
            fillOpacity: 1,
            strokeWeight: 2.5,
            strokeColor: '#ffffff',
            scale: 1.8,
            anchor: new maps.Point(12, 22),
          },
          animation: maps.Animation.BOUNCE,
        });

        setTimeout(() => {
          incMarker.setAnimation(null);
        }, 3500);

        incMarker.addListener('click', () => {
          setActivePopupId(currentIncident.id);
          onSelectIncident(currentIncident.id);
        });

        markersMapRef.current.set(incMarkerId, incMarker);
      }

      // ─────────────────────────────────────────────────────────
      // VISUALIZATION LINES: Geographic Distance Vectors (Requirement 11)
      // ─────────────────────────────────────────────────────────
      // 1. Line to Admin
      const lineToAdmin = new maps.Polyline({
        path: [incidentPos, adminPos],
        geodesic: true,
        strokeColor: '#a855f7',
        strokeOpacity: 0.8,
        strokeWeight: 2,
        map: googleMapRef.current,
      });
      polylinesRef.current.push(lineToAdmin);

      // 2. Lines to Services
      services.slice(0, 2).forEach((svc: any, i: number) => {
        const lineToService = new maps.Polyline({
          path: [incidentPos, { lat: svc.latitude, lng: svc.longitude }],
          geodesic: true,
          strokeColor: i === 0 ? '#38bdf8' : '#06b6d4',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          map: googleMapRef.current,
        });
        polylinesRef.current.push(lineToService);
      });

      // 3. Lines to Responders
      responders.slice(0, 2).forEach((resp: any) => {
        const lineToResp = new maps.Polyline({
          path: [incidentPos, { lat: resp.latitude, lng: resp.longitude }],
          geodesic: true,
          strokeColor: '#10b981',
          strokeOpacity: 0.9,
          strokeWeight: 2.5,
          map: googleMapRef.current,
        });
        polylinesRef.current.push(lineToResp);
      });
    }

    // Remove deleted markers
    markersMapRef.current.forEach((marker, id) => {
      if (!currentMarkerIds.has(id)) {
        marker.setMap(null);
        markersMapRef.current.delete(id);
      }
    });
  }, [gisOverview, currentIncident, mapLoaded, mapMode, onSelectIncident]);

  return (
    <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-2xl p-4 sm:p-6 overflow-hidden space-y-6">
      
      {/* Top Map Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-800">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-white font-mono">
                LIVE GIS RESPONSE MAP [ADMIN COMMAND CANVAS]
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold">
                {mapMode === 'GOOGLE_MAPS' ? 'GOOGLE MAPS JS API' : 'POSTGIS VECTOR ENGINE'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              DATABASE SOURCE OF TRUTH • AUTHORITATIVE GEODESIC TELEMETRY
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-mono px-2.5 py-1 rounded font-bold border flex items-center gap-1.5 ${
              connectionStatus === 'CONNECTED'
                ? 'text-emerald-400 bg-emerald-950 border-emerald-800'
                : 'text-amber-400 bg-amber-950 border-amber-800'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'CONNECTED' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500 animate-pulse'
              }`}
            />
            {connectionStatus === 'CONNECTED' ? 'GIS TELEMETRY STREAM ACTIVE' : 'RECONNECTING STREAM'}
          </span>
        </div>
      </div>

      {/* Main Map Container: Real Google Maps with Resilient Fallback */}
      <div className="relative w-full h-[450px] sm:h-[500px] rounded-2xl bg-[#090D16] border border-slate-800 overflow-hidden select-none">
        
        {/* Real Google Maps DIV with explicit dimensions */}
        <div
          ref={mapContainerRef}
          className={`w-full h-full ${mapMode === 'GOOGLE_MAPS' ? 'block' : 'hidden'}`}
          style={{ minHeight: '450px' }}
        />

        {/* Fallback Vector GIS Map Canvas */}
        {mapMode === 'FALLBACK' && (
          <div className="relative w-full h-full p-4 flex flex-col justify-between">
            <div className="absolute top-4 left-4 right-4 z-10 p-3 rounded-xl bg-amber-950/90 border border-amber-800/80 backdrop-blur-md flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Google Maps JS unavailable. Switched to PostGIS telemetry visualization.</span>
              </div>
              <button
                onClick={() => setMapMode('GOOGLE_MAPS')}
                className="px-2 py-1 rounded bg-amber-900 hover:bg-amber-800 text-amber-200 text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>

            {/* Fallback Display */}
            <div className="my-auto text-center space-y-2 p-6">
              <Compass className="w-8 h-8 text-cyan-400 mx-auto animate-spin" />
              <h4 className="text-sm font-bold text-white font-mono">POSTGIS SPATIAL ENGINE ACTIVE</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Authoritative coordinates rendered below in the Geographic Relationship Panel.
              </p>
            </div>
          </div>
        )}

        {/* Incident Quick Popup */}
        <AnimatePresence>
          {currentIncident && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute top-4 right-4 z-20 w-80 bg-slate-900/95 backdrop-blur-md border border-red-800 rounded-2xl p-4 shadow-2xl space-y-2 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 font-bold text-white">
                  <Flame className="w-4 h-4 text-red-400 animate-pulse" />
                  <span>MARKER A: {currentIncident.id}</span>
                </div>
                <button
                  onClick={() => setActivePopupId(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h4 className="text-xs font-bold text-white leading-tight">
                {currentIncident.title}
              </h4>
              <p className="text-slate-400 text-[11px] leading-relaxed italic">
                "{currentIncident.description}"
              </p>

              <div className="space-y-1 text-[11px] text-slate-400 font-mono pt-1">
                <div>Location: <span className="text-white font-semibold">{currentIncident.locationName}</span></div>
                <div>Coordinates: <span className="text-cyan-300 font-mono">{currentIncident.latitude?.toFixed(4)}° N, {currentIncident.longitude?.toFixed(4)}° E</span></div>
                <div>Severity: <span className="text-red-400 font-bold">{currentIncident.priorityLabel}</span></div>
              </div>

              <button
                onClick={() => onSelectIncident(currentIncident.id)}
                className="w-full mt-2 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Inspect Incident Details
              </button>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Map Legend Bar (Requirement 8) */}
      <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 bg-slate-900/80 p-3 rounded-2xl border border-slate-800 gap-2 font-mono">
        <div className="flex flex-wrap items-center gap-4 font-medium text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 border border-white" />
            <span>MARKER A: 🚨 Incident / Citizen</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-sky-600 border border-white" />
            <span>MARKER B: Emergency Service 1</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-cyan-500 border border-white" />
            <span>MARKER C: Emergency Service 2</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white" />
            <span>MARKER D: Responder 1-A</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white" />
            <span>MARKER E: Responder 2-A</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-purple-600 border border-white" />
            <span>MARKER F: Admin / Hiriyur</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 border border-white" />
            <span>RISK ZONES: 🛡️ Demo Hazard Boundaries</span>
          </span>
        </div>
        <span className="text-[10px] text-slate-500">
          VECTOR PROJECTIONS: POSTGIS SRID 4326
        </span>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          GEOGRAPHIC RELATIONSHIP PANEL (Requirement 10 & 11)
          Authoritative Geodesic Distance Calculations
          ───────────────────────────────────────────────────────────── */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-mono font-extrabold uppercase tracking-widest text-white">
                GEOGRAPHIC RELATIONSHIP & PROXIMITY PANEL
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">
                AUTHORITATIVE POSTGIS GEODESIC CALCULATIONS • NOT ROAD TRAVEL DISTANCE
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2.5 py-1 rounded border border-cyan-800 font-bold">
            GEOGRAPHIC DISTANCE
          </span>
        </div>

        {relationshipData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            
            {/* SECTION 1: INCIDENT */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-red-900/60 space-y-2">
              <div className="flex items-center gap-1.5 text-red-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span className="uppercase">INCIDENT (MARKER A)</span>
              </div>
              <div className="space-y-1 text-slate-300 text-[11px]">
                <div className="font-bold text-white text-xs">{relationshipData.incident.title || 'Selected Incident'}</div>
                <div className="text-slate-400">{relationshipData.incident.location_name}</div>
                <div className="text-cyan-300 font-mono">
                  {relationshipData.incident.latitude?.toFixed(4)}° N, {relationshipData.incident.longitude?.toFixed(4)}° E
                </div>
                {relationshipData.incident.public_incident_id && (
                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-red-950 text-red-300 text-[10px] border border-red-800">
                    {relationshipData.incident.public_incident_id}
                  </span>
                )}
              </div>
            </div>

            {/* SECTION 2: EMERGENCY SERVICES */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-sky-900/60 space-y-2">
              <div className="flex items-center gap-1.5 text-sky-400 font-bold">
                <Building2 className="w-3.5 h-3.5" />
                <span className="uppercase">EMERGENCY SERVICES</span>
              </div>
              <div className="space-y-2 text-[11px]">
                {relationshipData.services?.slice(0, 2).map((svc: any, idx: number) => (
                  <div key={svc.id} className="border-b border-slate-900 pb-1.5 last:border-0 last:pb-0">
                    <span className="font-bold text-white block">
                      {idx === 0 ? 'Marker B: ' : 'Marker C: '}{svc.name}
                    </span>
                    <span className="text-slate-400 text-[10px] block">{svc.type}</span>
                    <span className="text-sky-300 font-bold text-[11px]">
                      Geographic distance: {svc.distance_from_incident_km} km
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 3: NEARBY RESPONDERS */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-900/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <Users className="w-3.5 h-3.5" />
                  <span className="uppercase">NEARBY RESPONDERS</span>
                </div>
                <span className="text-[10px] text-emerald-300 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                  {relationshipData.nearby_count} eligible
                </span>
              </div>
              <div className="space-y-2 text-[11px]">
                {relationshipData.nearby_responders?.slice(0, 2).map((r: any, idx: number) => (
                  <div key={r.id} className="border-b border-slate-900 pb-1.5 last:border-0 last:pb-0">
                    <span className="font-bold text-white block">
                      {idx === 0 ? 'Marker D: ' : 'Marker E: '}{r.name}
                    </span>
                    <span className="text-slate-400 text-[10px] block">{r.agency_name}</span>
                    <div className="text-emerald-300 font-bold text-[11px]">
                      Distance from incident: {r.distance_from_incident_km} km
                    </div>
                    <div className="text-slate-400 text-[10px] flex items-center justify-between">
                      <span>Operating radius: {r.operating_radius_km} km</span>
                      <span className="text-emerald-400 font-bold">Status: {r.availability_status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 4 & 5: ADMIN COMMAND & RESPONDER -> ADMIN */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-purple-900/60 space-y-2">
              <div className="flex items-center gap-1.5 text-purple-400 font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="uppercase">ADMIN COMMAND (MARKER F)</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div>
                  <span className="font-bold text-white block">Admin Command Center</span>
                  <span className="text-slate-400 text-[10px]">{relationshipData.admin?.location_name}</span>
                  <div className="text-purple-300 font-bold text-[11px] mt-0.5">
                    Distance from incident: {relationshipData.admin?.distance_from_incident_km} km
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-900">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    RESPONDER → ADMIN DISTANCE:
                  </span>
                  {relationshipData.nearby_responders?.map((r: any) => (
                    <div key={r.id} className="text-[10px] text-slate-300 flex items-center justify-between py-0.5">
                      <span>{r.name}:</span>
                      <span className="text-purple-300 font-bold">{r.distance_to_admin_km} km</span>
                    </div>
                  ))}
                  <span className="text-[9px] text-slate-500 italic block mt-1">
                    *For operational overview only. Not used for responder eligibility.
                  </span>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-xs font-mono space-y-1">
            <Compass className="w-6 h-6 text-slate-500 mx-auto" />
            <p className="font-bold text-slate-300">NO ACTIVE INCIDENT SELECTED</p>
            <p className="text-[11px] text-slate-500">
              Submit a real emergency report or select an incident from the directory to compute live PostGIS geodesic vectors.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};
export default ResponseMap;
