import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Plane,
  Calendar,
  Clock,
  MapPin,
  Share2,
  Copy,
  Check,
  QrCode,
  ArrowRight,
  ShieldCheck,
  Armchair,
  Luggage,
  Navigation,
  Trash2,
  Plus,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Flight } from '../types/trip';
import { WorldMapFlightGraphic } from './WorldMapFlightGraphic';
import { FlightRouteRealMap } from './FlightRouteRealMap';
import {
  isFlightPast,
  getNextUpcomingFlight,
  getFlightCountdown,
} from '../utils/flightTiming';

interface FlightBoardingPassProps {
  flights: Flight[];
  activeFlightId: string;
  onSelectFlight: (id: string) => void;
  onOpenAddModal: () => void;
  onDeleteFlight?: (id: string) => void;
  onUpdateFlight?: (flight: Flight) => void;
  onReorderFlights?: (flights: Flight[]) => void;
}

export const FlightBoardingPass: React.FC<FlightBoardingPassProps> = ({
  flights,
  activeFlightId,
  onSelectFlight,
  onOpenAddModal,
  onDeleteFlight,
  onUpdateFlight,
  onReorderFlights,
}) => {
  const [viewMode, setViewMode] = useState<'landscape' | 'vertical'>('landscape');
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [editingFlight, setEditingFlight] = useState<Flight | null>(null);

  // Live timer tick every 1000ms for continuous real-time countdown evaluation
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeIndex = flights.findIndex((f) => f.id === activeFlightId);
  const activeFlight = (activeIndex >= 0 ? flights[activeIndex] : null) || flights[0];

  const nextUpcomingFlight = getNextUpcomingFlight(flights, currentTime);
  const isCurrentFlightPast = activeFlight ? isFlightPast(activeFlight, currentTime) : false;
  const activeFlightCountdown = activeFlight
    ? getFlightCountdown(activeFlight, currentTime)
    : { days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, isPast: true, formattedText: '--' };

  const handleCopyPnr = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleMoveFlight = (direction: 'left' | 'right') => {
    if (!onReorderFlights || activeIndex === -1) return;
    const targetIndex = direction === 'left' ? activeIndex - 1 : activeIndex + 1;
    if (targetIndex < 0 || targetIndex >= flights.length) return;

    const updated = [...flights];
    const [moved] = updated.splice(activeIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onReorderFlights(updated);
  };

  const handleSaveFlightEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFlight) return;
    if (onUpdateFlight) {
      onUpdateFlight(editingFlight);
    }
    setEditingFlight(null);
  };

  if (!activeFlight || flights.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto glass p-10 rounded-3xl border border-white/10 text-center space-y-4 my-8">
        <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center mx-auto text-blue-400">
          <Plane className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white">No hay vuelos registrados</h3>
        <p className="text-sm text-slate-300 max-w-md mx-auto">
          Agrega un nuevo vuelo para generar tu tarjeta de embarque con código QR, mapa de ruta e información de abordaje.
        </p>
        <button
          onClick={onOpenAddModal}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-blue-500/25 transition-all inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar Nuevo Vuelo</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      {/* Top Controls: Flight Switcher Tabs & View Modes */}
      <div className="w-full max-w-5xl flex flex-col md:flex-row items-center justify-between gap-4 mb-4 px-2">
        {/* Flight Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-2 md:pb-0 scrollbar-none">
          {flights.map((f, idx) => {
            const isSelected = f.id === activeFlight.id;
            const isPast = isFlightPast(f, currentTime);
            const isUpcomingNext = nextUpcomingFlight?.id === f.id;

            return (
              <button
                key={f.id}
                id={`btn-flight-tab-${f.id}`}
                onClick={() => onSelectFlight(f.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-2 backdrop-blur-md relative ${
                  isSelected
                    ? isPast
                      ? 'bg-rose-950/80 text-rose-200 border border-rose-500/50 shadow-md scale-102 ring-1 ring-rose-500/40'
                      : 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25 border border-blue-400/50 scale-102 ring-1 ring-blue-400/40'
                    : isPast
                    ? 'bg-white/5 text-slate-500 hover:text-slate-300 hover:bg-white/10 border border-white/5 opacity-65'
                    : isUpcomingNext
                    ? 'bg-blue-500/15 text-blue-300 hover:text-white hover:bg-blue-500/25 border border-blue-400/50 shadow-sm'
                    : 'bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10 border border-white/10'
                }`}
                title={
                  isPast
                    ? `${f.legTitle} (${f.departureDate} ${f.departureTime} hs) - Finalizado / Despegado`
                    : isUpcomingNext
                    ? `${f.legTitle} - Próximo vuelo en itinerario`
                    : f.legTitle
                }
              >
                <span className="text-[10px] opacity-60 font-mono-code font-normal">#{idx + 1}</span>
                <Plane
                  className={`w-3.5 h-3.5 ${
                    isSelected
                      ? isPast
                        ? 'text-rose-300'
                        : 'text-white'
                      : isPast
                      ? 'text-slate-600'
                      : isUpcomingNext
                      ? 'text-blue-400 animate-pulse'
                      : 'text-slate-500'
                  }`}
                />
                <span className={isPast ? 'line-through decoration-rose-500/80 decoration-2 text-slate-400' : ''}>
                  {f.legTitle}
                </span>
                <span
                  className={`font-mono-code text-[11px] ${
                    isPast ? 'line-through decoration-rose-500/70 decoration-1 text-slate-500' : 'opacity-75'
                  }`}
                >
                  ({f.originIata}→{f.destinationIata})
                </span>

                {isPast && (
                  <span className="text-[9px] font-mono-code font-bold px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Despegado
                  </span>
                )}

                {!isPast && isUpcomingNext && (
                  <span className="text-[9px] font-mono-code font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Próximo
                  </span>
                )}
              </button>
            );
          })}

          <button
            id="btn-add-flight-trigger"
            onClick={onOpenAddModal}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 border border-dashed border-white/20 transition-all whitespace-nowrap backdrop-blur-md"
          >
            + Nuevo Vuelo
          </button>
        </div>

        {/* View Layout Toggle (Horizontal Card vs Mobile Wallet Pass) */}
        <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 self-end md:self-auto backdrop-blur-md shrink-0">
          <button
            id="btn-toggle-landscape"
            onClick={() => setViewMode('landscape')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'landscape'
                ? 'bg-white/15 text-white shadow-sm border border-white/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tarjeta Panorámica
          </button>
          <button
            id="btn-toggle-vertical"
            onClick={() => setViewMode('vertical')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'vertical'
                ? 'bg-white/15 text-white shadow-sm border border-white/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pase Móvil & QR
          </button>
        </div>
      </div>

      {/* Flight Countdown / Status Banner */}
      <div className="w-full max-w-5xl mb-4 px-2">
        {isCurrentFlightPast ? (
          <div className="bg-gradient-to-r from-rose-950/70 via-black/60 to-rose-950/70 border border-rose-500/40 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs backdrop-blur-xl shadow-lg">
            <div className="flex items-center gap-2.5 text-rose-200">
              <div className="p-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 shrink-0">
                <Check className="w-4 h-4 text-rose-300" />
              </div>
              <div>
                <div className="font-bold font-mono-code tracking-wide uppercase text-rose-300 flex items-center gap-2">
                  <span>Vuelo Despegado / Finalizado</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono-code font-normal">
                    {activeFlight.departureDate} • {activeFlight.departureTime} hs
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  La hora programada para este tramo ha sido completada.
                </p>
              </div>
            </div>

            {nextUpcomingFlight && nextUpcomingFlight.id !== activeFlight.id && (
              <button
                onClick={() => onSelectFlight(nextUpcomingFlight.id)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold flex items-center justify-center gap-2 text-xs shadow-lg shadow-blue-500/25 transition-transform active:scale-95 shrink-0"
              >
                <Plane className="w-3.5 h-3.5 -rotate-45" />
                <span>Mostrar Próximo ({nextUpcomingFlight.originIata} ➔ {nextUpcomingFlight.destinationIata})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="bg-gradient-to-r from-blue-950/60 via-black/50 to-indigo-950/60 border border-blue-400/30 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs backdrop-blur-xl shadow-lg">
            <div className="flex items-center gap-2.5 text-blue-200">
              <div className="p-1.5 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/40 shrink-0">
                <Clock className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <span className="text-[10px] font-mono-code uppercase tracking-wider text-blue-400 font-bold block">
                  Cuenta Regresiva Para Despegue
                </span>
                <span className="text-sm font-bold font-mono-code text-white">
                  {activeFlightCountdown.formattedText}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono-code font-bold uppercase px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
              {nextUpcomingFlight?.id === activeFlight.id ? '★ Siguiente Vuelo en Cola' : 'Vuelo Programado'}
            </span>
          </div>
        )}
      </div>

      {/* Flight Header Subtitle and Action Controls */}
      <div className="flex flex-wrap items-center justify-between w-full max-w-5xl px-2 mb-4 gap-2">
        <div className="flex items-center gap-2">
          {/* Reorder Buttons */}
          {flights.length > 1 && onReorderFlights && (
            <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 gap-1">
              <span className="text-[10px] font-mono-code text-slate-400 px-1 uppercase">Mover:</span>
              <button
                onClick={() => handleMoveFlight('left')}
                disabled={activeIndex === 0}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Mover antes / a la izquierda"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleMoveFlight('right')}
                disabled={activeIndex === flights.length - 1}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Mover después / a la derecha"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="text-center">
          <h2 className="text-xs tracking-[0.35em] text-slate-400 font-mono-code uppercase">
            {activeFlight.legTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Edit Button */}
          <button
            onClick={() => setEditingFlight({ ...activeFlight })}
            className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 hover:text-blue-200 border border-blue-500/30 transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            title="Editar los datos de este vuelo"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar Vuelo</span>
          </button>

          {/* Delete Button */}
          {onDeleteFlight && (
            <button
              onClick={() => onDeleteFlight(activeFlight.id)}
              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/25 transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              title="Eliminar este vuelo"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW MODE 1: PANORAMIC / LANDSCAPE BOARDING PASS */}
      {viewMode === 'landscape' && (
        <div className="w-full max-w-5xl">
          {/* Main Card Container with Frosted Glass */}
          <div className="relative rounded-3xl overflow-hidden glass shadow-2xl">
            {/* Ambient Lighting Overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/15 via-transparent to-transparent pointer-events-none" />

            {/* Pass Content Grid (Split between main card and tear stub) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 relative min-h-[380px]">
              
              {/* LEFT & CENTER MAIN SECTION (Cols 1-8) */}
              <div className="lg:col-span-8 p-6 md:p-8 flex flex-col justify-between relative z-10">
                {/* World Map Vector Illustration as Background Canvas */}
                <div className="absolute inset-0 opacity-90 z-0">
                  <WorldMapFlightGraphic
                    originIata={activeFlight.originIata}
                    destIata={activeFlight.destinationIata}
                    originCity={activeFlight.originCity}
                    destCity={activeFlight.destinationCity}
                    originCoords={activeFlight.originCoords}
                    destCoords={activeFlight.destCoords}
                    mode="panoramic"
                  />
                </div>

                {/* Top Section: ORIGIN -> PLANE -> DESTINATION */}
                <div className="relative z-10 flex items-start justify-between">
                  {/* Origin */}
                  <div className="flex-1">
                    <span className="text-[11px] font-mono-code tracking-widest text-slate-400 block mb-1">
                      ORIGEN
                    </span>
                    <div className="text-5xl md:text-6xl font-black tracking-tight text-white font-display">
                      {activeFlight.originIata}
                    </div>
                    <div className="text-sm font-semibold text-slate-200 uppercase mt-1 tracking-wide">
                      {activeFlight.originCity}
                    </div>
                    <div className="text-xs text-slate-400 uppercase tracking-wider">
                      {activeFlight.originCountry}
                    </div>
                  </div>

                  {/* Middle Plane Icon */}
                  <div className="px-6 pt-4 flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shadow-inner text-white animate-pulse backdrop-blur-md">
                      <Plane className="w-6 h-6 rotate-45 transform text-blue-400" />
                    </div>
                    <span className="text-[10px] font-mono-code text-blue-300 mt-2 font-semibold">
                      {activeFlight.duration}
                    </span>
                  </div>

                  {/* Destination */}
                  <div className="flex-1 text-right">
                    <span className="text-[11px] font-mono-code tracking-widest text-slate-400 block mb-1">
                      DESTINO
                    </span>
                    <div className="text-5xl md:text-6xl font-black tracking-tight text-white font-display">
                      {activeFlight.destinationIata}
                    </div>
                    <div className="text-sm font-semibold text-slate-200 uppercase mt-1 tracking-wide">
                      {activeFlight.destinationCity}
                    </div>
                    <div className="text-xs text-slate-400 uppercase tracking-wider">
                      {activeFlight.destinationCountry}
                    </div>
                  </div>
                </div>

                {/* Mid-Lower Flight Operational Details */}
                <div className="relative z-10 grid grid-cols-2 gap-6 mt-10 pt-4 border-t border-white/10">
                  {/* Left Column: Airline & Departure */}
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block">
                        AEROLÍNEA
                      </span>
                      <span className="text-lg md:text-xl font-bold text-white tracking-wider">
                        {activeFlight.airline}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block">
                        SALIDA PROGRAMADA
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-2xl font-bold font-mono-code ${
                            isCurrentFlightPast
                              ? 'line-through decoration-rose-500 decoration-2 text-slate-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {activeFlight.departureTime}
                        </span>
                        {isCurrentFlightPast && (
                          <span className="text-[10px] font-mono-code text-rose-400 font-bold uppercase">
                            (Despegado)
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs block ${
                          isCurrentFlightPast ? 'line-through decoration-rose-500/70 text-slate-500' : 'text-slate-300'
                        }`}
                      >
                        {activeFlight.departureDate}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Flight No & Arrival */}
                  <div className="space-y-4 text-right">
                    <div>
                      <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block">
                        NÚMERO DE VUELO
                      </span>
                      <span className="text-lg md:text-xl font-mono-code font-bold text-white">
                        {activeFlight.flightNumber}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block">
                        LLEGADA ESTIMADA
                      </span>
                      <span className="text-2xl font-bold text-blue-400 font-mono-code">
                        {activeFlight.arrivalTime}
                      </span>
                      <span className="text-xs text-slate-300 block">
                        {activeFlight.arrivalDate}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Boarding Info Ribbon (Gate, Terminal / Sector, Seat, Boarding Time) */}
                <div className="relative z-10 grid grid-cols-4 gap-2 mt-6 pt-4 border-t border-white/10 bg-white/5 -mx-6 md:-mx-8 -mb-6 md:-mb-8 p-6 md:p-8 rounded-b-3xl">
                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      PUERTA / GATE
                    </span>
                    <span className="text-base md:text-lg font-bold text-white font-mono-code">
                      {activeFlight.gate || '--'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      {activeFlight.checkInDesk ? 'TERMINAL / CHECK-IN' : 'TERMINAL'}
                    </span>
                    <span className="text-base md:text-lg font-bold text-white font-mono-code">
                      {activeFlight.terminal || '--'}
                      {activeFlight.checkInDesk ? ` (${activeFlight.checkInDesk})` : ''}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      ASIENTO
                    </span>
                    <span className="text-base md:text-lg font-bold text-amber-400 font-mono-code">
                      {activeFlight.seat || '--'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      EMBARQUE
                    </span>
                    <span className="text-base md:text-lg font-bold text-emerald-400 font-mono-code">
                      {activeFlight.boardingTime || '--'}
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT TEAR STUB SECTION (Cols 9-12) */}
              <div className="lg:col-span-4 p-6 md:p-8 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-white/10 bg-black/30 relative">
                
                {/* Visual Perforated Border Notch for real ticket look */}
                <div className="hidden lg:block absolute -left-3 top-0 bottom-0 w-6 pointer-events-none flex flex-col justify-between py-6">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-[#030308] border border-white/10" />
                  ))}
                </div>

                {/* Stub Top: Passenger & Class */}
                <div className="space-y-4 pb-4 border-b border-white/10">
                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      PASAJERO / PASSENGER
                    </span>
                    <span className="text-sm md:text-base font-bold text-white font-mono-code truncate block">
                      {activeFlight.passengerName || '--'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono-code">
                    <span className="text-slate-300">CLASE: {activeFlight.class || 'Turista / Economy'}</span>
                    <span className="text-emerald-400 font-semibold uppercase">{activeFlight.status}</span>
                  </div>
                </div>

                {/* Stub Middle: High Definition QR Code */}
                <div className="py-4 flex flex-col items-center justify-center">
                  <div
                    onClick={() => setShowQrModal(true)}
                    className="p-3 bg-white rounded-2xl shadow-xl hover:scale-105 transition-transform cursor-pointer group relative"
                    title="Click para ver QR en pantalla completa"
                  >
                    <QRCodeSVG
                      value={activeFlight.qrPayload || `FLIGHT|${activeFlight.flightNumber || ''}|${activeFlight.pnrCode || ''}`}
                      size={140}
                      level="H"
                      includeMargin={false}
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] font-bold backdrop-blur-xs transition-opacity">
                      Ampliar QR
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-code text-slate-400 mt-2">
                    Escanear en puerta de embarque
                  </span>
                </div>

                {/* Stub Bottom: Booking Code & E-Ticket with Quick Copy */}
                <div className="pt-4 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono-code uppercase text-slate-400 block">
                        CÓDIGO PNR
                      </span>
                      <span className="text-sm font-mono-code font-bold text-indigo-400">
                        {activeFlight.pnrCode || '--'}
                      </span>
                    </div>

                    {activeFlight.pnrCode && (
                      <button
                        id="btn-copy-pnr"
                        onClick={() => handleCopyPnr(activeFlight.pnrCode)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-mono-code flex items-center gap-1 transition-all border border-white/10"
                        title="Copiar código localizador"
                      >
                        {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    )}
                  </div>

                  <div className="text-[10px] font-mono-code text-slate-400 flex items-center justify-between">
                    <span>E-TICKET:</span>
                    <span className="text-slate-300">{activeFlight.eticketNumber || '--'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Real Geodesic Flight Route Map with Zoom for the selected flight */}
          <div className="mt-5 w-full">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-400/30">
                  <Plane className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white font-mono-code uppercase tracking-wider">
                    Mapa de Navegación Aérea en Tiempo Real
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Trayecto geodésico con zoom automático entre {activeFlight.originCity} ({activeFlight.originIata}) y {activeFlight.destinationCity} ({activeFlight.destinationIata})
                  </p>
                </div>
              </div>
            </div>

            <FlightRouteRealMap
              flight={activeFlight}
              height="340px"
              interactive={true}
              showControls={true}
            />
          </div>
        </div>
      )}

      {/* VIEW MODE 2: VERTICAL MOBILE WALLET PASS */}
      {viewMode === 'vertical' && (
        <div className="w-full max-w-md">
          <div className="glass rounded-3xl overflow-hidden shadow-2xl border border-white/15 relative">
            {/* Ambient Gradient Header */}
            <div className="p-6 bg-gradient-to-b from-blue-600/30 via-indigo-600/10 to-transparent border-b border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
                    <Plane className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">{activeFlight.airline}</span>
                    <span className="text-[10px] font-mono-code text-slate-400">{activeFlight.flightNumber}</span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[10px] font-mono-code font-bold uppercase">
                  {activeFlight.class}
                </span>
              </div>

              {/* Route & Airport Codes */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-3xl font-extrabold text-white font-mono-code">{activeFlight.originIata}</span>
                  <div
                    className={`text-base font-bold font-mono-code ${
                      isCurrentFlightPast
                        ? 'line-through decoration-rose-500 text-slate-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {activeFlight.departureTime}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">{activeFlight.originCity}</div>
                </div>

                <div className="flex flex-col items-center px-2">
                  <span className="text-[10px] font-mono-code text-slate-400 mb-1">{activeFlight.duration}</span>
                  <ArrowRight className="w-4 h-4 text-blue-400" />
                </div>

                <div className="text-right">
                  <span className="text-3xl font-extrabold text-white font-mono-code">{activeFlight.destinationIata}</span>
                  <div className="text-base font-bold text-blue-400 font-mono-code">{activeFlight.arrivalTime}</div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">{activeFlight.destinationCity}</div>
                </div>
              </div>
            </div>

            {/* Interactive / Visual Flight Route Map Graphic inside pass with Real Zoomed Map */}
            <div className="relative h-48 w-full bg-[#070b16] border-b border-white/10 overflow-hidden">
              <FlightRouteRealMap
                flight={activeFlight}
                height="100%"
                interactive={true}
                showControls={true}
                className="rounded-none border-0 shadow-none h-full"
              />
            </div>

            {/* Perforated Notch Divider */}
            <div className="relative py-2 -mx-6 flex items-center">
              <div className="w-5 h-8 rounded-r-full bg-[#030308] border border-white/10 border-l-0" />
              <div className="flex-1 border-t-2 border-dashed border-white/20 mx-2" />
              <div className="w-5 h-8 rounded-l-full bg-[#030308] border border-white/10 border-r-0" />
            </div>

            {/* Ticket Grid Info */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Puerta</span>
                  <span className="text-sm font-bold text-white font-mono-code">{activeFlight.gate || '--'}</span>
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Asiento</span>
                  <span className="text-sm font-bold text-amber-400 font-mono-code">{activeFlight.seat || '--'}</span>
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Embarque</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono-code">{activeFlight.boardingTime || '--'}</span>
                </div>
              </div>

              {/* Big High-Contrast QR Code for Scanner Turnstiles */}
              <div className="bg-white p-4 rounded-3xl shadow-2xl flex flex-col items-center justify-center text-center">
                <QRCodeSVG
                  value={activeFlight.qrPayload || `FLIGHT-${activeFlight.flightNumber || ''}-${activeFlight.pnrCode || ''}`}
                  size={180}
                  level="H"
                />
                <span className="text-[10px] font-mono-code text-slate-700 font-bold mt-2 uppercase tracking-wider">
                  {activeFlight.passengerName || '--'} • {activeFlight.flightNumber || '--'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT FLIGHT MODAL */}
      {editingFlight && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0e111a] border border-white/20 rounded-3xl shadow-2xl max-w-2xl w-full p-6 my-8 space-y-5 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Editar Vuelo</h3>
                  <p className="text-xs text-slate-400 font-mono-code">{editingFlight.flightNumber} • {editingFlight.airline}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingFlight(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFlightEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Título del Tramo</label>
                  <input
                    type="text"
                    value={editingFlight.legTitle || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, legTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. PRIMER VUELO"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Aerolínea</label>
                  <input
                    type="text"
                    value={editingFlight.airline || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, airline: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. SWISS / IBERIA"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nº de Vuelo</label>
                  <input
                    type="text"
                    value={editingFlight.flightNumber || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, flightNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. LX93"
                  />
                </div>
              </div>

              {/* Origin & Destination Grid */}
              <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-[10px] font-mono-code text-blue-400 uppercase font-bold block">Ruta & Aeropuertos</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">IATA Origen</label>
                    <input
                      type="text"
                      value={editingFlight.originIata || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, originIata: e.target.value.toUpperCase() })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Origen</label>
                    <input
                      type="text"
                      value={editingFlight.originCity || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, originCity: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Fecha Salida</label>
                    <input
                      type="text"
                      value={editingFlight.departureDate || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, departureDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Salida</label>
                    <input
                      type="text"
                      value={editingFlight.departureTime || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, departureTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-emerald-300 font-mono-code"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">IATA Destino</label>
                    <input
                      type="text"
                      value={editingFlight.destinationIata || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, destinationIata: e.target.value.toUpperCase() })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Destino</label>
                    <input
                      type="text"
                      value={editingFlight.destinationCity || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, destinationCity: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Fecha Llegada</label>
                    <input
                      type="text"
                      value={editingFlight.arrivalDate || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, arrivalDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Llegada</label>
                    <input
                      type="text"
                      value={editingFlight.arrivalTime || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, arrivalTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-blue-300 font-mono-code"
                    />
                  </div>
                </div>
              </div>

              {/* Boarding Details: Seat, Gate, Terminal, Boarding Time */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Asiento</label>
                  <input
                    type="text"
                    value={editingFlight.seat || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, seat: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-amber-400 font-mono-code"
                    placeholder="Ej. 14A"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Embarque</label>
                  <input
                    type="text"
                    value={editingFlight.boardingTime || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, boardingTime: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-emerald-400 font-mono-code"
                    placeholder="Ej. 12:45"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Puerta / Gate</label>
                  <input
                    type="text"
                    value={editingFlight.gate || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, gate: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. B22"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Terminal</label>
                  <input
                    type="text"
                    value={editingFlight.terminal || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, terminal: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. T1"
                  />
                </div>
              </div>

              {/* Codes & Passenger */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Código PNR</label>
                  <input
                    type="text"
                    value={editingFlight.pnrCode || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, pnrCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-indigo-300 font-mono-code"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nº E-Ticket</label>
                  <input
                    type="text"
                    value={editingFlight.eticketNumber || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, eticketNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-300 font-mono-code"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nombre Pasajero</label>
                  <input
                    type="text"
                    value={editingFlight.passengerName || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, passengerName: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white uppercase font-mono-code"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingFlight(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-blue-600/25"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULLSCREEN QR MODAL */}
      {showQrModal && (
        <div
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white p-8 rounded-3xl text-center shadow-2xl max-w-sm w-full space-y-4"
          >
            <div className="flex items-center justify-between text-slate-800 border-b pb-2">
              <span className="text-xs font-mono-code font-bold uppercase tracking-wider">{activeFlight.airline}</span>
              <span className="text-xs font-bold font-mono-code text-blue-600">{activeFlight.flightNumber}</span>
            </div>

            <div className="py-2 flex justify-center">
              <QRCodeSVG
                value={activeFlight.qrPayload || `FLIGHT|${activeFlight.flightNumber}|${activeFlight.pnrCode}`}
                size={220}
                level="H"
              />
            </div>

            <div className="text-slate-800 text-xs font-mono-code space-y-1">
              <div className="font-bold text-sm">{activeFlight.passengerName}</div>
              <div>{activeFlight.originIata} ➔ {activeFlight.destinationIata}</div>
              <div className="text-slate-500">Asiento: {activeFlight.seat} • Puerta: {activeFlight.gate || '--'}</div>
              <div className="text-emerald-700 font-bold">Embarque: {activeFlight.boardingTime}</div>
            </div>

            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              Cerrar Código QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
