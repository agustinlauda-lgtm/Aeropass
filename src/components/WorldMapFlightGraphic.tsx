import React from 'react';

interface WorldMapFlightGraphicProps {
  originIata: string;
  destIata: string;
  originCity?: string;
  destCity?: string;
  originCoords?: [number, number];
  destCoords?: [number, number];
  className?: string;
  mode?: 'panoramic' | 'compact' | 'card';
}

// Global dictionary with exact [latitude, longitude] for airport codes
const AIRPORT_GEO: Record<string, { lat: number; lng: number; city: string; country: string }> = {
  EZE: { lat: -34.8222, lng: -58.5358, city: 'Buenos Aires', country: 'Argentina' },
  AEP: { lat: -34.5592, lng: -58.4156, city: 'Buenos Aires', country: 'Argentina' },
  GRU: { lat: -23.4356, lng: -46.4731, city: 'São Paulo', country: 'Brasil' },
  GIG: { lat: -22.8099, lng: -43.2505, city: 'Río de Janeiro', country: 'Brasil' },
  LIS: { lat: 38.7756, lng: -9.1354, city: 'Lisboa', country: 'Portugal' },
  OPO: { lat: 41.2481, lng: -8.6814, city: 'Oporto', country: 'Portugal' },
  MAD: { lat: 40.4839, lng: -3.5679, city: 'Madrid', country: 'España' },
  BCN: { lat: 41.2974, lng: 2.0833, city: 'Barcelona', country: 'España' },
  MXP: { lat: 45.6301, lng: 8.7255, city: 'Milán (Malpensa)', country: 'Italia' },
  LIN: { lat: 45.4451, lng: 9.2767, city: 'Milán (Linate)', country: 'Italia' },
  BGY: { lat: 45.6739, lng: 9.7042, city: 'Bérgamo', country: 'Italia' },
  FCO: { lat: 41.8003, lng: 12.2389, city: 'Roma (Fiumicino)', country: 'Italia' },
  CIA: { lat: 41.7994, lng: 12.5949, city: 'Roma (Ciampino)', country: 'Italia' },
  BLQ: { lat: 44.5354, lng: 11.2887, city: 'Bolonia', country: 'Italia' },
  PMO: { lat: 38.1760, lng: 13.0910, city: 'Palermo (Sicilia)', country: 'Italia' },
  CTA: { lat: 37.4668, lng: 15.0664, city: 'Catania', country: 'Italia' },
  SUF: { lat: 38.9054, lng: 16.2423, city: 'Lamezia Terme (Calabria)', country: 'Italia' },
  NAP: { lat: 40.8860, lng: 14.2908, city: 'Nápoles', country: 'Italia' },
  VCE: { lat: 45.5053, lng: 12.3519, city: 'Venecia', country: 'Italia' },
  FLR: { lat: 43.8100, lng: 11.2051, city: 'Florencia', country: 'Italia' },
  CDG: { lat: 49.0097, lng: 2.5479, city: 'París', country: 'Francia' },
  ORY: { lat: 48.7262, lng: 2.3652, city: 'París (Orly)', country: 'Francia' },
  LHR: { lat: 51.4700, lng: -0.4543, city: 'Londres', country: 'Reino Unido' },
  LGW: { lat: 51.1537, lng: -0.1821, city: 'Londres (Gatwick)', country: 'Reino Unido' },
  FRA: { lat: 50.0379, lng: 8.5622, city: 'Fráncfort', country: 'Alemania' },
  MUC: { lat: 48.3537, lng: 11.7750, city: 'Múnich', country: 'Alemania' },
  AMS: { lat: 52.3105, lng: 4.7683, city: 'Ámsterdam', country: 'Países Bajos' },
  ZRH: { lat: 47.4582, lng: 8.5555, city: 'Zúrich', country: 'Suiza' },
  GVA: { lat: 46.2370, lng: 6.1091, city: 'Ginebra', country: 'Suiza' },
  JFK: { lat: 40.6413, lng: -73.7781, city: 'Nueva York', country: 'EE.UU.' },
  MIA: { lat: 25.7959, lng: -80.2870, city: 'Miami', country: 'EE.UU.' },
};

