import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Plane, Navigation2, Layers, Maximize2, Minimize2, MapPin } from 'lucide-react';
import { Flight } from '../types/trip';

interface FlightRouteRealMapProps {
  flight: Flight;
  className?: string;
  height?: string | number;
  interactive?: boolean;
  showControls?: boolean;
}

// Haversine / Great Circle helper to compute distance and intermediate points
function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Calculates distance in kilometers between two coords using Great Circle Haversine formula
 */
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Calculates initial bearing (heading) between two points in degrees
 */
function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return bearing;
}

/**
 * Generates Great Circle Geodesic arc coordinates between two [lat, lng] points
 */
function generateGeodesicArc(
  start: [number, number],
  end: [number, number],
  numPoints: number = 50
): [number, number][] {
  const lat1 = toRad(start[0]);
  const lon1 = toRad(start[1]);
  const lat2 = toRad(end[0]);
  const lon2 = toRad(end[1]);

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.pow(Math.sin((lat1 - lat2) / 2), 2) +
          Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin((lon1 - lon2) / 2), 2)
      )
    );

  if (d === 0) return [start, end];

  const points: [number, number][] = [];
  for (let i = 0; i <= numPoints; i++) {
    const f = i / numPoints;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2)));
    const lon = Math.atan2(y, x);
    points.push([toDeg(lat), toDeg(lon)]);
  }
  return points;
}

