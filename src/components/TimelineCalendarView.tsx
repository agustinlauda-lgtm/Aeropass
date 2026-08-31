import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Plane,
  Home,
  Ship,
  MapPin,
  CheckCircle2,
  Plus,
  Clock,
  Car,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { Flight, Destination, DocumentPass, ItineraryActivity } from '../types/trip';
import { generateAutoItinerary } from '../utils/itineraryGenerator';

interface TimelineCalendarViewProps {
  itinerary: ItineraryActivity[];
  flights?: Flight[];
  destinations?: Destination[];
  documents?: DocumentPass[];
  onToggleActivity: (id: string) => void;
  onOpenAddActivity: () => void;
  onNavigateToDestination?: (destId: string) => void;
  onSelectFlight?: (flightId: string) => void;
  onSyncItinerary?: (synced: ItineraryActivity[]) => void;
}

export const TimelineCalendarView: React.FC<TimelineCalendarViewProps> = ({
  itinerary,
  flights = [],
  destinations = [],
  documents = [],
  onToggleActivity,
  onOpenAddActivity,
  onNavigateToDestination,
  onSelectFlight,
  onSyncItinerary,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | 'all'>('all');
  const [isSyncing, setIsSyncing] = useState(false);

  // Map of completed activity IDs
  const completedMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    itinerary.forEach((item) => {
      map[item.id] = item.completed;
    });
    return map;
  }, [itinerary]);

  // Dynamically generated unified chronological itinerary
  const displayItems = useMemo(() => {
    // If flights or destinations are present, generate dynamic unified timeline
    if (flights.length > 0 || destinations.length > 0) {
      return generateAutoItinerary(flights, destinations, documents, itinerary, completedMap);
    }
    return itinerary;
  }, [flights, destinations, documents, itinerary, completedMap]);

  // Extract unique day numbers
  const uniqueDays = useMemo(() => {
    return Array.from(new Set<number>(displayItems.map((i) => Number(i.dayIndex)))).sort((a: number, b: number) => a - b);
  }, [displayItems]);

  const filteredItems = useMemo(() => {
    return displayItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedDayIndex !== 'all' && item.dayIndex !== selectedDayIndex) return false;
      return true;
    });
  }, [displayItems, selectedCategory, selectedDayIndex]);

  const handleManualSync = () => {
    setIsSyncing(true);
    const autoSynced = generateAutoItinerary(flights, destinations, documents, itinerary, completedMap);
    if (onSyncItinerary) {
      onSyncItinerary(autoSynced);
    }
    setTimeout(() => setIsSyncing(false), 600);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'flight':
        return <Plane className="w-4 h-4 text-blue-400" />;
      case 'stay':
        return <Home className="w-4 h-4 text-amber-400" />;
      case 'cruise':
        return <Ship className="w-4 h-4 text-cyan-400" />;
      case 'transport':
        return <Car className="w-4 h-4 text-emerald-400" />;
      default:
        return <MapPin className="w-4 h-4 text-purple-400" />;
    }
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'flight':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'stay':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'cruise':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
      case 'transport':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    }
  };

  // Helper to extract flight ID if item is flight
  const getFlightIdFromItem = (item: ItineraryActivity): string | null => {
    if (item.category !== 'flight') return null;
    const match = item.id.match(/itin-flight-(.+)/) || item.id.match(/itin-fl-(.+)/);
    if (match) {
      const rawId = match[1];
      const found = flights.find((f) => f.id === rawId || f.flightNumber.toLowerCase() === rawId.toLowerCase());
      if (found) return found.id;
    }
    // Search by flight number in title
    const foundFlight = flights.find((f) => item.title.includes(f.flightNumber));
    return foundFlight ? foundFlight.id : null;
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Header with Title & Sync Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass p-5 rounded-3xl border border-white/10 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-blue-400" />
              <span>Itinerario Cronológico</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono-code font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>Auto-Sincronizado</span>
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Calculado automáticamente en tiempo real a partir de tus <strong className="text-slate-200">{flights.length} vuelos</strong>, destinos y actividades.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition-all shadow-sm"
            title="Refrescar y sincronizar con la sección de Datos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-400' : ''}`} />
            <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
          </button>

          <button
            id="btn-add-activity-trigger"
            onClick={onOpenAddActivity}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-600/25 border border-blue-400/40"
          >
            <Plus className="w-4 h-4" />
            <span>Actividad</span>
          </button>
        </div>
      </div>

      {/* Filter Chips: Categories & Days */}
      <div className="flex flex-col gap-3">
        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: 'all', label: 'Todo el Viaje' },
            { id: 'flight', label: `✈️ Vuelos (${flights.length})` },
            { id: 'stay', label: '🏨 Alojamientos' },
            { id: 'attraction', label: '📍 Atracciones' },
            { id: 'cruise', label: '🚢 Cruceros' },
            { id: 'transport', label: '🚗 Traslados' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap backdrop-blur-md ${
                selectedCategory === cat.id
                  ? 'bg-blue-600/90 text-white border border-blue-400/50 shadow-md shadow-blue-500/20 font-semibold'
                  : 'bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10 border border-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Day Picker */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedDayIndex('all')}
            className={`px-3 py-1 rounded-xl font-mono-code transition-all backdrop-blur-md ${
              selectedDayIndex === 'all'
                ? 'bg-white/20 text-white font-bold border border-white/25 shadow-sm'
                : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10'
            }`}
          >
            Todos los Días ({displayItems.length} eventos)
          </button>
          {uniqueDays.map((dNum) => {
            const countForDay = displayItems.filter((i) => i.dayIndex === dNum).length;
            return (
              <button
                key={dNum}
                onClick={() => setSelectedDayIndex(dNum)}
                className={`px-3 py-1 rounded-xl font-mono-code whitespace-nowrap transition-all backdrop-blur-md ${
                  selectedDayIndex === dNum
                    ? 'bg-blue-600/90 text-white font-bold border border-blue-400/50 shadow-sm'
                    : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10'
                }`}
              >
                Día {dNum} ({countForDay})
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="relative pl-6 sm:pl-8 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
        {filteredItems.length === 0 ? (
          <div className="glass p-8 rounded-3xl border border-white/10 text-center text-slate-400 text-xs">
            No se encontraron eventos para los filtros seleccionados.
          </div>
        ) : (
          filteredItems.map((item) => {
            const targetFlightId = getFlightIdFromItem(item);

            return (
              <div
                key={item.id}
                className={`relative glass rounded-3xl p-4 sm:p-5 border transition-all ${
                  item.completed
                    ? 'border-white/5 bg-white/[0.02] opacity-65'
                    : 'border-white/10 hover:border-white/25 shadow-xl'
                }`}
              >
                {/* Left Timeline Indicator Node */}
                <button
                  onClick={() => onToggleActivity(item.id)}
                  className={`absolute -left-[30px] sm:-left-[38px] top-5 w-6 h-6 rounded-full flex items-center justify-center border transition-all backdrop-blur-md ${
                    item.completed
                      ? 'bg-emerald-500 border-emerald-400 text-white shadow-sm shadow-emerald-500/30'
                      : 'bg-[#030308] border-white/20 hover:border-blue-400 text-slate-400'
                  }`}
                  title={item.completed ? 'Marcar incompleto' : 'Marcar completado'}
                >
                  {item.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <div className="w-2 h-2 rounded-full bg-slate-500" />}
                </button>

                {/* Event Content */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-code uppercase font-semibold border backdrop-blur-md flex items-center gap-1 ${getCategoryBadgeClass(item.category)}`}>
                        {getCategoryIcon(item.category)}
                        <span>{item.category}</span>
                      </span>
                      <span className="text-[11px] font-mono-code text-slate-400">
                        Día {item.dayIndex} • {item.dateFormatted}
                      </span>
                    </div>

                    <h3 className={`text-sm sm:text-base font-bold ${item.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                      {item.title}
                    </h3>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>

                  {/* Time & Quick Action */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                    <div className="flex items-center gap-1.5 font-mono-code text-xs font-bold text-slate-200 bg-white/10 px-2.5 py-1 rounded-xl border border-white/15 backdrop-blur-md">
                      <Clock className="w-3 h-3 text-blue-400" />
                      <span>{item.time}</span>
                    </div>

                    {/* Quick navigation link for destinations */}
                    {item.destinationId && onNavigateToDestination && (
                      <button
                        onClick={() => onNavigateToDestination(item.destinationId!)}
                        className="text-[11px] text-blue-400 hover:text-blue-300 underline font-medium flex items-center gap-1"
                      >
                        <Compass className="w-3 h-3" />
                        <span>Ver destino</span>
                      </button>
                    )}

                    {/* Quick navigation link for flights */}
                    {targetFlightId && onSelectFlight && (
                      <button
                        onClick={() => onSelectFlight(targetFlightId)}
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 underline font-medium flex items-center gap-1"
                      >
                        <Plane className="w-3 h-3" />
                        <span>Ver vuelo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