export const WorldMapFlightGraphic: React.FC<WorldMapFlightGraphicProps> = ({
  originIata,
  destIata,
  originCity,
  destCity,
  originCoords,
  destCoords,
  className = '',
  mode = 'panoramic',
}) => {
  const oKey = (originIata || '').toUpperCase();
  const dKey = (destIata || '').toUpperCase();

  const oData = AIRPORT_GEO[oKey] || {
    lat: originCoords ? originCoords[0] : -34.82,
    lng: originCoords ? originCoords[1] : -58.53,
    city: originCity || originIata,
    country: '',
  };

  const dData = AIRPORT_GEO[dKey] || {
    lat: destCoords ? destCoords[0] : 38.77,
    lng: destCoords ? destCoords[1] : -9.13,
    city: destCity || destIata,
    country: '',
  };

  // Check if flight is intra-Europe / regional or transatlantic
  const isRegionalEurope =
    oData.lat > 35 && oData.lat < 60 && oData.lng > -15 && oData.lng < 25 &&
    dData.lat > 35 && dData.lat < 60 && dData.lng > -15 && dData.lng < 25;

  // ViewBox configurations based on scale
  // Global ViewBox: width 900, height 450
  // Regional Europe ViewBox: focus on Western/Southern Europe (Portugal/Spain to Italy)
  const isEuropeZoom = isRegionalEurope && mode === 'compact';

  // Coordinate Projection
  const projectPoint = (lat: number, lng: number) => {
    if (isEuropeZoom) {
      // Zoomed to Europe: Lat 34 to 48, Lng -12 to 20
      const minLng = -12;
      const maxLng = 20;
      const minLat = 35;
      const maxLat = 48;
      const x = ((lng - minLng) / (maxLng - minLng)) * 800 + 50;
      const y = ((maxLat - lat) / (maxLat - minLat)) * 300 + 50;
      return { x: Math.max(40, Math.min(860, x)), y: Math.max(40, Math.min(360, y)) };
    }

    // World Mercator-like standard projection: width 900, height 400
    // Longitude: -180 to 180 -> 0 to 900
    // Latitude: -60 to 75 -> 380 to 40
    const x = ((lng + 180) / 360) * 880 + 10;
    const y = ((75 - lat) / 135) * 360 + 20;
    return {
      x: Math.max(30, Math.min(870, x)),
      y: Math.max(30, Math.min(370, y)),
    };
  };

  const originPt = projectPoint(oData.lat, oData.lng);
  const destPt = projectPoint(dData.lat, dData.lng);

  // Calculate high arc curve
  const dx = destPt.x - originPt.x;
  const dy = destPt.y - originPt.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  // Arch height proportional to distance
  const arcHeight = Math.min(120, Math.max(35, dist * 0.28));
  const midX = (originPt.x + destPt.x) / 2;
  const midY = (originPt.y + destPt.y) / 2 - arcHeight;

  const pathD = `M ${originPt.x} ${originPt.y} Q ${midX} ${midY} ${destPt.x} ${destPt.y}`;

  // Angle for plane vector
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox="0 0 900 400"
        className="w-full h-full object-contain pointer-events-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`flightPathGrad-${oKey}-${dKey}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="mapContinentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#818cf8" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#64748b" stopOpacity="0.08" />
          </linearGradient>

          <filter id={`glow-${oKey}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Stylized Vector World Continents */}
        <g fill="url(#mapContinentGrad)" stroke="rgba(255,255,255,0.08)" strokeWidth="1">
          {/* North America */}
          <path d="M 120 70 Q 180 50 250 80 Q 290 100 270 140 Q 240 180 200 170 Q 150 140 120 70 Z" />
          <path d="M 230 140 Q 270 130 250 180 Q 220 200 210 180 Z" />
          
          {/* South America */}
          <path d="M 240 200 Q 330 200 340 250 Q 320 340 280 370 Q 260 320 250 240 Z" />
          
          {/* Europe */}
          <path d="M 430 75 Q 490 60 520 90 Q 510 140 450 145 Q 420 130 430 75 Z" />
          <path d="M 440 90 Q 460 70 470 100 Q 450 110 440 90 Z" />
          <circle cx="430" cy="80" r="12" /> {/* UK / Ireland */}
          <path d="M 470 130 Q 480 160 500 175 Q 490 180 475 160 Z" /> {/* Italy / Mediterranean */}
          
          {/* Africa */}
          <path d="M 430 155 Q 540 160 550 230 Q 510 330 460 330 Q 410 240 430 155 Z" />
          
          {/* Asia */}
          <path d="M 530 80 Q 720 60 790 130 Q 750 220 640 210 Q 560 170 530 80 Z" />
          
          {/* Australia */}
          <path d="M 720 260 Q 820 260 810 330 Q 740 340 720 260 Z" />
        </g>

        {/* Global Grid latitude/longitude lines */}
        <g stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3">
          <line x1="40" y1="90" x2="860" y2="90" />
          <line x1="40" y1="180" x2="860" y2="180" />
          <line x1="40" y1="270" x2="860" y2="270" />
          <line x1="280" y1="30" x2="280" y2="370" />
          <line x1="460" y1="30" x2="460" y2="370" />
          <line x1="660" y1="30" x2="660" y2="370" />
        </g>

        {/* Flight Trajectory Arch */}
        <path
          d={pathD}
          stroke={`url(#flightPathGrad-${oKey}-${dKey})`}
          strokeWidth="2.8"
          strokeDasharray="6 4"
          fill="none"
          filter={`url(#glow-${oKey})`}
        />

        {/* Origin Airport Beacon */}
        <g transform={`translate(${originPt.x}, ${originPt.y})`}>
          <circle cx="0" cy="0" r="14" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.4">
            <animate attributeName="r" values="5;18;5" dur="2.5s" repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" values="0.8;0.1;0.8" dur="2.5s" repeatCount="indefinite" />
          </circle>
          <circle cx="0" cy="0" r="4.5" fill="#38bdf8" />
          <text
            x="0"
            y="-10"
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="11"
            fontFamily="monospace"
            fontWeight="bold"
            className="drop-shadow"
          >
            {oKey}
          </text>
        </g>

        {/* Destination Airport Beacon */}
        <g transform={`translate(${destPt.x}, ${destPt.y})`}>
          <circle cx="0" cy="0" r="14" stroke="#e0e7ff" strokeWidth="1.5" strokeOpacity="0.5">
            <animate attributeName="r" values="5;18;5" dur="2.5s" begin="1.2s" repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" values="0.8;0.1;0.8" dur="2.5s" begin="1.2s" repeatCount="indefinite" />
          </circle>
          <circle cx="0" cy="0" r="4.5" fill="#ffffff" />
          <text
            x="0"
            y="-10"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="11"
            fontFamily="monospace"
            fontWeight="bold"
            className="drop-shadow"
          >
            {dKey}
          </text>
        </g>

        {/* Airplane Midpoint Vector along arc */}
        <g transform={`translate(${midX}, ${midY}) rotate(${angleDeg})`}>
          <g transform="translate(-10, -10)">
            <path
              d="M 10 2 L 13 8 L 20 11 L 20 13 L 13 12 L 12 18 L 15 20 L 15 21 L 10 20 L 5 21 L 5 20 L 8 18 L 7 12 L 0 13 L 0 11 L 7 8 Z"
              fill="#ffffff"
              filter={`url(#glow-${oKey})`}
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

