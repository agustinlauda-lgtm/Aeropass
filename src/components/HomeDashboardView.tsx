import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Flight,
  Destination,
  Attraction,
  DocumentPass,
  ItineraryActivity,
  Accommodation,
} from '../types/trip';
import {
  Plane,
  MapPin,
  KeyRound,
  Database,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Circle,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Compass,
  AlertCircle,
  QrCode,
  Ticket,
  ChevronLeft,
  Flame,
  Luggage,
  Home as HomeIcon,
  Car,
  Ship,
  Calendar,
  Eye,
  Plus,
  Hotel,
  Train,
  Mail,
  Bell,
  Share2,
} from 'lucide-react';
import { MainTabType } from './BottomNavBar';
import { CountryFlagBadge } from './CountryFlagBadge';
import {
  parseFlightDate,
  isFlightPast,
  getNextUpcomingFlight,
  getFlightCountdown,
} from '../utils/flightTiming';
import {
  getNextUpcomingDestination,
} from '../utils/destinationTiming';
import { WeatherWidget } from './WeatherWidget';

interface HomeDashboardViewProps {
  flights: Flight[];
  destinations: Destination[];
  accommodations?: Accommodation[];
  itinerary?: ItineraryActivity[];
  documents: DocumentPass[];
  onNavigateTab: (tab: MainTabType) => void;
  onSelectFlight: (flightId: string) => void;
  onSelectDestination: (destId: string) => void;
  onToggleAttractionVisited: (destId: string, attrId: string) => void;
  onOpenAddFlight: () => void;
  onOpenAddAttraction: (destId: string) => void;
  onOpenEmailReminders?: () => void;
  onOpenShareTrip?: () => void;
}

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  isPast: boolean;
}

