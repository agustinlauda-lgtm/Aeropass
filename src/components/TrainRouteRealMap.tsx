import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Train, Layers, Maximize2, Minimize2, MapPin, Gauge, Clock, Navigation2 } from 'lucide-react';
import { TrainJourney } from '../types/trip';

interface TrainRouteRealMapProps {
  train: TrainJourney;
  className?: string;
  height?: string | number;
  interactive?: boolean;
  showControls?: boolean;
}

// Haversine calculation for rail route distance
function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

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

// Station coordinates dictionary for common train hubs
const STATION_COORDINATES: Record<string, [number, number]> = {
  MIL: [45.4870, 9.2045], // Milano Centrale
  ZRH: [47.3782, 8.5402], // Zürich HB
  BOL: [44.5058, 11.3431], // Bologna Centrale
  RAV: [44.4184, 12.2081], // Ravenna Centrale
  ROM: [41.9010, 12.5020], // Roma Termini
  FIR: [43.7765, 11.2480], // Firenze Santa Maria Novella
  VCE: [45.4411, 12.3211], // Venezia Santa Lucia
  NAP: [40.8529, 14.2724], // Napoli Centrale
  TOR: [45.0622, 7.6784], // Torino Porta Nuova
  GEN: [44.4173, 8.9221], // Genova Piazza Principe
  PAL: [38.1107, 13.3664], // Palermo Centrale
  CAT: [37.5074, 15.0991], // Catania Centrale
  LIS: [38.7138, -9.1225], // Lisboa Santa Apolónia
  MAD: [40.4065, -3.6896], // Madrid Puerta de Atocha
  BCN: [41.3792, 2.1402], // Barcelona Sants
  PAR: [48.8443, 2.3744], // Paris Gare de Lyon
};

// Available map tile providers
const TILE_LAYERS = {
  dark: {
    name: 'Radar Nocturno',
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
    name: 'Topográfico / Ferroviario',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CARTO &copy; OpenStreetMap',
    subdomains: 'abcd',
    maxZoom: 19,
  },
};

