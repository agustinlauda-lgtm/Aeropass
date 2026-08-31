import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  MapPin,
  Calendar,
  Ship,
  Plane,
  Car,
  Home,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Info,
  Compass,
  Volume2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Camera,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  MoveUp,
  MoveDown,
  X,
  Check,
  GripVertical,
} from 'lucide-react';
import { Destination, Attraction } from '../types/trip';
import { PhotoPickerModal } from './PhotoPickerModal';
import { CountryFlagBadge } from './CountryFlagBadge';
import { WeatherWidget } from './WeatherWidget';

interface DestinationCardViewProps {
  destinations: Destination[];
  activeDestinationId: string;
  onSelectDestination: (id: string) => void;
  onToggleAttractionVisited: (destId: string, attrId: string) => void;
  onOpenAddDestination: () => void;
  onOpenAddAttraction: (destId: string) => void;
  onChangeDestinationPhoto?: (destId: string, newPhotoUrl: string) => void;
  onChangeAttractionPhoto?: (destId: string, attrId: string, newPhotoUrl: string) => void;
  onMoveDestination?: (destId: string, direction: 'up' | 'down') => void;
  onReorderDestinations?: (newDestinations: Destination[]) => void;
}

export const DestinationCardView: React.FC<DestinationCardViewProps> = ({
  destinations,
  activeDestinationId,
  onSelectDestination,
  onToggleAttractionVisited,
  onOpenAddDestination,
  onOpenAddAttraction,
  onChangeDestinationPhoto,
  onChangeAttractionPhoto,
  onMoveDestination,
  onReorderDestinations,
}) => {
  const [selectedAttraction, setSelectedAttraction] = useState<Attraction | null>(null);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState<boolean>(false);
  const [isAttractionPhotoModalOpen, setIsAttractionPhotoModalOpen] = useState<boolean>(false);
  const [isReorderModalOpen, setIsReorderModalOpen] = useState<boolean>(false);

  const activeIndex = destinations.findIndex((d) => d.id === activeDestinationId);
  const activeDest = destinations[activeIndex !== -1 ? activeIndex : 0] || destinations[0];

  const handleToggleVisited = (attr: Attraction) => {
    if (!activeDest) return;
    const willBeVisited = !attr.visited;
    onToggleAttractionVisited(activeDest.id, attr.id);

    if (willBeVisited) {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#38bdf8', '#818cf8', '#34d399'],
      });
    }

    if (selectedAttraction && selectedAttraction.id === attr.id) {
      setSelectedAttraction({ ...selectedAttraction, visited: willBeVisited });
    }
  };

  if (!activeDest) return null;

  const currentDestIndex = destinations.findIndex((d) => d.id === activeDest.id);
  const isFirst = currentDestIndex === 0;
  const isLast = currentDestIndex === destinations.length - 1;

  const visitedCount = activeDest.attractions.filter((a) => a.visited).length;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Top Destination Selector Bar & Reordering Controls */}
      <div className="w-full max-w-xl flex flex-col gap-2.5 mb-5 px-2">
        <div className="flex items-center justify-between gap-2">
          {/* Scrollable Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-1">
            {destinations.map((dest, index) => {
              const isSelected = dest.id === activeDest.id;
              return (
                <button
                  key={dest.id}
                  id={`btn-dest-tab-${dest.id}`}
                  onClick={() => onSelectDestination(dest.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap backdrop-blur-md ${
                    isSelected
                      ? 'bg-blue-600 text-white border border-blue-400/50 shadow-lg shadow-blue-500/25 scale-102'
                      : 'bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white/20 text-[10px] flex items-center justify-center font-mono-code font-bold">
                    {index + 1}
                  </span>
                  <CountryFlagBadge country={dest.countryName || dest.countryFlag} size="xs" />
                  <span>{dest.cityName}</span>
                </button>
              );
            })}

            <button
              id="btn-add-destination-trigger"
              onClick={onOpenAddDestination}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 border border-dashed border-white/20 transition-all whitespace-nowrap backdrop-blur-md"
            >
              + Nuevo Destino
            </button>
          </div>

          {/* Quick Reorder Trigger */}
          <button
            onClick={() => setIsReorderModalOpen(true)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1 shrink-0 backdrop-blur-md"
            title="Cambiar el orden de los destinos"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Reordenar</span>
          </button>
        </div>

        {/* Action sub-bar: Destination Position & Quick Actions */}
        <div className="flex items-center justify-between text-xs px-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-mono-code font-bold">
              DESTINO {currentDestIndex + 1} DE {destinations.length}
            </span>
            <span className="text-slate-400 text-[11px] hidden sm:inline font-mono-code">
              {visitedCount}/{activeDest.attractions.length} Lugares recorridos
            </span>
          </div>

          {/* Quick Move Up/Down on Active Destination */}
          {onMoveDestination && destinations.length > 1 && (
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
              <span className="text-[10px] text-slate-400 px-1 font-mono-code">Orden:</span>
              <button
                onClick={() => onMoveDestination(activeDest.id, 'up')}
                disabled={isFirst}
                className="p-1 rounded-lg bg-white/10 hover:bg-amber-600/30 text-amber-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-all"
                title="Mover antes en el itinerario"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => onMoveDestination(activeDest.id, 'down')}
                disabled={isLast}
                className="p-1 rounded-lg bg-white/10 hover:bg-amber-600/30 text-amber-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-all"
                title="Mover después en el itinerario"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Destination Card Container */}
      <div className="w-full max-w-md glass rounded-3xl overflow-hidden shadow-2xl relative">
        
        {/* 1. HERO HEADER WITH IMPACTFUL SKYLINE PHOTO */}
        <div className="relative h-72 md:h-80 w-full overflow-hidden group">
          <img
            src={activeDest.heroImage}
            alt={activeDest.cityName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
          />

          {/* Dark gradient fade for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#030308] via-black/45 to-black/30" />

          {/* Change Photo Button (Quick floating control) */}
          <button
            onClick={() => setIsPhotoModalOpen(true)}
            className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-amber-600 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-lg transition-all"
            title="Elegir o cambiar foto de este destino"
          >
            <Camera className="w-3.5 h-3.5 text-amber-300" />
            <span>Cambiar Foto</span>
          </button>

          {/* Destination Order Badge on Photo */}
          <div className="absolute top-4 left-4 z-20 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono-code font-bold flex items-center gap-1">
            <span className="text-amber-400">#{currentDestIndex + 1}</span>
            <span className="uppercase text-slate-300">
              {activeDest.cityName.toUpperCase().includes('CRUCERO')
                ? 'CRUCERO'
                : activeDest.countryName}
            </span>
          </div>

          {/* Centered Typography: ROMA / Country Flags / Dates */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 mt-4 pointer-events-none">
            <h1 className="text-5xl md:text-6xl font-black text-white tracking-widest font-display drop-shadow-lg uppercase">
              {activeDest.cityName}
            </h1>

            {/* Small Flag(s) directly under the city name with asymmetric curved corners (bottom-left & top-right) */}
            <div className="mt-2.5 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 shadow-md">
              <CountryFlagBadge
                country={
                  activeDest.cityName.toUpperCase().includes('CRUCERO')
                    ? 'Croacia, Montenegro, Grecia e Italia'
                    : activeDest.countryName || activeDest.countryFlag
                }
                size="sm"
              />
              {!activeDest.cityName.toUpperCase().includes('CRUCERO') &&
                !activeDest.countryName?.includes(',') &&
                !activeDest.countryFlag?.includes('🇭🇷') && (
                  <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-slate-200">
                    {activeDest.countryName}
                  </span>
                )}
            </div>

            <p className="text-xs sm:text-sm font-medium text-slate-200 tracking-wide mt-2 drop-shadow">
              {activeDest.stayDates}
            </p>
          </div>
        </div>

        {/* 2. SECTION: DETALLES DEL VIAJE */}
        <div className="p-6 pt-2">
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-sm">
            <h2 className="text-xs font-mono-code font-bold tracking-[0.25em] text-slate-300 uppercase mb-4">
              DETALLES DEL VIAJE
            </h2>

            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              {/* Row 1: Llegada & Partida */}
              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  LLEGADA
                </span>
                <div className="text-sm md:text-base font-bold text-white tracking-tight">
                  {activeDest.arrival.dateTime}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  PARTIDA
                </span>
                <div className="text-sm md:text-base font-bold text-white tracking-tight">
                  {activeDest.departure.dateTime}
                </div>
              </div>

              {/* Row 2: Medio Llegada & Medio Partida */}
              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  MEDIO
                </span>
                <div className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-1.5">
                  {activeDest.arrival.transportType.includes('CRUCERO') ? (
                    <Ship className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  ) : (
                    <Plane className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  )}
                  <span className="truncate">{activeDest.arrival.transportType}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  MEDIO
                </span>
                <div className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-1.5">
                  {activeDest.departure.transportType.includes('AVIÓN') ? (
                    <Plane className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  ) : (
                    <Ship className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <span className="truncate">{activeDest.departure.transportType}</span>
                </div>
              </div>

              {/* Row 3: Hospedaje & Auto */}
              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  HOSPEDAJE
                </span>
                <div className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate" title={activeDest.lodging.name}>
                    {activeDest.lodging.name}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-mono-code tracking-widest text-slate-400 block mb-0.5 uppercase">
                  AUTO
                </span>
                <div className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className={activeDest.hasCar ? 'text-emerald-400 font-extrabold' : 'text-slate-400'}>
                    {activeDest.hasCar ? 'SÍ' : 'NO'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2.5. SECTION: CLIMA EN TIEMPO REAL */}
        <div className="p-6 pt-0">
          <WeatherWidget
            destination={activeDest}
            showForecast={true}
            className="border-white/10"
          />
        </div>

        {/* 3. ATTRACTIONS GRID (Cuadrícula de lugares a recorrer) */}
        <div className="p-6 pt-0">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-mono-code font-bold tracking-widest text-slate-300 uppercase">
              LUGARES A RECORRER ({activeDest.attractions.length})
            </h3>
            <button
              onClick={() => onOpenAddAttraction(activeDest.id)}
              className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar</span>
            </button>
          </div>

          {/* 2x2 Responsive Photography Card Grid */}
          <div className="grid grid-cols-2 gap-3">
            {activeDest.attractions.map((attr) => (
              <div
                key={attr.id}
                id={`card-attraction-${attr.id}`}
                onClick={() => setSelectedAttraction(attr)}
                className="group relative h-28 sm:h-32 rounded-2xl overflow-hidden border border-white/10 hover:border-white/30 transition-all cursor-pointer shadow-md"
              >
                {/* Background Photography */}
                <img
                  src={attr.image}
                  alt={attr.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />

                {/* Dark Vignette Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                {/* Top Visited Checkmark Badge */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleVisited(attr);
                  }}
                  className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-black/50 backdrop-blur-md text-white hover:scale-110 transition-transform border border-white/10"
                  title={attr.visited ? 'Marcar como pendiente' : 'Marcar como visitado'}
                >
                  {attr.visited ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 hover:text-white" />
                  )}
                </button>

                {/* Bottom Title Overlay */}
                <div className="absolute bottom-2 right-2.5 left-2.5 z-10 text-right">
                  <span className="text-[11px] sm:text-xs font-bold text-white tracking-wider uppercase font-mono-code drop-shadow-md">
                    {attr.name}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Footer Status Quick Bar */}
          <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono-code text-slate-400 uppercase tracking-wider">
            <span className="truncate">{activeDest.arrival.transportType}</span>
            <span className="text-slate-200 font-bold">{activeDest.cityName}</span>
            <span className="truncate">{activeDest.departure.transportType}</span>
          </div>
        </div>
      </div>

      {/* Attraction Details Interactive Modal */}
      {selectedAttraction && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass bg-[#0a0a14]/90 border border-white/15 rounded-3xl overflow-hidden max-w-md w-full shadow-2xl relative">
            {/* Header Image */}
            <div className="relative h-44 w-full">
              <img
                src={selectedAttraction.image}
                alt={selectedAttraction.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a14] via-transparent to-black/40" />

              <div className="absolute top-3 left-3 flex items-center gap-2">
                <button
                  onClick={() => setIsAttractionPhotoModalOpen(true)}
                  className="px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur-md bg-black/60 hover:bg-amber-600/80 text-slate-200 hover:text-white border border-white/20 flex items-center gap-1.5 transition-all"
                  title="Cambiar foto o buscar en Google"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Foto</span>
                </button>
              </div>

              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  onClick={() => handleToggleVisited(selectedAttraction)}
                  className={`px-3 py-1 rounded-full text-xs font-medium backdrop-blur-md flex items-center gap-1.5 ${
                    selectedAttraction.visited
                      ? 'bg-emerald-500/80 text-white'
                      : 'bg-black/60 text-slate-200 border border-white/20'
                  }`}
                >
                  {selectedAttraction.visited ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                  <span>{selectedAttraction.visited ? 'Visitado' : 'Pendiente'}</span>
                </button>
              </div>

              <div className="absolute bottom-3 left-4 right-4">
                <h3 className="text-xl font-bold text-white font-mono-code uppercase">
                  {selectedAttraction.name}
                </h3>
                <p className="text-xs text-slate-300">{activeDest.cityName}, {activeDest.countryName}</p>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-5 space-y-4 text-xs">
              {selectedAttraction.locationAddress && (
                <div className="flex items-start gap-2.5 text-slate-300">
                  <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>{selectedAttraction.locationAddress}</span>
                </div>
              )}

              {selectedAttraction.recommendedDuration && (
                <div className="flex items-center gap-2.5 text-slate-300">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Tiempo estimado: {selectedAttraction.recommendedDuration}</span>
                </div>
              )}

              {selectedAttraction.notes && (
                <div className="bg-white/5 p-3 rounded-2xl border border-white/10 text-slate-300 backdrop-blur-md">
                  <span className="text-[10px] font-mono-code text-slate-400 uppercase block mb-1">Información y Reserva:</span>
                  <p>{selectedAttraction.notes}</p>
                </div>
              )}

              {selectedAttraction.audioGuideTip && (
                <div className="bg-blue-500/10 p-3 rounded-2xl border border-blue-400/20 text-blue-200 flex items-start gap-2 backdrop-blur-md">
                  <Volume2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-mono-code text-blue-400 uppercase block font-bold">Consejo de Viaje:</span>
                    <p>{selectedAttraction.audioGuideTip}</p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  onClick={() => setSelectedAttraction(null)}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors border border-white/10"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Picker Modal for Destination */}
      {isPhotoModalOpen && (
        <PhotoPickerModal
          isOpen={isPhotoModalOpen}
          currentPhotoUrl={activeDest.heroImage}
          destinationName={activeDest.cityName}
          countryFlag={activeDest.countryFlag}
          onClose={() => setIsPhotoModalOpen(false)}
          onSelectPhoto={(newUrl) => {
            if (onChangeDestinationPhoto) {
              onChangeDestinationPhoto(activeDest.id, newUrl);
            }
          }}
        />
      )}

      {/* Photo Picker Modal for Attraction */}
      {isAttractionPhotoModalOpen && selectedAttraction && (
        <PhotoPickerModal
          isOpen={isAttractionPhotoModalOpen}
          currentPhotoUrl={selectedAttraction.image}
          destinationName={selectedAttraction.name}
          countryFlag="📸"
          onClose={() => setIsAttractionPhotoModalOpen(false)}
          onSelectPhoto={(newUrl) => {
            setSelectedAttraction({ ...selectedAttraction, image: newUrl });
            if (onChangeAttractionPhoto) {
              onChangeAttractionPhoto(activeDest.id, selectedAttraction.id, newUrl);
            }
            setIsAttractionPhotoModalOpen(false);
          }}
        />
      )}

      {/* Reorder Destinations Modal */}
      {isReorderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass bg-[#0a0a14]/95 border border-white/15 rounded-3xl max-w-md w-full p-5 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <ArrowUpDown className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-bold text-white font-display">
                    Organizar Orden de Destinos
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Mueve los destinos hacia arriba o abajo según la secuencia que desees.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsReorderModalOpen(false)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {destinations.map((dest, index) => {
                const isItemFirst = index === 0;
                const isItemLast = index === destinations.length - 1;
                return (
                  <div
                    key={dest.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 font-mono-code font-bold text-xs flex items-center justify-center">
                        {index + 1}
                      </span>
                      <img
                        src={dest.heroImage}
                        alt={dest.cityName}
                        className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span>{dest.countryFlag}</span>
                          <span className="text-xs font-bold text-white uppercase font-display">
                            {dest.cityName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono-code">
                          {dest.stayDates}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onMoveDestination && onMoveDestination(dest.id, 'up')}
                        disabled={isItemFirst}
                        className="p-2 rounded-xl bg-white/10 hover:bg-amber-600/40 text-slate-300 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all"
                        title="Subir"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onMoveDestination && onMoveDestination(dest.id, 'down')}
                        disabled={isItemLast}
                        className="p-2 rounded-xl bg-white/10 hover:bg-amber-600/40 text-slate-300 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all"
                        title="Bajar"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex justify-end">
              <button
                onClick={() => setIsReorderModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg shadow-amber-600/30 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Listo / Aceptar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