export { parseFlightDate };

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  flights,
  destinations,
  accommodations = [],
  itinerary,
  documents,
  onNavigateTab,
  onSelectFlight,
  onSelectDestination,
  onToggleAttractionVisited,
  onOpenAddFlight,
  onOpenAddAttraction,
  onOpenEmailReminders,
  onOpenShareTrip,
}) => {
  // Live clock tick
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const nextUpcomingFlight = getNextUpcomingFlight(flights, currentTime);
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);

  // Active flight shown in Home Hero Card: prioritized next upcoming unless user clicked another
  const currentFlight =
    (selectedFlightId ? flights.find((f) => f.id === selectedFlightId) : null) ||
    nextUpcomingFlight ||
    flights[0];

  const countdown = currentFlight
    ? getFlightCountdown(currentFlight, currentTime)
    : { days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, isPast: false, formattedText: '' };

  // 3. Find Next Upcoming Destination by Dates (El más cercano por fecha)
  const nextUpcomingDest = getNextUpcomingDestination(destinations, currentTime);
  const [selectedDestId, setSelectedDestId] = useState<string | null>(null);

  const currentDestination =
    (selectedDestId ? destinations.find((d) => d.id === selectedDestId) : null) ||
    nextUpcomingDest ||
    destinations[0];

  const currentDestIndex = currentDestination
    ? destinations.findIndex((d) => d.id === currentDestination.id)
    : 0;

  // Visited count for active destination
  const destAttractions = currentDestination?.attractions || [];
  const destVisitedCount = destAttractions.filter((a) => a.visited).length;

  // Total visited stats across all destinations
  const allAttractions = destinations.flatMap((d) => d.attractions);
  const totalAttractionsCount = allAttractions.length;
  const visitedAttractionsCount = allAttractions.filter((a) => a.visited).length;
  const progressPercent =
    totalAttractionsCount > 0
      ? Math.round((visitedAttractionsCount / totalAttractionsCount) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* 1. Header Greeting & Quick Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0a0d18]/90 border border-blue-500/20 rounded-3xl p-4 sm:p-5 backdrop-blur-xl shadow-lg shadow-black/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-blue-400">
              Panel Principal • Inicio
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white font-display">
            ¡Hola, Viajero! ✈️
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Itinerario activo con <span className="text-blue-400 font-bold">{flights.length} vuelos</span> y{' '}
            <span className="text-blue-400 font-bold">{destinations.length} destinos</span> cargados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative z-10">
          {onOpenShareTrip && (
            <button
              id="home-btn-share-trip"
              onClick={onOpenShareTrip}
              className="flex-1 sm:flex-none px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-emerald-600/30 active:scale-95 animate-pulse"
              title="Compartir itinerario por WhatsApp o código QR para que lo vean en sus celulares"
            >
              <Share2 className="w-3.5 h-3.5 text-white" />
              <span>Compartir Viaje</span>
            </button>
          )}

          <button
            id="home-btn-go-datamanager"
            onClick={() => onNavigateTab('dataManager')}
            className="flex-1 sm:flex-none px-3.5 py-2 rounded-2xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-400/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Gestionar Datos</span>
          </button>
        </div>
      </div>

      {/* 2. HERO CARD: CUENTA REGRESIVA PARA EL PRÓXIMO VUELO */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0e1629] to-[#080d19] border border-blue-500/30 p-4 sm:p-6 backdrop-blur-2xl shadow-xl shadow-blue-950/20 relative overflow-hidden">
        {/* Glow Accent */}
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Flight Section Header & Switcher */}
        <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shadow-inner">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono-code font-bold uppercase tracking-widest text-blue-400 block">
                Cuenta Regresiva
              </span>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Próximo Vuelo
              </h2>
            </div>
          </div>

          {/* If multiple flights, show quick selector pills */}
          {flights.length > 1 && (
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 overflow-x-auto max-w-full">
              {flights.map((f) => {
                const past = isFlightPast(f, currentTime);
                const isSelected = currentFlight?.id === f.id;
                const isNext = nextUpcomingFlight?.id === f.id;

                return (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFlightId(f.id)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono-code transition-all whitespace-nowrap flex items-center gap-1 ${
                      isSelected
                        ? 'bg-blue-600 text-white font-bold shadow-sm'
                        : past
                        ? 'text-slate-500 hover:text-slate-300 line-through decoration-rose-500'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title={`${f.flightNumber} (${f.originIata} ➔ ${f.destinationIata}) ${past ? '- Despegado' : ''}`}
                  >
                    <span>
                      {f.originIata}➔{f.destinationIata}
                    </span>
                    {isNext && !isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {currentFlight ? (
          <div className="relative z-10 space-y-4">
            {/* Live Countdown Display Blocks */}
            <div className="bg-black/50 border border-blue-400/25 rounded-2xl p-3 sm:p-4 text-center">
              <div className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
                Tiempo restante para despegue • {currentFlight.departureDate} ({currentFlight.departureTime} hs)
              </div>

              {!countdown.isPast ? (
                <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-sm mx-auto">
                  {/* Days */}
                  <div className="bg-[#0c1426] border border-blue-500/30 rounded-xl py-2 px-1 text-center shadow-inner">
                    <span className="text-xl sm:text-2xl font-black text-white font-mono-code block tracking-tight">
                      {String(countdown.days).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-bold tracking-wider text-blue-300 uppercase font-mono-code">
                      DÍAS
                    </span>
                  </div>

                  {/* Hours */}
                  <div className="bg-[#0c1426] border border-blue-500/30 rounded-xl py-2 px-1 text-center shadow-inner">
                    <span className="text-xl sm:text-2xl font-black text-blue-300 font-mono-code block tracking-tight">
                      {String(countdown.hours).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-bold tracking-wider text-blue-300 uppercase font-mono-code">
                      HORAS
                    </span>
                  </div>

                  {/* Minutes */}
                  <div className="bg-[#0c1426] border border-blue-500/30 rounded-xl py-2 px-1 text-center shadow-inner">
                    <span className="text-xl sm:text-2xl font-black text-blue-300 font-mono-code block tracking-tight">
                      {String(countdown.minutes).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-bold tracking-wider text-blue-300 uppercase font-mono-code">
                      MINS
                    </span>
                  </div>

                  {/* Seconds */}
                  <div className="bg-[#0c1426] border border-blue-500/30 rounded-xl py-2 px-1 text-center shadow-inner">
                    <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono-code block tracking-tight animate-pulse">
                      {String(countdown.seconds).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-bold tracking-wider text-emerald-300 uppercase font-mono-code">
                      SEGS
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-2 text-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono-code font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Vuelo en curso o arribado
                  </span>
                </div>
              )}
            </div>

            {/* Flight Route & Key Details Badge */}
            <div className="bg-[#090e1b]/80 border border-white/10 rounded-2xl p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white font-mono-code">
                    {currentFlight.airline} {currentFlight.flightNumber}
                  </span>
                  <span className="text-[10px] text-slate-400">• {currentFlight.aircraft}</span>
                </div>
                <span
                  className={`text-[10px] font-mono-code font-bold px-2 py-0.5 rounded-full border ${
                    currentFlight.status === 'boarding'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                      : currentFlight.status === 'landed'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                  }`}
                >
                  {currentFlight.status === 'boarding'
                    ? 'EMBARCANDO'
                    : currentFlight.status === 'landed'
                    ? 'ARRIBADO'
                    : currentFlight.status === 'delayed'
                    ? 'DEMORADO'
                    : 'PROGRAMADO'}
                </span>
              </div>

              {/* Route Visualizer */}
              <div className="grid grid-cols-3 items-center pt-3 pb-2 text-center">
                <div className="text-left">
                  <span className="text-2xl sm:text-3xl font-black text-white tracking-wider font-mono-code block">
                    {currentFlight.originIata}
                  </span>
                  <span className="text-xs font-semibold text-slate-300 truncate block">
                    {currentFlight.originCity}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-code">
                    {currentFlight.departureTime} hs
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center px-1">
                  <span className="text-[10px] font-mono-code text-slate-400 mb-1">
                    {currentFlight.duration}
                  </span>
                  <div className="w-full flex items-center gap-1 text-blue-400">
                    <div className="h-0.5 flex-1 bg-gradient-to-r from-blue-500/30 to-blue-400" />
                    <Plane className="w-4 h-4 shrink-0 -rotate-45" />
                    <div className="h-0.5 flex-1 bg-gradient-to-r from-blue-400 to-blue-500/30" />
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-2xl sm:text-3xl font-black text-white tracking-wider font-mono-code block">
                    {currentFlight.destinationIata}
                  </span>
                  <span className="text-xs font-semibold text-slate-300 truncate block">
                    {currentFlight.destinationCity}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono-code">
                    {currentFlight.arrivalTime} hs
                  </span>
                </div>
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-4 gap-2 pt-3 mt-2 border-t border-white/5 text-center text-xs">
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[9px] text-slate-400 block font-mono-code">PUERTA</span>
                  <span className="font-bold text-white font-mono-code">{currentFlight.gate || '--'}</span>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[9px] text-slate-400 block font-mono-code">ASIENTO</span>
                  <span className="font-bold text-blue-400 font-mono-code">{currentFlight.seat || '--'}</span>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[9px] text-slate-400 block font-mono-code">TERMINAL</span>
                  <span className="font-bold text-white font-mono-code">{currentFlight.terminal || '--'}</span>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                  <span className="text-[9px] text-slate-400 block font-mono-code">GRUPO</span>
                  <span className="font-bold text-white font-mono-code truncate">{currentFlight.boardingGroup || 'G1'}</span>
                </div>
              </div>

              {/* Action Button: Go to Boarding Pass */}
              <button
                id="home-btn-view-boardingpass"
                onClick={() => {
                  onSelectFlight(currentFlight.id);
                  onNavigateTab('flights');
                }}
                className="mt-3.5 w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all active:scale-[0.99]"
              >
                <Ticket className="w-4 h-4" />
                <span>Ver Tarjeta de Embarque Completa con QR</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 bg-black/40 rounded-2xl border border-white/10 p-4">
            <Plane className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-sm text-slate-300 font-medium">No hay vuelos cargados actualmente</p>
            <button
              onClick={onOpenAddFlight}
              className="mt-3 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              + Cargar Primer Vuelo
            </button>
          </div>
        )}
      </div>

      {/* 3. HERO CARD: PRÓXIMO DESTINO POR VISITAR (EL MÁS CERCANO POR FECHAS) */}
      <div className="rounded-3xl bg-[#090d18] border border-white/10 p-4 sm:p-5 backdrop-blur-xl shadow-lg relative overflow-hidden">
        {currentDestination ? (
          <div className="space-y-4">
            {/* 1. HERO PHOTO BANNER WITH ASYMMETRIC FLAGS, CITY & DATES */}
            <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-white/15 group shadow-xl">
              <img
                src={currentDestination.heroImage}
                alt={currentDestination.cityName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
              />

              {/* Dark gradient overlay for pristine contrast */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#04060d] via-black/50 to-black/30" />

              {/* Top Left: Destination Order & Country/Cruise Tag */}
              <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono-code font-bold flex items-center gap-1.5">
                <span className="text-amber-400">#{currentDestIndex + 1}</span>
                <span className="uppercase text-slate-200">
                  {currentDestination.cityName.toUpperCase().includes('CRUCERO')
                    ? 'CRUCERO'
                    : currentDestination.countryName}
                </span>
              </div>

              {/* Top Right: Stay Dates Pill */}
              <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 text-amber-300 text-xs font-mono-code font-bold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentDestination.stayDates}</span>
              </div>

              {/* Centered Typography: City Name & Small Flags directly below */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 mt-3 pointer-events-none">
                <h1 className="text-4xl sm:text-5xl font-black text-white tracking-widest font-display drop-shadow-xl uppercase">
                  {currentDestination.cityName}
                </h1>

                {/* Country Flag(s) badge with asymmetric curved corners directly below city name */}
                <div className="mt-2.5 flex items-center gap-2 bg-black/65 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 shadow-md">
                  <CountryFlagBadge
                    country={
                      currentDestination.cityName.toUpperCase().includes('CRUCERO')
                        ? 'Croacia, Montenegro, Grecia e Italia'
                        : currentDestination.countryName || currentDestination.countryFlag
                    }
                    size="sm"
                  />
                  {!currentDestination.cityName.toUpperCase().includes('CRUCERO') &&
                    !currentDestination.countryName?.includes(',') &&
                    !currentDestination.countryFlag?.includes('🇭🇷') && (
                      <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-slate-200">
                        {currentDestination.countryName}
                      </span>
                    )}
                </div>
              </div>
            </div>

            {/* 2. TRIP DETAILS (LLEGADA, PARTIDA, HOSPEDAJE, AUTO) */}
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-4 sm:p-5 border border-white/10 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="text-xs font-mono-code font-bold tracking-[0.2em] text-slate-300 uppercase">
                  DETALLES DEL VIAJE
                </h3>
                <span className="text-[10px] font-mono-code text-slate-400">
                  {currentDestination.cityName}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {/* Llegada */}
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[9px] font-mono-code tracking-wider text-slate-400 block uppercase">
                    LLEGADA
                  </span>
                  <div className="font-bold text-white tracking-tight text-xs sm:text-sm">
                    {currentDestination.arrival.dateTime}
                  </div>
                  <div className="text-[11px] text-blue-400 font-medium flex items-center gap-1 truncate">
                    {currentDestination.arrival.transportType.toUpperCase().includes('CRUCERO') ||
                    currentDestination.arrival.transportType.toUpperCase().includes('BARCO') ? (
                      <Ship className="w-3 h-3 shrink-0" />
                    ) : (
                      <Plane className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate">{currentDestination.arrival.transportType}</span>
                  </div>
                </div>

                {/* Partida */}
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[9px] font-mono-code tracking-wider text-slate-400 block uppercase">
                    PARTIDA
                  </span>
                  <div className="font-bold text-white tracking-tight text-xs sm:text-sm">
                    {currentDestination.departure.dateTime}
                  </div>
                  <div className="text-[11px] text-sky-400 font-medium flex items-center gap-1 truncate">
                    {currentDestination.departure.transportType.toUpperCase().includes('CRUCERO') ||
                    currentDestination.departure.transportType.toUpperCase().includes('BARCO') ? (
                      <Ship className="w-3 h-3 shrink-0" />
                    ) : (
                      <Plane className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate">{currentDestination.departure.transportType}</span>
                  </div>
                </div>

                {/* Hospedaje */}
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[9px] font-mono-code tracking-wider text-slate-400 block uppercase">
                    HOSPEDAJE
                  </span>
                  <div className="font-bold text-amber-300 tracking-tight text-xs sm:text-sm truncate flex items-center gap-1">
                    <HomeIcon className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate" title={currentDestination.lodging.name}>
                      {currentDestination.lodging.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {currentDestination.lodging.address || 'Reserva confirmada'}
                  </div>
                </div>

                {/* Auto */}
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[9px] font-mono-code tracking-wider text-slate-400 block uppercase">
                    ALQUILER AUTO
                  </span>
                  <div className="font-bold tracking-tight text-xs sm:text-sm flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className={currentDestination.hasCar ? 'text-emerald-400 font-extrabold' : 'text-slate-400'}>
                      {currentDestination.hasCar ? 'SÍ (RESERVADO)' : 'NO (A PIE / TREN)'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {currentDestination.hasCar ? 'Con estacionamiento' : 'Transporte público'}
                  </div>
                </div>
              </div>
            </div>

            {/* 2.5. REAL-TIME WEATHER MODULE */}
            <WeatherWidget
              destination={currentDestination}
              showForecast={true}
              className="border-white/10"
            />

            {/* 3. ATTRACTIONS PREVIEW (LUGARES A RECORRER) */}
            {destAttractions.length > 0 && (
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-mono-code font-bold tracking-widest text-slate-300 uppercase">
                      LUGARES A RECORRER EN {currentDestination.cityName} ({destAttractions.length})
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono-code font-bold">
                      {destVisitedCount}/{destAttractions.length} visitados
                    </span>
                  </div>
                  <button
                    onClick={() => onOpenAddAttraction(currentDestination.id)}
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {destAttractions.map((attr) => (
                    <div
                      key={attr.id}
                      className="p-2.5 rounded-xl bg-black/40 border border-white/10 hover:border-white/20 transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={attr.image}
                          alt={attr.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">{attr.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono-code block">
                            {attr.recommendedDuration || 'Visita sugerida'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => onToggleAttractionVisited(currentDestination.id, attr.id)}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all shrink-0 ${
                          attr.visited
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                        }`}
                        title={attr.visited ? 'Marcado como visitado' : 'Marcar como visitado'}
                      >
                        <CheckCircle2 className={`w-4 h-4 ${attr.visited ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className="text-[10px] font-mono-code hidden sm:inline">
                          {attr.visited ? 'Visitado' : 'Visitar'}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Bar: Navigate to Destinos Tab */}
            <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
              <button
                id="home-btn-view-dest-full"
                onClick={() => {
                  onSelectDestination(currentDestination.id);
                  onNavigateTab('destinations');
                }}
                className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all active:scale-[0.99]"
              >
                <MapPin className="w-4 h-4 text-amber-200" />
                <span>Ver y Explorar Destino Completo ({currentDestination.cityName})</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {destinations.length > 1 && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => {
                      const prevIdx = currentDestIndex > 0 ? currentDestIndex - 1 : destinations.length - 1;
                      setSelectedDestId(destinations[prevIdx].id);
                    }}
                    className="flex-1 sm:flex-none py-3 px-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-mono-code flex items-center justify-center gap-1 transition-all"
                    title="Ver destino anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextIdx = currentDestIndex < destinations.length - 1 ? currentDestIndex + 1 : 0;
                      setSelectedDestId(destinations[nextIdx].id);
                    }}
                    className="flex-1 sm:flex-none py-3 px-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-mono-code flex items-center justify-center gap-1 transition-all"
                    title="Ver destino siguiente"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-8 bg-amber-500/10 rounded-2xl border border-amber-500/20 p-4">
            <Compass className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-white">No hay destinos cargados todavía</p>
            <p className="text-xs text-slate-300 mt-1">
              Agrega tu primer destino turístico desde el botón a continuación.
            </p>
            <button
              onClick={() => onNavigateTab('dataManager')}
              className="mt-3 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              + Cargar Primer Destino
            </button>
          </div>
        )}
      </div>

      {/* 3.5. 24-HOUR EMAIL REMINDERS BANNER / WIDGET */}
      {onOpenEmailReminders && (
        <div className="rounded-3xl bg-gradient-to-r from-[#071927] via-[#091f36] to-[#0c1a2e] border border-emerald-500/30 p-4 sm:p-5 backdrop-blur-xl shadow-lg relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/10">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono-code">
                    Recordatorios 24hs por Email
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono-code font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    ACTIVADOS
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Avisos automáticos de cada vuelo y tren programados para <strong className="text-white">agustinlauda@gmail.com</strong>, <strong className="text-white">laura-leis@hotmail.com</strong> y <strong className="text-white">flopyhansen2000@gmail.com</strong>.
                </p>
              </div>
            </div>

            <button
              onClick={onOpenEmailReminders}
              className="px-4 py-2 rounded-2xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 hover:text-white border border-emerald-400/40 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0 shadow-md"
            >
              <Bell className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ver Cronograma y Probar</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 4. TRIP QUICK ACCESS TILES (ACCESO RÁPIDO) */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-mono-code flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Acceso Rápido al Viaje
          </h2>
          <span className="text-[10px] font-mono-code text-slate-400">Toca para explorar</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {/* Vuelos Tile */}
          <button
            id="home-tile-flights"
            onClick={() => onNavigateTab('flights')}
            className="p-3 rounded-2xl bg-[#0b101f]/90 hover:bg-blue-600/15 border border-blue-500/20 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
          >
            <div className="w-7 h-7 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-1.5 group-hover:bg-blue-600 group-hover:text-white transition-all">
              <Plane className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white block">Vuelos</span>
            <span className="text-[10px] font-mono-code text-slate-400">
              {flights.length} tramos
            </span>
          </button>

          {/* Trenes Tile */}
          <button
            id="home-tile-trains"
            onClick={() => onNavigateTab('trains')}
            className="p-3 rounded-2xl bg-[#0b101f]/90 hover:bg-emerald-600/15 border border-emerald-500/20 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
          >
            <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-1.5 group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Train className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white block">Trenes</span>
            <span className="text-[10px] font-mono-code text-slate-400">
              Alta velocidad
            </span>
          </button>

          {/* Hoteles / Alojamientos Tile */}
          <button
            id="home-tile-accommodations"
            onClick={() => onNavigateTab('accommodations')}
            className="p-3 rounded-2xl bg-[#0b101f]/90 hover:bg-indigo-600/15 border border-indigo-500/20 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
          >
            <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-1.5 group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <Hotel className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white block">Hoteles</span>
            <span className="text-[10px] font-mono-code text-slate-400">
              {accommodations ? `${accommodations.length} estadías` : 'Alojamientos'}
            </span>
          </button>

          {/* Destinos Tile */}
          <button
            id="home-tile-destinations"
            onClick={() => onNavigateTab('destinations')}
            className="p-3 rounded-2xl bg-[#0b101f]/90 hover:bg-amber-600/15 border border-amber-500/20 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group"
          >
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-1.5 group-hover:bg-amber-600 group-hover:text-white transition-all">
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white block">Destinos</span>
            <span className="text-[10px] font-mono-code text-slate-400">
              {destinations.length} ciudades
            </span>
          </button>

          {/* Billetera & QR Tile */}
          <button
            id="home-tile-wallet"
            onClick={() => onNavigateTab('wallet')}
            className="p-3 rounded-2xl bg-[#0b101f]/90 hover:bg-purple-600/15 border border-purple-500/20 text-left transition-all hover:scale-[1.02] active:scale-[0.98] group col-span-2 sm:col-span-1"
          >
            <div className="w-7 h-7 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-1.5 group-hover:bg-purple-600 group-hover:text-white transition-all">
              <KeyRound className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-white block">Billetera</span>
            <span className="text-[10px] font-mono-code text-slate-400">
              {documents.length} vouchers QR
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
