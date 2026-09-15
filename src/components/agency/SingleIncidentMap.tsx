import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Compass, Shield, ShieldCheck } from 'lucide-react';

interface SingleIncidentMapProps {
  incidentId: string;
  latitude: number;
  longitude: number;
  title?: string;
  locationName?: string;
  priorityLabel?: string;
  assignedResponder?: {
    id?: string;
    name?: string;
    latitude?: number;
    longitude?: number;
    distance_km?: number;
    agency_name?: string;
  } | null;
  heightClass?: string;
  interactive?: boolean;
  onCoordinatesChange?: (lat: number, lng: number) => void;
}

// Dark theme map style for Google Maps
const GOOGLE_MAPS_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#090D16' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#090D16' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#38bdf8' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#064e3b' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0f172a' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#0369a1' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0c4a6e' }] },
];

export const SingleIncidentMap: React.FC<SingleIncidentMapProps> = ({
  incidentId,
  latitude,
  longitude,
  title,
  locationName,
  priorityLabel,
  assignedResponder,
  heightClass = 'h-52',
  interactive = false,
  onCoordinatesChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const incidentMarkerRef = useRef<any>(null);
  const responderMarkerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const safeLat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : 13.2555;
  const safeLng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : 76.4777;

  // Initialize or update Google Map instance strictly scoped to this incidentId & container
  useEffect(() => {
    const maps = (window as any).google?.maps;
    if (!maps || !mapContainerRef.current) return;

    const center = { lat: safeLat, lng: safeLng };

    if (!mapInstanceRef.current) {
      try {
        const map = new maps.Map(mapContainerRef.current, {
          center,
          zoom: 13,
          styles: GOOGLE_MAPS_DARK_STYLE,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: interactive ? 'greedy' : 'cooperative',
        });
        mapInstanceRef.current = map;
        setMapLoaded(true);

        if (interactive && onCoordinatesChange) {
          map.addListener('click', (e: any) => {
            if (e.latLng) {
              const clickedLat = parseFloat(e.latLng.lat().toFixed(6));
              const clickedLng = parseFloat(e.latLng.lng().toFixed(6));
              onCoordinatesChange(clickedLat, clickedLng);
            }
          });
        }
      } catch (e) {
        console.warn('SingleIncidentMap Google Maps init fallback:', e);
      }
    } else {
      mapInstanceRef.current.setCenter(center);
    }
  }, [incidentId, safeLat, safeLng, interactive]);

  // Update Markers & Scoped Polyline whenever incidentId, coordinates, or responder changes
  useEffect(() => {
    const maps = (window as any).google?.maps;
    if (!maps || !mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const incidentPos = { lat: safeLat, lng: safeLng };

    // 1. Update/Create Incident Marker
    if (incidentMarkerRef.current) {
      incidentMarkerRef.current.setPosition(incidentPos);
      incidentMarkerRef.current.setTitle(title ? `${title} (${incidentId})` : `Incident ${incidentId}`);
    } else {
      incidentMarkerRef.current = new maps.Marker({
        position: incidentPos,
        map,
        title: title ? `${title} (${incidentId})` : `Incident ${incidentId}`,
        label: {
          text: '🚨',
          color: '#ffffff',
          fontSize: '12px',
        },
        icon: {
          path: maps.SymbolPath.CIRCLE,
          fillColor: '#dc2626',
          fillOpacity: 1,
          strokeWeight: 2.5,
          strokeColor: '#ffffff',
          scale: 14,
        },
      });
    }

    // 2. Update/Create Assigned Responder Marker & Route Polyline (SCOPED STRICTLY TO THIS INCIDENT)
    if (assignedResponder && assignedResponder.latitude && assignedResponder.longitude) {
      const respPos = { lat: assignedResponder.latitude, lng: assignedResponder.longitude };

      if (responderMarkerRef.current) {
        responderMarkerRef.current.setPosition(respPos);
      } else {
        responderMarkerRef.current = new maps.Marker({
          position: respPos,
          map,
          title: `Responder ${assignedResponder.name || ''} assigned to ${incidentId}`,
          label: {
            text: '🚑',
            color: '#ffffff',
            fontSize: '11px',
          },
          icon: {
            path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
            fillColor: '#0284c7',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 7,
          },
        });
      }

      if (routePolylineRef.current) {
        routePolylineRef.current.setPath([incidentPos, respPos]);
      } else {
        routePolylineRef.current = new maps.Polyline({
          path: [incidentPos, respPos],
          geodesic: true,
          strokeColor: '#38bdf8',
          strokeOpacity: 0.9,
          strokeWeight: 3,
          map,
        });
      }

      // Adjust bounds to show both incident & assigned responder
      const bounds = new maps.LatLngBounds();
      bounds.extend(incidentPos);
      bounds.extend(respPos);
      map.fitBounds(bounds, { top: 30, right: 30, bottom: 30, left: 30 });

    } else {
      // Remove responder marker and route line if no responder is assigned
      if (responderMarkerRef.current) {
        responderMarkerRef.current.setMap(null);
        responderMarkerRef.current = null;
      }
      if (routePolylineRef.current) {
        routePolylineRef.current.setMap(null);
        routePolylineRef.current = null;
      }
      map.setCenter(incidentPos);
    }
  }, [incidentId, safeLat, safeLng, title, assignedResponder]);

  // Clean up markers and polyline on unmount
  useEffect(() => {
    return () => {
      if (incidentMarkerRef.current) {
        incidentMarkerRef.current.setMap(null);
      }
      if (responderMarkerRef.current) {
        responderMarkerRef.current.setMap(null);
      }
      if (routePolylineRef.current) {
        routePolylineRef.current.setMap(null);
      }
    };
  }, [incidentId]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner flex flex-col justify-between p-3 select-none`}>
      {/* Real Google Map Container */}
      <div
        ref={mapContainerRef}
        id={`map-canvas-${incidentId}`}
        className="absolute inset-0 w-full h-full z-0"
      />

      {/* High-Precision Interactive Vector Fallback overlay (rendered if Google Maps API isn't loaded) */}
      {!mapLoaded && (
        <div className="absolute inset-0 z-0 bg-slate-950 flex flex-col items-center justify-center p-4">
          <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none">
            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="50%" cy="50%" r="60" stroke="#dc2626" strokeWidth="1.5" fill="none" strokeDasharray="3 3" />
          </svg>

          {/* Central Incident Pin */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto">
            <div className="relative flex items-center justify-center">
              <span className="absolute -inset-3 rounded-full bg-red-500/30 animate-ping" />
              <div className="w-10 h-10 rounded-xl bg-red-600 border-2 border-white text-white flex items-center justify-center shadow-lg shadow-red-600/40">
                <MapPin className="w-5 h-5 text-white" />
              </div>
            </div>

            <div className="mt-2 bg-slate-900/95 text-white border border-slate-700 text-[11px] font-bold px-2.5 py-0.5 rounded-lg shadow-md flex items-center gap-1.5 font-mono">
              <span className="text-red-400 font-extrabold">{incidentId}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-200">{locationName || 'Incident Coordinates'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top Map Header Badge */}
      <div className="relative z-10 flex items-center justify-between bg-slate-900/90 backdrop-blur-sm px-2.5 py-1 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-300 pointer-events-none">
        <div className="flex items-center gap-1.5 font-bold">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-red-400 font-mono">{incidentId}</span>
          {priorityLabel && (
            <span className="bg-red-950 text-red-300 border border-red-800 px-1.5 py-0.2 rounded">
              {priorityLabel}
            </span>
          )}
        </div>

        {assignedResponder && (
          <span className="text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800 font-bold truncate max-w-[160px]">
            Unit: {assignedResponder.name || 'Assigned'} ({assignedResponder.distance_km || 1.2} km)
          </span>
        )}
      </div>

      {/* Bottom Coordinates Bar */}
      <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-slate-400 bg-slate-950/90 backdrop-blur-sm px-2.5 py-1 rounded-xl border border-slate-800 pointer-events-none">
        <span className="text-cyan-400 font-bold">
          LAT: {safeLat.toFixed(6)}° N
        </span>
        <span className="text-cyan-400 font-bold">
          LNG: {safeLng.toFixed(6)}° E
        </span>
        <span className="text-emerald-400 font-bold bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-800">
          INCIDENT SCOPED
        </span>
      </div>
    </div>
  );
};