// Available real map tile providers
const TILE_LAYERS = {
  dark: {
    name: 'Radar Oscuro',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  satellite: {
    name: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Earthstar Geographics',
    subdomains: 'abc',
    maxZoom: 18,
  },
  voyager: {
    name: 'Aero Topo',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CARTO &copy; OpenStreetMap',
    subdomains: 'abcd',
    maxZoom: 19,
  },
};

export const FlightRouteRealMap: React.FC<FlightRouteRealMapProps> = ({
  flight,
  className = '',
  height = '320px',
  interactive = true,
  showControls = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeGroupRef = useRef<L.FeatureGroup | null>(null);

  const [activeLayer, setActiveLayer] = useState<'dark' | 'satellite' | 'voyager'>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const originCoords: [number, number] = flight.originCoords || [-34.8222, -58.5358];
  const destCoords: [number, number] = flight.destCoords || [38.7756, -9.1354];

  const distanceKm = calculateDistanceKm(
    originCoords[0],
    originCoords[1],
    destCoords[0],
    destCoords[1]
  );
  const distanceNm = Math.round(distanceKm * 0.539957);
  const bearing = calculateBearing(
    originCoords[0],
    originCoords[1],
    destCoords[0],
    destCoords[1]
  );

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Avoid double instantiation
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [
        (originCoords[0] + destCoords[0]) / 2,
        (originCoords[1] + destCoords[1]) / 2,
      ],
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: interactive,
      dragging: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
    });

    const currentTileConfig = TILE_LAYERS[activeLayer];
    const tileLayer = L.tileLayer(currentTileConfig.url, {
      attribution: currentTileConfig.attribution,
      subdomains: currentTileConfig.subdomains,
      maxZoom: currentTileConfig.maxZoom,
    }).addTo(map);

    tileLayerRef.current = tileLayer;
    routeGroupRef.current = L.featureGroup().addTo(map);
    mapInstanceRef.current = map;
    setMapReady(true);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [interactive]);

  // Update Tile Layer when user toggles style
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    const currentTileConfig = TILE_LAYERS[activeLayer];
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    const newLayer = L.tileLayer(currentTileConfig.url, {
      attribution: currentTileConfig.attribution,
      subdomains: currentTileConfig.subdomains,
      maxZoom: currentTileConfig.maxZoom,
    }).addTo(mapInstanceRef.current);

    tileLayerRef.current = newLayer;
  }, [activeLayer]);

  // Render Flight Route, Markers, and Auto-Fit Zoom on change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = routeGroupRef.current;
    if (!map || !group || !mapReady) return;

    group.clearLayers();

    // 1. Generate Geodesic Curve
    const arcPoints = generateGeodesicArc(originCoords, destCoords, 60);

    // Glow background polyline
    const glowLine = L.polyline(arcPoints, {
      color: '#38bdf8',
      weight: 6,
      opacity: 0.35,
      lineCap: 'round',
      lineJoin: 'round',
    });
    group.addLayer(glowLine);

    // Primary dash trajectory line
    const flightLine = L.polyline(arcPoints, {
      color: '#60a5fa',
      weight: 3,
      opacity: 0.95,
      dashArray: '8, 6',
      lineCap: 'round',
      lineJoin: 'round',
    });
    group.addLayer(flightLine);

    // 2. Midpoint Airplane Marker
    const midIndex = Math.floor(arcPoints.length / 2);
    const midPoint = arcPoints[midIndex] || [
      (originCoords[0] + destCoords[0]) / 2,
      (originCoords[1] + destCoords[1]) / 2,
    ];

    const planeHtml = `
      <div style="transform: rotate(${bearing - 45}deg); display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: radial-gradient(circle, rgba(56,189,248,0.85) 0%, rgba(14,165,233,0.3) 70%, transparent 100%); border-radius: 50%;">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#ffffff" stroke="#0284c7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
        </svg>
      </div>
    `;

    const planeIcon = L.divIcon({
      html: planeHtml,
      className: 'plane-route-marker',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    const planeMarker = L.marker(midPoint, { icon: planeIcon });
    planeMarker.bindPopup(`
      <div style="font-family: monospace; padding: 4px; color: #0f172a;">
        <strong style="color: #0284c7;">${flight.airline} ${flight.flightNumber}</strong><br/>
        <span>Rumbo: ${Math.round(bearing)}° • ${distanceKm.toLocaleString()} km</span><br/>
        <span>Tiempo Est.: ${flight.duration}</span>
      </div>
    `);
    group.addLayer(planeMarker);

    // 3. Origin Airport Beacon Marker (Cyan / Sky)
    const originHtml = `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <div style="position: absolute; top: 0; left: 50%; transform: translate(-50%, -50%); width: 28px; height: 28px; border-radius: 50%; border: 2px solid rgba(56,189,248,0.8); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="width: 14px; height: 14px; background: #38bdf8; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 0 12px #38bdf8;"></div>
        <div style="margin-top: 4px; background: rgba(15,23,42,0.9); border: 1px solid rgba(56,189,248,0.5); padding: 2px 6px; border-radius: 6px; color: #38bdf8; font-family: monospace; font-size: 11px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
          🛫 ${flight.originIata}
        </div>
      </div>
    `;

    const originIcon = L.divIcon({
      html: originHtml,
      className: 'airport-origin-beacon',
      iconSize: [60, 40],
      iconAnchor: [30, 7],
    });

    const originMarker = L.marker(originCoords, { icon: originIcon });
    originMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; color: #0f172a;">
        <strong style="color: #0284c7; font-size: 13px;">${flight.originIata} - ${flight.originCity}</strong><br/>
        <span>${flight.originAirportName}</span><br/>
        <hr style="margin: 4px 0; border: 0; border-top: 1px solid #e2e8f0;"/>
        <span>Salida: <strong>${flight.departureTime} hs</strong> (${flight.departureDate})</span><br/>
        <span>Terminal: <strong>${flight.terminal || 'T1'}</strong> • Puerta: <strong>${flight.gate || '--'}</strong></span>
      </div>
    `);
    group.addLayer(originMarker);

    // 4. Destination Airport Beacon Marker (Emerald / Gold)
    const destHtml = `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <div style="position: absolute; top: 0; left: 50%; transform: translate(-50%, -50%); width: 28px; height: 28px; border-radius: 50%; border: 2px solid rgba(52,211,153,0.8); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite; animation-delay: 0.8s;"></div>
        <div style="width: 14px; height: 14px; background: #10b981; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 0 12px #10b981;"></div>
        <div style="margin-top: 4px; background: rgba(15,23,42,0.9); border: 1px solid rgba(52,211,153,0.5); padding: 2px 6px; border-radius: 6px; color: #34d399; font-family: monospace; font-size: 11px; font-weight: 800; white-space: nowrap; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
          🛬 ${flight.destinationIata}
        </div>
      </div>
    `;

    const destIcon = L.divIcon({
      html: destHtml,
      className: 'airport-dest-beacon',
      iconSize: [60, 40],
      iconAnchor: [30, 7],
    });

    const destMarker = L.marker(destCoords, { icon: destIcon });
    destMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; color: #0f172a;">
        <strong style="color: #059669; font-size: 13px;">${flight.destinationIata} - ${flight.destinationCity}</strong><br/>
        <span>${flight.destinationAirportName}</span><br/>
        <hr style="margin: 4px 0; border: 0; border-top: 1px solid #e2e8f0;"/>
        <span>Llegada: <strong>${flight.arrivalTime} hs</strong> (${flight.arrivalDate})</span><br/>
        <span>Cinta Equipaje: <strong>${flight.baggageCarousel || 'Pendiente'}</strong></span>
      </div>
    `);
    group.addLayer(destMarker);

    // 5. Automatic Zoom / Fit Bounds tailored specifically for this flight route!
    const bounds = L.latLngBounds(arcPoints);
    map.fitBounds(bounds, {
      padding: [45, 45],
      maxZoom: 9,
      animate: true,
      duration: 1.2,
    });

    // Invalidate map size to ensure sharp tile rendering
    const timer = setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 9 });
    }, 250);

    return () => clearTimeout(timer);
  }, [flight, mapReady, originCoords, destCoords, bearing, distanceKm]);

  // Handle Container Resize / Fullscreen toggle
  const handleRecenter = () => {
    if (!mapInstanceRef.current || !routeGroupRef.current) return;
    const arcPoints = generateGeodesicArc(originCoords, destCoords, 60);
    const bounds = L.latLngBounds(arcPoints);
    mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 9, animate: true });
  };

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl transition-all ${
        isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-32px)]' : ''
      } ${className}`}
      style={{ height: isFullscreen ? 'calc(100vh - 32px)' : height }}
    >
      {/* Real Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0 bg-[#030712]" />

      {/* Top Header Overlay with Flight Path Info */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-lg pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-code font-bold text-sky-400 text-xs">
              {flight.originIata}
            </span>
            <Plane className="w-3.5 h-3.5 text-slate-400 rotate-45" />
            <span className="font-mono-code font-bold text-emerald-400 text-xs">
              {flight.destinationIata}
            </span>
          </div>
          <span className="text-slate-600">|</span>
          <span className="text-[11px] font-mono-code text-slate-300">
            {distanceKm.toLocaleString()} km ({distanceNm.toLocaleString()} NM)
          </span>
        </div>

        {showControls && (
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {/* Tile Layer Selector */}
            <div className="flex items-center bg-slate-950/85 backdrop-blur-md p-0.5 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setActiveLayer('dark')}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono-code font-semibold transition-all ${
                  activeLayer === 'dark'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Modo Radar Oscuro"
              >
                Radar
              </button>
              <button
                type="button"
                onClick={() => setActiveLayer('satellite')}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono-code font-semibold transition-all ${
                  activeLayer === 'satellite'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Vista Satelital"
              >
                Satélite
              </button>
              <button
                type="button"
                onClick={() => setActiveLayer('voyager')}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono-code font-semibold transition-all ${
                  activeLayer === 'voyager'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Vista Aérea Topográfica"
              >
                Topo
              </button>
            </div>

            {/* Recenter button */}
            <button
              type="button"
              onClick={handleRecenter}
              className="p-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 backdrop-blur-md transition-all shadow-md"
              title="Centrar y hacer zoom en este vuelo"
            >
              <Navigation2 className="w-4 h-4 text-sky-400 rotate-45" />
            </button>

            {/* Fullscreen / Expand button */}
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(!isFullscreen);
                setTimeout(handleRecenter, 200);
              }}
              className="p-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 backdrop-blur-md transition-all shadow-md"
              title={isFullscreen ? 'Salir de pantalla completa' : 'Expandir mapa de vuelo'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-slate-300" />
              ) : (
                <Maximize2 className="w-4 h-4 text-slate-300" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Bottom Floating Stats Pill */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-lg text-[11px] font-mono-code text-slate-300 flex items-center gap-2 pointer-events-auto">
          <MapPin className="w-3.5 h-3.5 text-blue-400" />
          <span>
            {flight.originCity} ({flight.originIata}) ➔ {flight.destinationCity} ({flight.destinationIata})
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-emerald-400 font-semibold">{flight.duration}</span>
        </div>

        {/* Zoom In/Out Floating Controls */}
        {showControls && (
          <div className="flex flex-col gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={handleZoomIn}
              className="w-7 h-7 rounded-lg bg-slate-950/85 hover:bg-slate-900 text-white font-bold flex items-center justify-center border border-white/10 backdrop-blur-md text-sm shadow-md transition-all active:scale-95"
            >
              +
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              className="w-7 h-7 rounded-lg bg-slate-950/85 hover:bg-slate-900 text-white font-bold flex items-center justify-center border border-white/10 backdrop-blur-md text-sm shadow-md transition-all active:scale-95"
            >
              -
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
