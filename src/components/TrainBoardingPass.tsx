import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Train,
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
  Wifi,
  Zap,
  Coffee,
  Trash2,
  Plus,
  Sparkles,
  Ticket,
  Edit3,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  X,
  Save,
} from 'lucide-react';
import { TrainJourney } from '../types/trip';
import { TrainRouteRealMap } from './TrainRouteRealMap';
import {
  isTrainPast,
  getNextUpcomingTrain,
  getTrainCountdown,
} from '../utils/flightTiming';

interface TrainBoardingPassProps {
  trains: TrainJourney[];
  activeTrainId: string;
  onSelectTrain: (id: string) => void;
  onOpenAddModal: () => void;
  onDeleteTrain?: (id: string) => void;
  onUpdateTrain?: (train: TrainJourney) => void;
  onReorderTrains?: (trains: TrainJourney[]) => void;
}

export const TrainBoardingPass: React.FC<TrainBoardingPassProps> = ({
  trains,
  activeTrainId,
  onSelectTrain,
  onOpenAddModal,
  onDeleteTrain,
  onUpdateTrain,
  onReorderTrains,
}) => {
  const [viewMode, setViewMode] = useState<'landscape' | 'vertical'>('landscape');
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [editingTrain, setEditingTrain] = useState<TrainJourney | null>(null);

  // Live timer tick every 1000ms for continuous real-time countdown evaluation
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeIndex = trains.findIndex((t) => t.id === activeTrainId);
  const activeTrain = (activeIndex >= 0 ? trains[activeIndex] : null) || trains[0];

  const nextUpcomingTrain = getNextUpcomingTrain(trains, currentTime);
  const isCurrentTrainPast = activeTrain ? isTrainPast(activeTrain, currentTime) : false;
  const activeTrainCountdown = activeTrain
    ? getTrainCountdown(activeTrain, currentTime)
    : { days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, isPast: true, formattedText: '--' };

  const handleCopyPnr = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleMoveTrain = (direction: 'left' | 'right') => {
    if (!onReorderTrains || activeIndex === -1) return;
    const targetIndex = direction === 'left' ? activeIndex - 1 : activeIndex + 1;
    if (targetIndex < 0 || targetIndex >= trains.length) return;

    const updated = [...trains];
    const [moved] = updated.splice(activeIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onReorderTrains(updated);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrain) return;
    if (onUpdateTrain) {
      onUpdateTrain(editingTrain);
    }
    setEditingTrain(null);
  };

  if (!activeTrain || trains.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto glass p-10 rounded-3xl border border-white/10 text-center space-y-5 my-8">
        <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/20">
          <Train className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-white font-display">Sección de Trenes Vacía</h3>
          <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            Puedes cargar tus billetes de tren (Frecciarossa, Italo, AVE, Eurostar o Regionales), ordenarlos a tu gusto y editar cualquiera de sus datos en cualquier momento.
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-sm shadow-xl shadow-emerald-500/25 transition-all inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>+ Cargar Primer Billete de Tren</span>
        </button>
      </div>
    );
  }

  // Operator specific styling accents
  const isFrecciarossa = activeTrain.operator.toLowerCase().includes('frecciarossa') || activeTrain.operator.toLowerCase().includes('trenitalia');
  const isItalo = activeTrain.operator.toLowerCase().includes('italo');
  const isAve = activeTrain.operator.toLowerCase().includes('ave') || activeTrain.operator.toLowerCase().includes('renfe');

  const themeGradient = isFrecciarossa
    ? 'from-red-600/20 via-rose-500/10 to-transparent'
    : isItalo
    ? 'from-amber-600/20 via-orange-500/10 to-transparent'
    : isAve
    ? 'from-purple-600/20 via-indigo-500/10 to-transparent'
    : 'from-emerald-600/20 via-teal-500/10 to-transparent';

  const badgeColor = isFrecciarossa
    ? 'bg-red-500/20 text-red-300 border-red-500/40'
    : isItalo
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Top Controls: Train Switcher Tabs & View Modes */}
      <div className="w-full max-w-5xl flex flex-col md:flex-row items-center justify-between gap-4 mb-4 px-2">
        {/* Train Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-2 md:pb-0 scrollbar-none">
          {trains.map((t, idx) => {
            const isSelected = t.id === activeTrain.id;
            const isPast = isTrainPast(t, currentTime);
            const isUpcomingNext = nextUpcomingTrain?.id === t.id;

            return (
              <button
                key={t.id}
                id={`btn-train-tab-${t.id}`}
                onClick={() => onSelectTrain(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-2 backdrop-blur-md relative ${
                  isSelected
                    ? isPast
                      ? 'bg-rose-950/80 text-rose-200 border border-rose-500/50 shadow-md scale-102 ring-1 ring-rose-500/40'
                      : 'bg-emerald-600/90 text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/50 scale-102 ring-1 ring-emerald-400/40'
                    : isPast
                    ? 'bg-white/5 text-slate-500 hover:text-slate-300 hover:bg-white/10 border border-white/5 opacity-65'
                    : isUpcomingNext
                    ? 'bg-emerald-500/15 text-emerald-300 hover:text-white hover:bg-emerald-500/25 border border-emerald-400/50 shadow-sm'
                    : 'bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10 border border-white/10'
                }`}
                title={
                  isPast
                    ? `${t.journeyTitle || t.trainNumber} (${t.departureDate} ${t.departureTime} hs) - Partida Realizada`
                    : isUpcomingNext
                    ? `${t.journeyTitle || t.trainNumber} - Próximo tren en itinerario`
                    : t.journeyTitle || t.trainNumber
                }
              >
                <span className="text-[10px] opacity-60 font-mono-code font-normal">#{idx + 1}</span>
                <Train className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : isUpcomingNext ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>{t.journeyTitle || t.trainNumber}</span>
                <span className="font-mono-code opacity-80 font-normal text-[11px]">
                  ({t.originStationCode}→{t.destinationStationCode})
                </span>
                {isPast && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Pasado
                  </span>
                )}
                {!isPast && isUpcomingNext && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>
            );
          })}

          <button
            id="btn-add-train-trigger"
            onClick={onOpenAddModal}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 border border-dashed border-white/20 transition-all whitespace-nowrap backdrop-blur-md flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Nuevo Tren</span>
          </button>
        </div>

        {/* View Layout Toggle (Horizontal Card vs Mobile Wallet Pass) */}
        <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 self-end md:self-auto backdrop-blur-md">
          <button
            id="btn-toggle-train-landscape"
            onClick={() => setViewMode('landscape')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'landscape'
                ? 'bg-white/15 text-white shadow-sm border border-white/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Billete Panorámico
          </button>
          <button
            id="btn-toggle-train-vertical"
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

      {/* Train Status & Live Countdown Banner */}
      <div className="w-full max-w-5xl px-2 mb-4">
        {isCurrentTrainPast ? (
          <div className="bg-gradient-to-r from-rose-950/60 via-black/50 to-amber-950/40 border border-rose-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs backdrop-blur-xl shadow-lg">
            <div className="flex items-center gap-3 text-rose-200">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">Tramo Ferroviario Completado / Salida Realizada</span>
                  <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                    {activeTrain.departureDate} • {activeTrain.departureTime} hs
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  La hora programada para la salida de este tren ha sido completada.
                </p>
              </div>
            </div>

            {nextUpcomingTrain && nextUpcomingTrain.id !== activeTrain.id && (
              <button
                onClick={() => onSelectTrain(nextUpcomingTrain.id)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold flex items-center justify-center gap-2 text-xs shadow-lg shadow-emerald-500/25 transition-transform active:scale-95 shrink-0"
              >
                <Train className="w-3.5 h-3.5" />
                <span>Mostrar Próximo ({nextUpcomingTrain.originStationCode} ➔ {nextUpcomingTrain.destinationStationCode})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="bg-gradient-to-r from-emerald-950/60 via-black/50 to-teal-950/60 border border-emerald-400/30 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs backdrop-blur-xl shadow-lg">
            <div className="flex items-center gap-3 text-emerald-200">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0">
                <Clock className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <span className="text-[10px] font-mono-code uppercase tracking-wider text-emerald-400 font-bold block">
                  Cuenta Regresiva Para Salida del Tren
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold font-mono-code text-white">
                    {activeTrainCountdown.formattedText}
                  </span>
                  <span className="text-[11px] text-slate-300 font-mono-code">
                    • Salida: {activeTrain.departureDate} a las {activeTrain.departureTime} hs
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono-code font-bold uppercase px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {nextUpcomingTrain?.id === activeTrain.id ? '★ Siguiente Tren en Itinerario' : 'Tren Programado'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Train Header Subtitle and Action Controls */}
      <div className="flex flex-wrap items-center justify-between w-full max-w-5xl px-2 mb-4 gap-2">
        <div className="flex items-center gap-2">
          {/* Reorder Buttons */}
          {trains.length > 1 && onReorderTrains && (
            <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 gap-1">
              <span className="text-[10px] font-mono-code text-slate-400 px-1 uppercase">Mover:</span>
              <button
                onClick={() => handleMoveTrain('left')}
                disabled={activeIndex === 0}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Mover antes / a la izquierda"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleMoveTrain('right')}
                disabled={activeIndex === trains.length - 1}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Mover después / a la derecha"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <span className="text-[11px] font-mono-code text-emerald-400 hidden sm:flex items-center gap-1.5 uppercase font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ferrocarril de Alta Velocidad</span>
          </span>
        </div>

        <div className="text-center">
          <h2 className="text-xs tracking-[0.35em] text-slate-300 font-mono-code uppercase font-semibold">
            {activeTrain.journeyTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Edit Button */}
          <button
            onClick={() => setEditingTrain({ ...activeTrain })}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-200 border border-emerald-500/30 transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            title="Editar los datos de este billete de tren"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar Billete</span>
          </button>

          {/* Delete Button */}
          {onDeleteTrain && (
            <button
              onClick={() => onDeleteTrain(activeTrain.id)}
              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/25 transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              title="Eliminar este billete de tren"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW MODE 1: PANORAMIC / LANDSCAPE RAIL PASS */}
      {viewMode === 'landscape' && (
        <div className="w-full max-w-5xl">
          {/* Main Card Container with Frosted Glass */}
          <div className="relative rounded-3xl overflow-hidden glass shadow-2xl">
            {/* Ambient Lighting Overlay */}
            <div className={`absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] ${themeGradient} pointer-events-none`} />

            {/* Pass Content Grid (Split between main card and tear stub) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 relative min-h-[380px]">
              {/* LEFT & CENTER: MAIN TICKET INFORMATION (8 cols) */}
              <div className="lg:col-span-8 p-6 md:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10 relative">
                {/* Header: Operator Brand, Train No & Status */}
                <div className="flex items-center justify-between pb-6 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-md">
                      <Train className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white tracking-wide font-display">
                          {activeTrain.operator}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold border ${badgeColor}`}>
                          {activeTrain.trainNumber}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono-code">
                        {activeTrain.trainType || 'Alta Velocidad'} • {activeTrain.travelClass}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                      <span className="capitalize">{activeTrain.status === 'scheduled' ? 'Confirmado' : activeTrain.status}</span>
                    </span>
                  </div>
                </div>

                {/* Main Station Codes & Time Display */}
                <div className="py-6 my-auto">
                  <div className="grid grid-cols-7 items-center gap-2 text-center">
                    {/* Origin Station */}
                    <div className="col-span-3 text-left">
                      <span className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white font-mono-code">
                        {activeTrain.originStationCode}
                      </span>
                      <div className="text-lg sm:text-xl font-bold text-emerald-300 mt-1 font-mono-code">
                        {activeTrain.departureTime}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-200 truncate mt-0.5">
                        {activeTrain.originStationName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {activeTrain.originCity}, {activeTrain.originCountry}
                      </div>
                    </div>

                    {/* Transit Icon & Duration Indicator */}
                    <div className="col-span-1 flex flex-col items-center justify-center px-1">
                      <span className="text-[10px] sm:text-xs font-mono-code text-slate-400 whitespace-nowrap mb-1">
                        {activeTrain.duration}
                      </span>
                      <div className="w-full flex items-center relative">
                        <div className="h-0.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />
                        <div className="absolute left-1/2 -translate-x-1/2 p-1.5 rounded-full bg-[#080914] border border-emerald-400/40 text-emerald-400 shadow-md">
                          <Train className="w-3.5 h-3.5 animate-bounce-subtle" />
                        </div>
                      </div>
                      <span className="text-[9px] font-mono-code text-emerald-400 uppercase tracking-widest mt-1">
                        DIRECTO
                      </span>
                    </div>

                    {/* Destination Station */}
                    <div className="col-span-3 text-right">
                      <span className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white font-mono-code">
                        {activeTrain.destinationStationCode}
                      </span>
                      <div className="text-lg sm:text-xl font-bold text-emerald-300 mt-1 font-mono-code">
                        {activeTrain.arrivalTime}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-200 truncate mt-0.5">
                        {activeTrain.destinationStationName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {activeTrain.destinationCity}, {activeTrain.destinationCountry}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Train Specs Grid (Coach, Seat, Platform, PNR, Passenger) */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-5 border-t border-white/10 bg-white/[0.02] -mx-6 md:-mx-8 -mb-6 md:-mb-8 p-6 md:p-8 rounded-b-3xl">
                  {/* Date */}
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      Fecha Viaje
                    </span>
                    <span className="text-xs font-semibold text-slate-200 block truncate">
                      {activeTrain.departureDate}
                    </span>
                  </div>

                  {/* Coach / Carriage */}
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      Coche / Vagón
                    </span>
                    <span className="text-sm font-bold text-white font-mono-code block flex items-center gap-1">
                      <Armchair className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{activeTrain.coach || 'Libre / Sin asignar'}</span>
                    </span>
                  </div>

                  {/* Seat */}
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      Asiento
                    </span>
                    <span className="text-sm font-bold text-amber-300 font-mono-code block">
                      {activeTrain.seat}
                    </span>
                  </div>

                  {/* Platform / Binario */}
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      Andén / Binario
                    </span>
                    <span className="text-sm font-bold text-emerald-400 font-mono-code block">
                      {activeTrain.platform || 'Por Confirmar'}
                    </span>
                  </div>

                  {/* PNR Code with Copy */}
                  <div className="space-y-0.5 col-span-2 sm:col-span-1">
                    <span className="text-[10px] font-mono-code uppercase tracking-wider text-slate-400 block">
                      Código PNR
                    </span>
                    <button
                      onClick={() => handleCopyPnr(activeTrain.pnrCode)}
                      className="inline-flex items-center gap-1 text-xs font-mono-code font-bold text-indigo-300 hover:text-indigo-200 bg-white/5 hover:bg-white/10 px-2 py-1 rounded-lg border border-white/10 transition-colors"
                      title="Copiar código de reserva"
                    >
                      <span>{activeTrain.pnrCode}</span>
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT: BOARDING PASS TEAR STUB (4 cols) */}
              <div className="lg:col-span-4 p-6 md:p-8 flex flex-col justify-between bg-black/40 relative">
                {/* Perforation circles for visual authenticity */}
                <div className="hidden lg:block absolute -left-3 top-0 bottom-0 w-6 pointer-events-none flex flex-col justify-between py-6">
                  {[...Array(9)].map((_, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-[#030308] border border-white/10" />
                  ))}
                </div>

                {/* Stub Top: Passenger & Class */}
                <div className="space-y-3 pb-4 border-b border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono-code uppercase text-slate-400 tracking-wider">
                      TITULAR / PASAJERO
                    </span>
                    <span className="text-[10px] font-mono-code text-emerald-400 font-semibold">
                      TICKET VÁLIDO
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white font-mono-code truncate">
                    {activeTrain.passengerName}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono-code text-slate-300">
                    <span>{activeTrain.operator}</span>
                    <span className="text-emerald-400 font-bold">{activeTrain.trainNumber}</span>
                  </div>
                </div>

                {/* Stub Middle: Big High-Definition QR Code */}
                <div className="py-4 flex flex-col items-center justify-center">
                  <div
                    onClick={() => setShowQrModal(true)}
                    className="p-3 bg-white rounded-2xl shadow-xl hover:scale-105 transition-transform cursor-pointer group relative"
                    title="Click para ampliar código QR"
                  >
                    <QRCodeSVG
                      value={activeTrain.qrPayload || `TRAIN|${activeTrain.trainNumber}|${activeTrain.originStationCode}-${activeTrain.destinationStationCode}|${activeTrain.pnrCode}`}
                      size={140}
                      level="H"
                      includeMargin={false}
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] font-bold backdrop-blur-xs transition-opacity">
                      Ampliar QR
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-code text-slate-400 mt-2">
                    Escanear en torniquetes y revisor
                  </span>
                </div>

                {/* Stub Bottom: Train Services / Amenities */}
                <div className="pt-3 border-t border-white/10">
                  <span className="text-[9px] font-mono-code uppercase tracking-widest text-slate-400 block mb-2">
                    SERVICIOS A BORDO
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeTrain.amenities?.map((amenity, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-slate-300"
                      >
                        {amenity}
                      </span>
                    )) || (
                      <>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1">
                          <Wifi className="w-2.5 h-2.5 text-emerald-400" /> WiFi
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1">
                          <Zap className="w-2.5 h-2.5 text-amber-400" /> 220V + USB
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1">
                          <Coffee className="w-2.5 h-2.5 text-orange-400" /> Bistro
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Real Rail Route Map for the selected train */}
          <div className="mt-5 w-full">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                  <Train className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white font-mono-code uppercase tracking-wider">
                    Mapa de Navegación Ferroviaria en Tiempo Real
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Trayecto en vías de tren con zoom automático entre {activeTrain.originCity} ({activeTrain.originStationCode}) y {activeTrain.destinationCity} ({activeTrain.destinationStationCode})
                  </p>
                </div>
              </div>
            </div>

            <TrainRouteRealMap
              train={activeTrain}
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
            <div className={`p-6 bg-gradient-to-b ${themeGradient} border-b border-white/10 space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                    <Train className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">{activeTrain.operator}</span>
                    <span className="text-[10px] font-mono-code text-slate-400">{activeTrain.trainNumber}</span>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold border ${badgeColor}`}>
                  {activeTrain.travelClass}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-3xl font-extrabold text-white font-mono-code">{activeTrain.originStationCode}</span>
                  <div className="text-base font-bold text-emerald-400 font-mono-code">{activeTrain.departureTime}</div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">{activeTrain.originStationName}</div>
                  <div className="text-[11px] text-slate-400">{activeTrain.originCity}</div>
                </div>

                <div className="flex flex-col items-center px-2">
                  <span className="text-[10px] font-mono-code text-slate-400 mb-1">{activeTrain.duration}</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400" />
                </div>

                <div className="text-right">
                  <span className="text-3xl font-extrabold text-white font-mono-code">{activeTrain.destinationStationCode}</span>
                  <div className="text-base font-bold text-emerald-400 font-mono-code">{activeTrain.arrivalTime}</div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">{activeTrain.destinationStationName}</div>
                  <div className="text-[11px] text-slate-400">{activeTrain.destinationCity}</div>
                </div>
              </div>
            </div>

            {/* Interactive Real Train Route Map Graphic inside pass */}
            <div className="relative h-48 w-full bg-[#070b16] border-b border-white/10 overflow-hidden">
              <TrainRouteRealMap
                train={activeTrain}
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
              {/* Countdown Digits in Vertical Wallet */}
              {!isCurrentTrainPast && (
                <div className="bg-black/50 border border-emerald-400/25 rounded-2xl p-3 text-center">
                  <div className="text-[10px] font-mono-code uppercase tracking-wider text-slate-300 mb-2 flex items-center justify-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>Tiempo para partida • {activeTrain.departureDate} ({activeTrain.departureTime} hs)</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-[#0c1426] border border-emerald-500/30 rounded-xl py-1.5 px-1 shadow-inner">
                      <span className="text-lg font-black text-white font-mono-code block">
                        {String(activeTrainCountdown.days).padStart(2, '0')}
                      </span>
                      <span className="text-[8px] font-bold text-emerald-300 uppercase font-mono-code">DÍAS</span>
                    </div>
                    <div className="bg-[#0c1426] border border-emerald-500/30 rounded-xl py-1.5 px-1 shadow-inner">
                      <span className="text-lg font-black text-emerald-300 font-mono-code block">
                        {String(activeTrainCountdown.hours).padStart(2, '0')}
                      </span>
                      <span className="text-[8px] font-bold text-emerald-300 uppercase font-mono-code">HORAS</span>
                    </div>
                    <div className="bg-[#0c1426] border border-emerald-500/30 rounded-xl py-1.5 px-1 shadow-inner">
                      <span className="text-lg font-black text-emerald-300 font-mono-code block">
                        {String(activeTrainCountdown.minutes).padStart(2, '0')}
                      </span>
                      <span className="text-[8px] font-bold text-emerald-300 uppercase font-mono-code">MINS</span>
                    </div>
                    <div className="bg-[#0c1426] border border-emerald-500/30 rounded-xl py-1.5 px-1 shadow-inner">
                      <span className="text-lg font-black text-emerald-400 font-mono-code block animate-pulse">
                        {String(activeTrainCountdown.seconds).padStart(2, '0')}
                      </span>
                      <span className="text-[8px] font-bold text-emerald-300 uppercase font-mono-code">SEGS</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Coche / Vagón</span>
                  <span className="text-sm font-bold text-white font-mono-code">{activeTrain.coach || 'Libre'}</span>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Asiento</span>
                  <span className="text-sm font-bold text-amber-300 font-mono-code">{activeTrain.seat}</span>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Andén / Binario</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono-code">{activeTrain.platform || 'Por Confirmar'}</span>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
                  <span className="text-[10px] font-mono-code uppercase text-slate-400 block">Código PNR</span>
                  <span className="text-xs font-bold text-indigo-300 font-mono-code">{activeTrain.pnrCode}</span>
                </div>
              </div>

              {/* Big High-Contrast QR Code for Scanner Turnstiles */}
              <div className="bg-white p-4 rounded-3xl shadow-2xl flex flex-col items-center justify-center text-center">
                <QRCodeSVG
                  value={activeTrain.qrPayload || `TRAIN-${activeTrain.trainNumber}-${activeTrain.pnrCode}`}
                  size={180}
                  level="H"
                />
                <span className="text-[10px] font-mono-code text-slate-700 font-bold mt-2 uppercase tracking-wider">
                  {activeTrain.passengerName} • {activeTrain.trainNumber}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT TRAIN MODAL */}
      {editingTrain && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0e111a] border border-white/20 rounded-3xl shadow-2xl max-w-2xl w-full p-6 my-8 space-y-5 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Editar Billete de Tren</h3>
                  <p className="text-xs text-slate-400 font-mono-code">{editingTrain.trainNumber} • {editingTrain.operator}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingTrain(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Título del Trayecto</label>
                  <input
                    type="text"
                    value={editingTrain.journeyTitle}
                    onChange={(e) => setEditingTrain({ ...editingTrain, journeyTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. TREN ALTA VELOCIDAD"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Operador</label>
                  <input
                    type="text"
                    value={editingTrain.operator}
                    onChange={(e) => setEditingTrain({ ...editingTrain, operator: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. Trenitalia Frecciarossa"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Nº de Tren</label>
                  <input
                    type="text"
                    value={editingTrain.trainNumber}
                    onChange={(e) => setEditingTrain({ ...editingTrain, trainNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. FR 9414"
                    required
                  />
                </div>
              </div>

              {/* Stations Grid */}
              <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-[10px] font-mono-code text-emerald-400 uppercase font-bold block">Estaciones y Horarios</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Cód. Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originStationCode}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originStationCode: e.target.value.toUpperCase() })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Estación Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originStationName}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originStationName: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Ciudad Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originCity}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originCity: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Hora Salida</label>
                    <input
                      type="text"
                      value={editingTrain.departureTime}
                      onChange={(e) => setEditingTrain({ ...editingTrain, departureTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-emerald-300 font-mono-code"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Cód. Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationStationCode}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationStationCode: e.target.value.toUpperCase() })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Estación Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationStationName}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationStationName: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Ciudad Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationCity}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationCity: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-code text-slate-400 uppercase">Hora Llegada</label>
                    <input
                      type="text"
                      value={editingTrain.arrivalTime}
                      onChange={(e) => setEditingTrain({ ...editingTrain, arrivalTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-emerald-300 font-mono-code"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Dates & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Fecha Salida</label>
                  <input
                    type="text"
                    value={editingTrain.departureDate}
                    onChange={(e) => setEditingTrain({ ...editingTrain, departureDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. Lunes 21 Septiembre"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Duración de Viaje</label>
                  <input
                    type="text"
                    value={editingTrain.duration}
                    onChange={(e) => setEditingTrain({ ...editingTrain, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. 1h 36m"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Clase / Nivel</label>
                  <input
                    type="text"
                    value={editingTrain.travelClass}
                    onChange={(e) => setEditingTrain({ ...editingTrain, travelClass: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                    placeholder="Ej. Business / Silenzio"
                    required
                  />
                </div>
              </div>

              {/* Seat, Coach, Platform, PNR */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Coche / Vagón (Opcional)</label>
                  <input
                    type="text"
                    value={editingTrain.coach || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, coach: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white font-mono-code"
                    placeholder="Ej. Coche 04 (o vacío)"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Asiento</label>
                  <input
                    type="text"
                    value={editingTrain.seat}
                    onChange={(e) => setEditingTrain({ ...editingTrain, seat: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-amber-300 font-mono-code"
                    placeholder="Ej. 12A (Ventana)"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Andén / Binario</label>
                  <input
                    type="text"
                    value={editingTrain.platform}
                    onChange={(e) => setEditingTrain({ ...editingTrain, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-emerald-300 font-mono-code"
                    placeholder="Ej. Binario 8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Código PNR</label>
                  <input
                    type="text"
                    value={editingTrain.pnrCode}
                    onChange={(e) => setEditingTrain({ ...editingTrain, pnrCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-indigo-300 font-mono-code"
                    placeholder="Ej. TRN-884920"
                    required
                  />
                </div>
              </div>

              {/* Passenger Name & QR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Nombre Pasajero</label>
                  <input
                    type="text"
                    value={editingTrain.passengerName}
                    onChange={(e) => setEditingTrain({ ...editingTrain, passengerName: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white uppercase"
                    placeholder="Ej. AGUSTIN LAUDA"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-code text-slate-400 uppercase">Contenido del Código QR</label>
                  <input
                    type="text"
                    value={editingTrain.qrPayload || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, qrPayload: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-300 font-mono-code"
                    placeholder="Ej. TRENITALIA|FR9414|ROM-FIR|AGUSTIN..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingTrain(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/25"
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
              <span className="text-xs font-mono-code font-bold uppercase tracking-wider">{activeTrain.operator}</span>
              <span className="text-xs font-bold font-mono-code text-emerald-600">{activeTrain.trainNumber}</span>
            </div>

            <div className="py-2 flex justify-center">
              <QRCodeSVG
                value={activeTrain.qrPayload || `TRAIN-${activeTrain.trainNumber}-${activeTrain.pnrCode}`}
                size={220}
                level="H"
              />
            </div>

            <div className="text-slate-800 text-xs font-mono-code space-y-1">
              <div className="font-bold text-sm">{activeTrain.passengerName}</div>
              <div>{activeTrain.originStationCode} ➔ {activeTrain.destinationStationCode}</div>
              <div className="text-slate-500">{activeTrain.coach ? `Coche: ${activeTrain.coach} • ` : ''}Asiento: {activeTrain.seat}</div>
              <div className="text-emerald-700 font-bold">Andén: {activeTrain.platform}</div>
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