export const TrainRouteRealMap: React.FC<TrainRouteRealMapProps> = ({
  train,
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

  // Resolve station coordinates
  const originCoords: [number, number] =
    train.originCoords ||
    STATION_COORDINATES[train.originStationCode.toUpperCase()] ||
    [45.4870, 9.2045]; // default Milan

  const destCoords: [number, number] =
    train.destCoords ||
    STATION_COORDINATES[train.destinationStationCode.toUpperCase()] ||
    [47.3782, 8.5402]; // default Zurich

  const distanceKm = calculateDistanceKm(
    originCoords[0],
    originCoords[1],
    destCoords[0],
    destCoords[1]
  );

  // Approximate rail path intermediate nodes for scenic mountainous / Italian routes
  const getInterpolatedRailPoints = (start: [number, number], end: [number, number]): [number, number][] => {
    // For Milan - Zurich: Pass through Como, Lugano, Gotthard Base Tunnel
    if (
      (train.originStationCode === 'MIL' && train.destinationStationCode === 'ZRH') ||
      (train.originStationCode === 'ZRH' && train.destinationStationCode === 'MIL')
    ) {
      const isNorthbound = train.originStationCode === 'MIL';
      const waypoints: [number, number][] = [
        [45.4870, 9.2045], // Milano Centrale
        [45.5845, 9.2736], // Monza
        [45.8081, 9.0852], // Como San Giovanni
        [45.8344, 9.0256], // Chiasso (Border)
        [46.0037, 8.9511], // Lugano
        [46.1950, 9.0290], // Bellinzona
        [46.5167, 8.7833], // Gotthard Base Tunnel entrance (Biasca / Bodio)
        [46.8833, 8.6333], // Erstfeld (Tunnel North)
        [47.0502, 8.3093], // Luzern / Arth-Goldau
        [47.1662, 8.5155], // Zug
        [47.3782, 8.5402], // Zürich HB
      ];
      return isNorthbound ? waypoints : [...waypoints].reverse();
    }

    // For Bologna - Ravenna
    if (
      (train.originStationCode === 'BOL' && train.destinationStationCode === 'RAV') ||
      (train.originStationCode === 'RAV' && train.destinationStationCode === 'BOL')
    ) {
      const isEastbound = train.originStationCode === 'BOL';
      const waypoints: [number, number][] = [
        [44.5058, 11.3431], // Bologna Centrale
        [44.4285, 11.6483], // Castel San Pietro Terme
        [44.3533, 11.7144], // Imola
        [44.2906, 11.8842], // Faenza
        [44.3800, 11.9700], // Russi
        [44.4184, 12.2081], // Ravenna Centrale
      ];
      return isEastbound ? waypoints : [...waypoints].reverse();
    }

    // Default: smooth multi-point path with slight rail curve
    const points: [number, number][] = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lat = start[0] + (end[0] - start[0]) * t;
      const lon = start[1] + (end[1] - start[1]) * t;
      points.push([lat, lon]);
    }
    return points;
  };

  // Initialize and update Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Clean up existing map instance
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Create Map
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive ? 'center' : false,
      doubleClickZoom: interactive,
      boxZoom: interactive,
    });

    mapInstanceRef.current = map;

    // Add Tile Layer
    const tileConfig = TILE_LAYERS[activeLayer];
    const tileLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      subdomains: tileConfig.subdomains,
      maxZoom: tileConfig.maxZoom,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    // Create Route Feature Group
    const routeGroup = L.featureGroup().addTo(map);
    routeGroupRef.current = routeGroup;

    // Generate rail route points
    const railPoints = getInterpolatedRailPoints(originCoords, destCoords);

    // 1. Under-glow rail track line
    const glowLine = L.polyline(railPoints, {
      color: '#10b981',
      weight: 8,
      opacity: 0.25,
      lineCap: 'round',
      lineJoin: 'round',
    });
    glowLine.addTo(routeGroup);

    // 2. High-speed Railway Solid Track
    const mainRailLine = L.polyline(railPoints, {
      color: '#10b981',
      weight: 3.5,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
    });
    mainRailLine.addTo(routeGroup);

    // 3. High-speed Railway Track Dashed "Sleepers" line
    const railDashes = L.polyline(railPoints, {
      color: '#ffffff',
      weight: 2,
      opacity: 0.8,
      dashArray: '4, 10',
      lineCap: 'butt',
    });
    railDashes.addTo(routeGroup);

    // Custom Origin Station Marker Icon
    const originIcon = L.divIcon({
      className: 'custom-train-station-icon',
      html: `
        <div style="
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
        ">
          <div style="
            position: absolute;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: rgba(16, 185, 129, 0.25);
            animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
          "></div>
          <div style="
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #064e3b;
            border: 2px solid #34d399;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(0,0,0,0.6);
            color: #ecfdf5;
            font-family: monospace;
            font-size: 11px;
            font-weight: 800;
          ">
            ${train.originStationCode}
          </div>
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });

    // Custom Destination Station Marker Icon
    const destIcon = L.divIcon({
      className: 'custom-train-station-icon',
      html: `
        <div style="
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
        ">
          <div style="
            position: absolute;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: rgba(6, 182, 212, 0.25);
            animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
          "></div>
          <div style="
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #164e63;
            border: 2px solid #22d3ee;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(0,0,0,0.6);
            color: #ecfeff;
            font-family: monospace;
            font-size: 11px;
            font-weight: 800;
          ">
            ${train.destinationStationCode}
          </div>
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });

    // Origin Marker & Popup
    const originMarker = L.marker(originCoords, { icon: originIcon }).addTo(routeGroup);
    originMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; color: #1e293b; padding: 4px;">
        <div style="font-weight: bold; font-size: 13px; color: #059669; margin-bottom: 2px;">
          🚆 Origen: ${train.originStationName} (${train.originStationCode})
        </div>
        <div><strong>Ciudad:</strong> ${train.originCity}, ${train.originCountry}</div>
        <div><strong>Salida:</strong> ${train.departureDate} · ${train.departureTime} hs</div>
        <div><strong>Andén / Binario:</strong> ${train.platform || 'Por Confirmar'}</div>
      </div>
    `);

    // Destination Marker & Popup
    const destMarker = L.marker(destCoords, { icon: destIcon }).addTo(routeGroup);
    destMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; color: #1e293b; padding: 4px;">
        <div style="font-weight: bold; font-size: 13px; color: #0284c7; margin-bottom: 2px;">
          🏁 Destino: ${train.destinationStationName} (${train.destinationStationCode})
        </div>
        <div><strong>Ciudad:</strong> ${train.destinationCity}, ${train.destinationCountry}</div>
        <div><strong>Llegada:</strong> ${train.arrivalDate} · ${train.arrivalTime} hs</div>
        <div><strong>Tren:</strong> ${train.operator} (${train.trainNumber})</div>
      </div>
    `);

    // Midpoint High-Speed Train Badge
    const midIndex = Math.floor(railPoints.length / 2);
    const midCoord = railPoints[midIndex] || [
      (originCoords[0] + destCoords[0]) / 2,
      (originCoords[1] + destCoords[1]) / 2,
    ];

    const trainMidIcon = L.divIcon({
      className: 'custom-train-mid-icon',
      html: `
        <div style="
          background: #0f172a;
          border: 1.5px solid #10b981;
          color: #34d399;
          padding: 3px 8px;
          border-radius: 9999px;
          font-family: monospace;
          font-size: 10px;
          font-weight: bold;
          white-space: nowrap;
          box-shadow: 0 4px 14px rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          gap: 4px;
        ">
          <span>🚄 ${train.trainNumber}</span>
          <span style="color: #94a3b8;">· ${distanceKm} km</span>
        </div>
      `,
      iconSize: [120, 24],
      iconAnchor: [60, 12],
    });

    L.marker(midCoord, { icon: trainMidIcon }).addTo(routeGroup);

    // Fit map bounds to view all route markers with smooth padding
    const bounds = L.latLngBounds([originCoords, destCoords]);
    map.fitBounds(bounds, {
      padding: [45, 45],
      maxZoom: 9,
    });

    setMapReady(true);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [train.id, activeLayer, originCoords[0], originCoords[1], destCoords[0], destCoords[1]]);

  // Handle Layer change
  const handleLayerChange = (layerKey: 'dark' | 'satellite' | 'voyager') => {
    setActiveLayer(layerKey);
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    tileLayerRef.current.remove();
    const config = TILE_LAYERS[layerKey];
    const newLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains,
      maxZoom: config.maxZoom,
    }).addTo(mapInstanceRef.current);
    tileLayerRef.current = newLayer;
  };

  // Zoom Helpers
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleResetZoom = () => {
    if (!mapInstanceRef.current) return;
    const bounds = L.latLngBounds([originCoords, destCoords]);
    mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 9 });
  };

  return (
    <div
      className={`relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-[#090d16] ${
        isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)] w-[calc(100vw-2rem)]' : ''
      } ${className}`}
      style={{ height: isFullscreen ? 'calc(100vh - 2rem)' : height }}
    >
      {/* Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Left: Real-Time Route Header Badge */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 text-white shadow-xl">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <Train className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider">
            {train.operator} • {train.trainNumber}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono-code text-slate-300 px-3 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 w-fit">
          <MapPin className="w-3 h-3 text-emerald-400" />
          <span>
            {train.originCity} ({train.originStationCode}) ➔ {train.destinationCity} ({train.destinationStationCode})
          </span>
        </div>
      </div>

      {/* Top Right: Layer Switcher & Fullscreen Controls */}
      {showControls && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-black/70 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 shadow-xl">
          {/* Map Layer Switcher */}
          <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-xl border border-white/10">
            <button
              onClick={() => handleLayerChange('dark')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono-code transition-all ${
                activeLayer === 'dark'
                  ? 'bg-emerald-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Capa Radar Nocturno"
            >
              Radar
            </button>
            <button
              onClick={() => handleLayerChange('voyager')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono-code transition-all ${
                activeLayer === 'voyager'
                  ? 'bg-emerald-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Capa Topográfica / Vías de Tren"
            >
              Vías
            </button>
            <button
              onClick={() => handleLayerChange('satellite')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono-code transition-all ${
                activeLayer === 'satellite'
                  ? 'bg-emerald-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Capa Satélite de Alta Resolución"
            >
              Satélite
            </button>
          </div>

          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs border border-white/10 transition-colors"
            title={isFullscreen ? 'Cerrar pantalla completa' : 'Ver mapa en pantalla completa'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Bottom Right: Quick Zoom & Recenter Controls */}
      {showControls && (
        <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-1">
          <button
            onClick={handleZoomIn}
            className="w-8 h-8 rounded-xl bg-black/70 hover:bg-black/90 text-white backdrop-blur-md border border-white/15 flex items-center justify-center font-bold text-sm shadow-xl transition-all hover:scale-105"
            title="Acercar mapa"
          >
            +
          </button>
          <button
            onClick={handleZoomOut}
            className="w-8 h-8 rounded-xl bg-black/70 hover:bg-black/90 text-white backdrop-blur-md border border-white/15 flex items-center justify-center font-bold text-sm shadow-xl transition-all hover:scale-105"
            title="Alejar mapa"
          >
            -
          </button>
          <button
            onClick={handleResetZoom}
            className="w-8 h-8 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-white backdrop-blur-md border border-emerald-400/40 flex items-center justify-center shadow-xl transition-all hover:scale-105"
            title="Centrar trayecto ferroviario"
          >
            <Navigation2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Left: Rail Journey Telemetry Bar */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 flex-wrap pointer-events-none">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 text-slate-200 shadow-xl text-[11px] font-mono-code">
          <Gauge className="w-3.5 h-3.5 text-emerald-400" />
          <span>Distancia:</span>
          <span className="font-bold text-white font-mono-code">{distanceKm} km</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 text-slate-200 shadow-xl text-[11px] font-mono-code">
          <Clock className="w-3.5 h-3.5 text-teal-400" />
          <span>Duración:</span>
          <span className="font-bold text-emerald-400 font-mono-code">{train.duration}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 text-slate-200 shadow-xl text-[11px] font-mono-code">
          <span className="text-slate-400">Tipo:</span>
          <span className="font-semibold text-white">{train.trainType}</span>
        </div>
      </div>
    </div>
  );
};
