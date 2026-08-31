import React, { useState, useEffect, useRef } from 'react';
import {
  Plane,
  Train,
  MapPin,
  Calendar,
  KeyRound,
  FileCode,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Check,
  AlertCircle,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  Save,
  X,
  Search,
  ExternalLink,
  ChevronRight,
  Layers,
  Wrench,
  Compass,
  Camera,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Image as ImageIcon,
  Armchair,
  Globe,
  Loader2,
  RefreshCw,
  Share2,
} from 'lucide-react';
import {
  Flight,
  TrainJourney,
  Destination,
  Attraction,
  ItineraryActivity,
  DocumentPass,
} from '../types/trip';
import { WeatherWidget } from './WeatherWidget';
import { CurrencyConverterWidget } from './CurrencyConverterWidget';
import { PhotoPickerModal } from './PhotoPickerModal';
import { CountryFlagBadge } from './CountryFlagBadge';
import { resolveCountryCode, resolveCountryEmoji, resolveCountryFlagList } from '../utils/countryFlags';
import { fetchFirstAttractionPhoto } from '../services/attractionPhotoService';

export type DataCategoryTab = 'flights' | 'trains' | 'destinations' | 'attractions' | 'wallet' | 'jsonBackup' | 'tools';

interface DataManagerViewProps {
  flights: Flight[];
  trains?: TrainJourney[];
  destinations: Destination[];
  documents: DocumentPass[];
  itinerary?: ItineraryActivity[];
  onUpdateFlights: (flights: Flight[]) => void;
  onUpdateTrains?: (trains: TrainJourney[]) => void;
  onUpdateDestinations: (destinations: Destination[]) => void;
  onUpdateDocuments: (documents: DocumentPass[]) => void;
  onUpdateItinerary?: (itinerary: ItineraryActivity[]) => void;
  onExportBackup?: () => void;
  onImportBackup?: () => void;
  onResetData?: () => void;
  onResetAll?: () => void;
  onShowToast?: (msg: string) => void;
  onNavigateToTab?: (tab: string) => void;
  onForceCloudPush?: () => void;
  onPullFromCloud?: () => void;
  onOpenShareTrip?: () => void;
}

export const DataManagerView: React.FC<DataManagerViewProps> = ({
  flights,
  trains = [],
  destinations,
  documents,
  itinerary,
  onUpdateFlights,
  onUpdateTrains,
  onUpdateDestinations,
  onUpdateDocuments,
  onUpdateItinerary,
  onExportBackup,
  onImportBackup,
  onResetData,
  onResetAll,
  onShowToast = (_msg: string) => {},
  onNavigateToTab,
  onForceCloudPush,
  onPullFromCloud,
  onOpenShareTrip,
}) => {
  const notify = (msg: string) => {
    if (typeof onShowToast === 'function') {
      onShowToast(msg);
    }
  };

  const [activeCategory, setActiveCategory] = useState<DataCategoryTab>('flights');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Editing Item States
  const [editingFlight, setEditingFlight] = useState<Flight | null>(null);
  const [isCreatingFlight, setIsCreatingFlight] = useState<boolean>(false);

  const [editingTrain, setEditingTrain] = useState<TrainJourney | null>(null);
  const [isCreatingTrain, setIsCreatingTrain] = useState<boolean>(false);

  const [editingDestination, setEditingDestination] = useState<Destination | null>(null);
  const [isCreatingDestination, setIsCreatingDestination] = useState<boolean>(false);

  const [editingAttraction, setEditingAttraction] = useState<{ destId: string; attraction: Attraction } | null>(null);
  const [isCreatingAttraction, setIsCreatingAttraction] = useState<boolean>(false);
  const [selectedDestForNewAttr, setSelectedDestForNewAttr] = useState<string>(destinations[0]?.id || '');
  const [isFetchingAttrModalPhoto, setIsFetchingAttrModalPhoto] = useState<boolean>(false);
  const [attrModalPhotoStatus, setAttrModalPhotoStatus] = useState<string | null>(null);
  const [fetchingRowPhotoId, setFetchingRowPhotoId] = useState<string | null>(null);
  const lastSearchedModalAttrName = useRef<string>('');

  const [editingDocument, setEditingDocument] = useState<DocumentPass | null>(null);
  const [isCreatingDocument, setIsCreatingDocument] = useState<boolean>(false);

  // Photo Picker Modal State
  const [photoPickerTarget, setPhotoPickerTarget] = useState<{
    mode: 'editingDestination' | 'destinationList' | 'editingAttraction';
    destId?: string;
    currentUrl: string;
    title: string;
    flag?: string;
  } | null>(null);

  // Auto-fetch photo when typing attraction name in the editing modal
  useEffect(() => {
    if (!editingAttraction || !isCreatingAttraction) return;
    const name = editingAttraction.attraction?.name?.trim();
    if (!name || name.length < 2 || name === lastSearchedModalAttrName.current) return;

    const timer = setTimeout(async () => {
      const destCity = destinations.find((d) => d.id === editingAttraction.destId)?.cityName;
      lastSearchedModalAttrName.current = name;
      setIsFetchingAttrModalPhoto(true);
      setAttrModalPhotoStatus('Buscando foto en Google...');
      try {
        const photoUrl = await fetchFirstAttractionPhoto(name, destCity);
        if (photoUrl) {
          setEditingAttraction((prev) =>
            prev
              ? {
                  ...prev,
                  attraction: { ...prev.attraction, image: photoUrl },
                }
              : null
          );
          setAttrModalPhotoStatus('⭐ 1ª foto de Google cargada');
        } else {
          setAttrModalPhotoStatus(null);
        }
      } catch (err) {
        console.error('Error auto-fetching attraction photo:', err);
        setAttrModalPhotoStatus(null);
      } finally {
        setIsFetchingAttrModalPhoto(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [editingAttraction?.attraction?.name, editingAttraction?.destId, isCreatingAttraction, destinations]);

  // JSON Scratchpad State
  const [jsonText, setJsonText] = useState<string>(() => {
    return JSON.stringify(
      {
        flights,
        trains,
        destinations,
        documents,
      },
      null,
      2
    );
  });
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Synchronize JSON scratchpad when tab clicked
  const refreshJsonScratchpad = () => {
    setJsonText(
      JSON.stringify(
        {
          flights,
          trains,
          destinations,
          documents,
        },
        null,
        2
      )
    );
    setJsonError(null);
  };

  // ================= FLIGHT CRUD & REORDER HANDLERS =================
  const handleDeleteFlight = (id: string) => {
    const flightToDelete = flights.find((f) => f.id === id);
    const updated = flights.filter((f) => f.id !== id);
    onUpdateFlights(updated);
    notify(flightToDelete ? `Vuelo ${flightToDelete.flightNumber} (${flightToDelete.legTitle}) eliminado` : 'Vuelo eliminado');
  };

  const handleDuplicateFlight = (flight: Flight) => {
    const duplicated: Flight = {
      ...flight,
      id: `flight-${Date.now()}`,
      legTitle: `${flight.legTitle} (Copia)`,
      flightNumber: `${flight.flightNumber}-B`,
    };
    onUpdateFlights([...flights, duplicated]);
    notify(`Vuelo ${duplicated.flightNumber} duplicado`);
  };

  const handleMoveFlight = (flightId: string, direction: 'up' | 'down') => {
    const index = flights.findIndex((f) => f.id === flightId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === flights.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...flights];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    onUpdateFlights(updated);
    notify(`Vuelo "${moved.legTitle}" reordenado a la posición #${targetIndex + 1}`);
  };

  const handleSaveFlightEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFlight) return;
    const exists = flights.some((f) => f.id === editingFlight.id);
    let updated: Flight[];
    if (exists) {
      updated = flights.map((f) => (f.id === editingFlight.id ? editingFlight : f));
      notify(`Vuelo ${editingFlight.flightNumber} modificado exitosamente`);
    } else {
      updated = [...flights, editingFlight];
      notify(`Vuelo ${editingFlight.flightNumber} creado exitosamente`);
    }
    onUpdateFlights(updated);
    setEditingFlight(null);
    setIsCreatingFlight(false);
  };

  // ================= TRAIN CRUD & REORDER HANDLERS =================
  const handleDeleteTrain = (id: string) => {
    if (!onUpdateTrains) return;
    const trainToDelete = trains.find((t) => t.id === id);
    const updated = trains.filter((t) => t.id !== id);
    onUpdateTrains(updated);
    notify(trainToDelete ? `Tren ${trainToDelete.trainNumber} (${trainToDelete.journeyTitle}) eliminado` : 'Billete de tren eliminado');
  };

  const handleDuplicateTrain = (train: TrainJourney) => {
    if (!onUpdateTrains) return;
    const duplicated: TrainJourney = {
      ...train,
      id: `train-${Date.now()}`,
      journeyTitle: `${train.journeyTitle} (Copia)`,
      trainNumber: `${train.trainNumber}-B`,
      pnrCode: `TRN-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    onUpdateTrains([...trains, duplicated]);
    notify(`Billete ${duplicated.trainNumber} duplicado`);
  };

  const handleMoveTrain = (trainId: string, direction: 'up' | 'down') => {
    if (!onUpdateTrains) return;
    const index = trains.findIndex((t) => t.id === trainId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === trains.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...trains];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    onUpdateTrains(updated);
    notify(`Tren "${moved.journeyTitle}" reordenado a la posición #${targetIndex + 1}`);
  };

  const handleSaveTrainEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrain || !onUpdateTrains) return;
    const exists = trains.some((t) => t.id === editingTrain.id);
    let updated: TrainJourney[];
    if (exists) {
      updated = trains.map((t) => (t.id === editingTrain.id ? editingTrain : t));
      notify(`Tren ${editingTrain.trainNumber} modificado exitosamente`);
    } else {
      updated = [...trains, editingTrain];
      notify(`Tren ${editingTrain.trainNumber} creado exitosamente`);
    }
    onUpdateTrains(updated);
    setEditingTrain(null);
    setIsCreatingTrain(false);
  };

  // ================= DESTINATION CRUD HANDLERS =================
  const handleDeleteDestination = (id: string) => {
    const destToDelete = destinations.find((d) => d.id === id);
    const updated = destinations
      .filter((d) => d.id !== id)
      .map((d, i) => ({ ...d, order: i + 1 }));
    onUpdateDestinations(updated);
    notify(destToDelete ? `Destino ${destToDelete.cityName} eliminado` : 'Destino eliminado');
  };

  const handleDuplicateDestination = (dest: Destination) => {
    const duplicated: Destination = {
      ...dest,
      id: `dest-${Date.now()}`,
      order: destinations.length + 1,
      cityName: `${dest.cityName} 2`,
      attractions: dest.attractions.map((a) => ({ ...a, id: `attr-${Date.now()}-${Math.random()}` })),
    };
    onUpdateDestinations([...destinations, duplicated]);
    notify(`Destino ${duplicated.cityName} duplicado`);
  };

  const handleMoveDestination = (destId: string, direction: 'up' | 'down') => {
    const index = destinations.findIndex((d) => d.id === destId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === destinations.length - 1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const items = [...destinations];
    const [moved] = items.splice(index, 1);
    items.splice(newIndex, 0, moved);

    const reindexed = items.map((d, i) => ({ ...d, order: i + 1 }));
    onUpdateDestinations(reindexed);
    notify(`"${moved.cityName}" reordenado a la posición #${newIndex + 1}`);
  };

  const handleSaveDestinationEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDestination) return;
    const assignedOrder = Number(editingDestination.order) || (destinations.length + 1);
    const targetDest: Destination = {
      ...editingDestination,
      order: assignedOrder,
    };

    const exists = destinations.some((d) => d.id === targetDest.id);
    let list: Destination[];
    if (exists) {
      list = destinations.map((d) => (d.id === targetDest.id ? targetDest : d));
      notify(`Destino ${targetDest.cityName} actualizado (Orden #${targetDest.order})`);
    } else {
      list = [...destinations, targetDest];
      notify(`Destino ${targetDest.cityName} creado (Orden #${targetDest.order})`);
    }

    const sorted = list
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map((d, i) => ({ ...d, order: i + 1 }));

    onUpdateDestinations(sorted);
    setEditingDestination(null);
    setIsCreatingDestination(false);
  };

  // ================= ATTRACTION CRUD HANDLERS =================
  const handleAutoFetchRowAttractionPhoto = async (destId: string, attr: Attraction) => {
    const destCity = destinations.find((d) => d.id === destId)?.cityName;
    setFetchingRowPhotoId(attr.id);
    try {
      const photoUrl = await fetchFirstAttractionPhoto(attr.name, destCity);
      if (photoUrl) {
        const updated = destinations.map((d) => {
          if (d.id === destId) {
            return {
              ...d,
              attractions: d.attractions.map((a) =>
                a.id === attr.id ? { ...a, image: photoUrl } : a
              ),
            };
          }
          return d;
        });
        onUpdateDestinations(updated);
        notify(`Foto de Google actualizada para ${attr.name}`);
      } else {
        notify(`No se encontró foto para ${attr.name}`);
      }
    } catch (err) {
      console.error('Error fetching photo for attraction:', err);
      notify(`Error buscando foto para ${attr.name}`);
    } finally {
      setFetchingRowPhotoId(null);
    }
  };

  const handleAutoFetchModalAttractionPhoto = async () => {
    if (!editingAttraction) return;
    const name = editingAttraction.attraction?.name?.trim();
    if (!name) return;
    const destCity = destinations.find((d) => d.id === editingAttraction.destId)?.cityName;
    setIsFetchingAttrModalPhoto(true);
    setAttrModalPhotoStatus('Buscando foto en Google...');
    try {
      const photoUrl = await fetchFirstAttractionPhoto(name, destCity);
      if (photoUrl) {
        setEditingAttraction((prev) =>
          prev
            ? {
                ...prev,
                attraction: { ...prev.attraction, image: photoUrl },
              }
            : null
        );
        setAttrModalPhotoStatus('⭐ 1ª foto de Google cargada');
      } else {
        notify(`No se encontró foto para ${name}`);
        setAttrModalPhotoStatus(null);
      }
    } catch (err) {
      console.error('Error searching photo:', err);
      setAttrModalPhotoStatus(null);
    } finally {
      setIsFetchingAttrModalPhoto(false);
    }
  };

  const handleDeleteAttraction = (destId: string, attrId: string) => {
    const updated = destinations.map((d) => {
      if (d.id === destId) {
        return {
          ...d,
          attractions: d.attractions.filter((a) => a.id !== attrId),
        };
      }
      return d;
    });
    onUpdateDestinations(updated);
    notify('Atracción eliminada');
  };

  const handleSaveAttractionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttraction) return;

    const { destId, attraction } = editingAttraction;
    const updated = destinations.map((d) => {
      if (d.id === destId) {
        const exists = d.attractions.some((a) => a.id === attraction.id);
        const newAttrs = exists
          ? d.attractions.map((a) => (a.id === attraction.id ? attraction : a))
          : [...d.attractions, attraction];
        return { ...d, attractions: newAttrs };
      }
      return d;
    });

    onUpdateDestinations(updated);
    notify(`Lugar "${attraction.name}" guardado exitosamente`);
    setEditingAttraction(null);
    setIsCreatingAttraction(false);
  };

  // ================= DOCUMENT CRUD HANDLERS =================
  const handleDeleteDocument = (id: string) => {
    const updated = documents.filter((d) => d.id !== id);
    onUpdateDocuments(updated);
    notify('Voucher eliminado');
  };

  const handleSaveDocumentEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDocument) return;
    const exists = documents.some((d) => d.id === editingDocument.id);
    let updated: DocumentPass[];
    if (exists) {
      updated = documents.map((d) => (d.id === editingDocument.id ? editingDocument : d));
      notify('Voucher modificado');
    } else {
      updated = [...documents, editingDocument];
      notify('Voucher creado');
    }
    onUpdateDocuments(updated);
    setEditingDocument(null);
    setIsCreatingDocument(false);
  };

  // ================= JSON SCRATCHPAD HANDLERS =================
  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (parsed.flights && Array.isArray(parsed.flights)) {
        onUpdateFlights(parsed.flights);
      }
      if (parsed.trains && Array.isArray(parsed.trains) && onUpdateTrains) {
        onUpdateTrains(parsed.trains);
      }
      if (parsed.destinations && Array.isArray(parsed.destinations)) {
        onUpdateDestinations(parsed.destinations);
      }
      if (parsed.documents && Array.isArray(parsed.documents)) {
        onUpdateDocuments(parsed.documents);
      }
      if (parsed.itinerary && Array.isArray(parsed.itinerary) && onUpdateItinerary) {
        onUpdateItinerary(parsed.itinerary);
      }
      setJsonError(null);
      notify('¡Todos los datos fueron actualizados desde el editor JSON!');
    } catch (err: any) {
      setJsonError(`Error de sintaxis JSON: ${err.message}`);
    }
  };

  // Count helper
  const allAttractionsCount = destinations.reduce((acc, d) => acc + d.attractions.length, 0);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Top Header Card */}
      <div className="glass p-5 rounded-3xl border border-white/10 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-400/30">
                <Layers className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-white font-display">
                Centro de Carga y Gestión de Datos
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Carga, modifica, ordena o elimina vuelos, trenes, destinos, lugares e itinerarios con sincronización automática e instantánea.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {onOpenShareTrip && (
              <button
                onClick={onOpenShareTrip}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 border border-emerald-400/40 transition-all backdrop-blur-md shadow-lg shadow-emerald-600/30 active:scale-95"
                title="Compartir itinerario por WhatsApp o código QR"
              >
                <Share2 className="w-3.5 h-3.5 text-white" />
                <span>Compartir Viaje</span>
              </button>
            )}
            {onForceCloudPush && (
              <button
                onClick={onForceCloudPush}
                className="px-3 py-2 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 text-xs font-semibold flex items-center gap-1.5 border border-blue-400/40 transition-all backdrop-blur-md shadow-sm"
                title="Subir inmediatamente todos los datos de esta computadora a la nube de Firebase para que los vean los teléfonos"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-300" />
                <span>Subir a Nube</span>
              </button>
            )}
            {onPullFromCloud && (
              <button
                onClick={onPullFromCloud}
                className="px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 text-xs font-semibold flex items-center gap-1.5 border border-purple-400/30 transition-all backdrop-blur-md shadow-sm"
                title="Bajar la versión más reciente desde la nube de Firebase"
              >
                <RotateCcw className="w-3.5 h-3.5 text-purple-300" />
                <span>Recargar Nube</span>
              </button>
            )}
            <button
              onClick={onExportBackup}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition-all backdrop-blur-md"
              title="Descargar copia de seguridad en archivo .json"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Exportar</span>
            </button>
            <button
              onClick={onImportBackup}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition-all backdrop-blur-md"
              title="Cargar archivo JSON"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Importar</span>
            </button>
          </div>
        </div>

        {/* Global Summary Metric Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          <div
            onClick={() => setActiveCategory('flights')}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              activeCategory === 'flights' ? 'bg-blue-500/20 border-blue-400/50 shadow-md' : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-[10px] font-mono-code text-slate-400 uppercase block">Vuelos</span>
            <div className="text-lg font-bold text-blue-300 font-mono-code">{flights.length}</div>
          </div>

          <div
            onClick={() => setActiveCategory('trains')}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              activeCategory === 'trains' ? 'bg-emerald-500/20 border-emerald-400/50 shadow-md' : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-[10px] font-mono-code text-slate-400 uppercase block">Trenes</span>
            <div className="text-lg font-bold text-emerald-300 font-mono-code">{trains.length}</div>
          </div>

          <div
            onClick={() => setActiveCategory('destinations')}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              activeCategory === 'destinations' ? 'bg-amber-500/20 border-amber-400/50 shadow-md' : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-[10px] font-mono-code text-slate-400 uppercase block">Destinos</span>
            <div className="text-lg font-bold text-amber-300 font-mono-code">{destinations.length}</div>
          </div>

          <div
            onClick={() => setActiveCategory('attractions')}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              activeCategory === 'attractions' ? 'bg-purple-500/20 border-purple-400/50 shadow-md' : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-[10px] font-mono-code text-slate-400 uppercase block">Atracciones</span>
            <div className="text-lg font-bold text-purple-300 font-mono-code">{allAttractionsCount}</div>
          </div>

          <div
            onClick={() => setActiveCategory('wallet')}
            className={`p-3 rounded-2xl border transition-all cursor-pointer ${
              activeCategory === 'wallet' ? 'bg-cyan-500/20 border-cyan-400/50 shadow-md' : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <span className="text-[10px] font-mono-code text-slate-400 uppercase block">Pases & QR</span>
            <div className="text-lg font-bold text-cyan-300 font-mono-code">{documents.length}</div>
          </div>
        </div>
      </div>

      {/* Category Navigation Bar (Scrollable on mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
        <button
          onClick={() => setActiveCategory('flights')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'flights'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 border border-blue-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <Plane className="w-4 h-4" />
          <span>Vuelos ({flights.length})</span>
        </button>

        <button
          onClick={() => setActiveCategory('trains')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'trains'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 border border-emerald-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <Train className="w-4 h-4" />
          <span>Trenes ({trains.length})</span>
        </button>

        <button
          onClick={() => setActiveCategory('destinations')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'destinations'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 border border-amber-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Destinos ({destinations.length})</span>
        </button>

        <button
          onClick={() => setActiveCategory('attractions')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'attractions'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25 border border-purple-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Atracciones ({allAttractionsCount})</span>
        </button>

        <button
          onClick={() => setActiveCategory('wallet')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'wallet'
              ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/25 border border-cyan-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Billetera ({documents.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveCategory('jsonBackup');
            refreshJsonScratchpad();
          }}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'jsonBackup'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 border border-indigo-400/50'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <FileCode className="w-4 h-4" />
          <span>Editor JSON</span>
        </button>

        <button
          onClick={() => setActiveCategory('tools')}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap backdrop-blur-md ${
            activeCategory === 'tools'
              ? 'bg-slate-700 text-white shadow-lg border border-slate-500'
              : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Clima & Divisas</span>
        </button>
      </div>

      {/* ================= CATEGORY 1: FLIGHTS ================= */}
      {activeCategory === 'flights' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono-code text-slate-400 uppercase font-semibold">
              Tarjetas de Vuelo Registradas ({flights.length})
            </span>
            <button
              onClick={() => {
                setEditingFlight({
                  id: `flight-${Date.now()}`,
                  legTitle: `TRAMO ${flights.length + 1}`,
                  originIata: 'EZE',
                  originCity: 'Buenos Aires',
                  originCountry: 'Argentina',
                  originAirportName: 'Aeropuerto Intl. Ezeiza',
                  destinationIata: 'FCO',
                  destinationCity: 'Roma',
                  destinationCountry: 'Italia',
                  destinationAirportName: 'Aeropuerto Fiumicino',
                  airline: 'ITA AIRWAYS',
                  flightNumber: 'AZ681',
                  aircraft: 'A350-900',
                  departureTime: '12:45',
                  departureDate: 'Miércoles 23 Sep',
                  arrivalTime: '06:30',
                  arrivalDate: 'Jueves 24 Sep',
                  seat: '14A',
                  gate: '08',
                  terminal: 'T1',
                  boardingGroup: 'GRUPO 1',
                  pnrCode: 'AZTRIP-9948',
                  passengerName: 'AGUSTIN LAUDA',
                  duration: '12h 45m',
                  status: 'scheduled',
                  originCoords: [-34.82, -58.53],
                  destCoords: [41.80, 12.23],
                });
                setIsCreatingFlight(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-blue-600/25 border border-blue-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>Cargar Nuevo Vuelo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {flights.map((flight, idx) => (
              <div
                key={flight.id}
                className="glass p-4 rounded-3xl border border-white/10 hover:border-white/20 transition-all shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  {/* Move Up/Down Controls */}
                  <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                    <button
                      onClick={() => handleMoveFlight(flight.id, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                      title="Mover arriba / antes"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveFlight(flight.id, 'down')}
                      disabled={idx === flights.length - 1}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                      title="Mover abajo / después"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                        {flight.legTitle || `Vuelo #${idx + 1}`}
                      </span>
                      <span className="text-xs font-mono-code font-bold text-white uppercase">
                        {flight.airline} • {flight.flightNumber}
                      </span>
                    </div>

                    {/* Route & Times */}
                    <div className="flex items-center gap-2 text-sm font-bold text-white font-mono-code">
                      <span>{flight.originIata} ({flight.originCity})</span>
                      <span className="text-blue-400">➔</span>
                      <span>{flight.destinationIata} ({flight.destinationCity})</span>
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono-code flex flex-wrap gap-x-4 gap-y-1">
                      <span>Salida: <strong className="text-slate-200">{flight.departureDate} {flight.departureTime}</strong></span>
                      <span>Llegada: <strong className="text-slate-200">{flight.arrivalDate} {flight.arrivalTime}</strong></span>
                      <span>Asiento: <strong className="text-blue-300">{flight.seat || '--'}</strong></span>
                      <span>PNR: <strong className="text-slate-300">{flight.pnrCode || '--'}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Actions: Edit, Duplicate, Delete */}
                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10 shrink-0">
                  <button
                    onClick={() => {
                      setEditingFlight({ ...flight });
                      setIsCreatingFlight(false);
                    }}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-blue-600/30 text-blue-300 hover:text-white border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5"
                    title="Modificar datos del vuelo"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Modificar</span>
                  </button>

                  <button
                    onClick={() => handleDuplicateFlight(flight)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border border-white/15 transition-all text-xs font-medium"
                    title="Duplicar vuelo"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteFlight(flight.id)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-red-600/30 text-red-400 hover:text-red-200 border border-white/15 transition-all text-xs font-medium"
                    title="Eliminar vuelo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= CATEGORY 1.5: TRAINS ================= */}
      {activeCategory === 'trains' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono-code text-slate-400 uppercase font-semibold">
              Billetes de Tren Registrados ({trains.length})
            </span>
            <button
              onClick={() => {
                setEditingTrain({
                  id: `train-${Date.now()}`,
                  journeyTitle: `TRAYECTO EN TREN ${trains.length + 1}`,
                  operator: 'Trenitalia Frecciarossa',
                  trainNumber: 'FR 9414',
                  trainType: 'Alta Velocidad',
                  travelClass: 'Standard',
                  originStationCode: 'ROM',
                  originStationName: 'Roma Termini',
                  originCity: 'Roma',
                  originCountry: 'Italia',
                  destinationStationCode: 'FIR',
                  destinationStationName: 'Firenze Santa Maria Novella',
                  destinationCity: 'Florencia',
                  destinationCountry: 'Italia',
                  departureDate: 'Lunes 21 Sep',
                  departureTime: '09:20',
                  arrivalDate: 'Lunes 21 Sep',
                  arrivalTime: '10:56',
                  duration: '1h 36m',
                  coach: '04',
                  seat: '12A',
                  platform: 'Binario 8',
                  pnrCode: `TRN-${Math.floor(100000 + Math.random() * 900000)}`,
                  ticketNumber: 'TKT-8849204',
                  passengerName: 'AGUSTIN LAUDA',
                  status: 'scheduled',
                  amenities: ['WiFi Alta Velocidad', 'Enchufe 220V + USB', 'Cafetería Bistro'],
                });
                setIsCreatingTrain(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-600/25 border border-emerald-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>+ Cargar Nuevo Billete de Tren</span>
            </button>
          </div>

          {trains.length === 0 ? (
            <div className="glass p-8 rounded-3xl border border-white/10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <Train className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No hay billetes de tren cargados</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Usa el botón superior para agregar tu primer billete de tren y ordenarlo en tu itinerario.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {trains.map((train, idx) => (
                <div
                  key={train.id}
                  className="glass p-4 rounded-3xl border border-white/10 hover:border-white/20 transition-all shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    {/* Move Up/Down Controls */}
                    <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                      <button
                        onClick={() => handleMoveTrain(train.id, 'up')}
                        disabled={idx === 0}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                        title="Mover arriba / antes"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveTrain(train.id, 'down')}
                        disabled={idx === trains.length - 1}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                        title="Mover abajo / después"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                          {train.journeyTitle || `Tren #${idx + 1}`}
                        </span>
                        <span className="text-xs font-mono-code font-bold text-white uppercase">
                          {train.operator} • {train.trainNumber}
                        </span>
                      </div>

                      {/* Route & Times */}
                      <div className="flex items-center gap-2 text-sm font-bold text-white font-mono-code">
                        <span>{train.originStationCode} ({train.originCity})</span>
                        <span className="text-emerald-400">➔</span>
                        <span>{train.destinationStationCode} ({train.destinationCity})</span>
                      </div>

                      <div className="text-[11px] text-slate-400 font-mono-code flex flex-wrap gap-x-4 gap-y-1">
                        <span>Salida: <strong className="text-slate-200">{train.departureDate} {train.departureTime}</strong></span>
                        <span>Llegada: <strong className="text-slate-200">{train.arrivalTime}</strong></span>
                        <span>Coche: <strong className="text-emerald-300">{train.coach}</strong></span>
                        <span>Asiento: <strong className="text-amber-300">{train.seat}</strong></span>
                        <span>Andén: <strong className="text-emerald-400">{train.platform || '--'}</strong></span>
                        <span>PNR: <strong className="text-indigo-300">{train.pnrCode}</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Actions: Edit, Duplicate, Delete */}
                  <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10 shrink-0">
                    <button
                      onClick={() => {
                        setEditingTrain({ ...train });
                        setIsCreatingTrain(false);
                      }}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-emerald-600/30 text-emerald-300 hover:text-white border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5"
                      title="Modificar datos del billete de tren"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modificar</span>
                    </button>

                    <button
                      onClick={() => handleDuplicateTrain(train)}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border border-white/15 transition-all text-xs font-medium"
                      title="Duplicar billete de tren"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteTrain(train.id)}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-red-600/30 text-red-400 hover:text-red-200 border border-white/15 transition-all text-xs font-medium"
                      title="Eliminar billete de tren"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= CATEGORY 2: DESTINATIONS ================= */}
      {activeCategory === 'destinations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono-code text-slate-400 uppercase font-semibold">
              Destinos Turísticos ({destinations.length})
            </span>
            <button
              onClick={() => {
                setEditingDestination({
                  id: `dest-${Date.now()}`,
                  cityName: 'NUEVA CIUDAD',
                  countryName: 'PAÍS',
                  countryCode: 'XX',
                  countryFlag: '🌍',
                  heroImage: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?q=80&w=1200&auto=format&fit=crop',
                  stayDates: 'Fechas de Estadía',
                  arrival: {
                    dateTime: 'Fecha y Hora',
                    transportType: 'TRANSPORTE',
                  },
                  departure: {
                    dateTime: 'Fecha y Hora',
                    transportType: 'TRANSPORTE',
                  },
                  lodging: {
                    name: 'Nombre del Hotel / Alojamiento',
                    address: 'Dirección completa',
                    checkInDate: 'Fecha Check-in',
                    checkInTime: '15:00',
                    checkOutDate: 'Fecha Check-out',
                    checkOutTime: '11:00',
                    confirmationCode: 'CONF-000',
                    hasCarParking: false,
                  },
                  attractions: [],
                  order: destinations.length + 1,
                });
                setIsCreatingDestination(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-amber-600/25 border border-amber-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>Cargar Nuevo Destino</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {destinations.map((dest, idx) => (
              <div
                key={dest.id}
                className="glass p-4 rounded-3xl border border-white/10 hover:border-white/20 transition-all shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                    <button
                      onClick={() => handleMoveDestination(dest.id, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                      title="Mover antes en la ruta"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveDestination(dest.id, 'down')}
                      disabled={idx === destinations.length - 1}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                      title="Mover después en la ruta"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <CountryFlagBadge country={dest.countryName || dest.countryFlag} size="sm" />
                      <span className="text-sm font-bold text-white font-display">
                        {dest.cityName}, {dest.countryName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        Orden #{dest.order || idx + 1}
                      </span>
                    </div>

                    <div className="text-xs text-slate-300">
                      <span>Estadía: <strong>{dest.stayDates}</strong></span>
                      <span className="mx-2">•</span>
                      <span>Hotel: <strong>{dest.lodging.name}</strong></span>
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono-code">
                      <span>{dest.attractions.length} atracciones registradas</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10 shrink-0">
                  <button
                    onClick={() => {
                      setEditingDestination({ ...dest });
                      setIsCreatingDestination(false);
                    }}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-amber-600/30 text-amber-300 hover:text-white border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5"
                    title="Modificar destino"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Modificar</span>
                  </button>

                  <button
                    onClick={() => handleDuplicateDestination(dest)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border border-white/15 transition-all text-xs font-medium"
                    title="Duplicar destino"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteDestination(dest.id)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-red-600/30 text-red-400 hover:text-red-200 border border-white/15 transition-all text-xs font-medium"
                    title="Eliminar destino"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= CATEGORY 3: ATTRACTIONS ================= */}
      {activeCategory === 'attractions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono-code text-slate-400 uppercase font-semibold">
              Lugares a Recorrer ({allAttractionsCount})
            </span>
            <button
              onClick={() => {
                setEditingAttraction({
                  destId: destinations[0]?.id || '',
                  attraction: {
                    id: `attr-${Date.now()}`,
                    name: 'NUEVA ATRACCIÓN',
                    category: 'monument',
                    image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=800&auto=format&fit=crop',
                    recommendedDuration: '2 horas',
                    audioGuideTip: 'Consejo para la visita...',
                    visited: false,
                  },
                });
                setIsCreatingAttraction(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-purple-600/25 border border-purple-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>Cargar Nuevo Lugar</span>
            </button>
          </div>

          <div className="space-y-4">
            {destinations.map((dest) => (
              <div key={dest.id} className="glass p-4 rounded-3xl border border-white/10 space-y-3">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <span className="text-lg">{dest.countryFlag}</span>
                  <h3 className="text-sm font-bold text-white font-display uppercase tracking-wide">
                    {dest.cityName} ({dest.attractions.length})
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dest.attractions.map((attr) => (
                    <div
                      key={attr.id}
                      className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 flex items-center justify-between gap-3 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Attraction thumbnail */}
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-white/15 shrink-0 bg-black/40">
                          <img
                            src={attr.image}
                            alt={attr.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-white truncate uppercase">{attr.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono-code truncate">
                            {attr.recommendedDuration || 'Visita libre'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleAutoFetchRowAttractionPhoto(dest.id, attr)}
                          disabled={fetchingRowPhotoId === attr.id}
                          className="px-2 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 hover:text-white border border-blue-400/30 text-[10px] font-mono-code flex items-center gap-1 transition-all disabled:opacity-40"
                          title="Cargar 1ª foto de Google automáticamente"
                        >
                          {fetchingRowPhotoId === attr.id ? (
                            <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                          ) : (
                            <Globe className="w-3 h-3 text-blue-400" />
                          )}
                          <span className="hidden sm:inline">Google</span>
                        </button>
                        <button
                          onClick={() => {
                            setPhotoPickerTarget({
                              mode: 'editingAttraction',
                              destId: dest.id,
                              currentUrl: attr.image,
                              title: attr.name,
                              flag: '📸',
                            });
                            setEditingAttraction({ destId: dest.id, attraction: { ...attr } });
                          }}
                          className="p-1.5 rounded-lg bg-white/10 text-amber-300 hover:text-white"
                          title="Cambiar foto de atracción"
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingAttraction({ destId: dest.id, attraction: { ...attr } });
                            setIsCreatingAttraction(false);
                          }}
                          className="p-1.5 rounded-lg bg-white/10 text-purple-300 hover:text-white"
                          title="Modificar lugar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteAttraction(dest.id, attr.id)}
                          className="p-1.5 rounded-lg bg-white/10 text-red-400 hover:text-red-200"
                          title="Eliminar lugar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= CATEGORY 4: WALLET / DOCUMENTS ================= */}
      {activeCategory === 'wallet' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono-code text-slate-400 uppercase font-semibold">
              Vouchers y Pases Registrados ({documents.length})
            </span>
            <button
              onClick={() => {
                setEditingDocument({
                  id: `doc-${Date.now()}`,
                  type: 'hotel',
                  title: 'NUEVO VOUCHER',
                  subtitle: 'Hotel / Servicio',
                  confirmationNumber: 'CONF-12345',
                  passengerName: 'AGUSTIN LAUDA',
                  validDates: 'Fechas',
                  qrPayload: 'DOC-12345',
                  accentColor: 'indigo',
                });
                setIsCreatingDocument(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-cyan-600/25 border border-cyan-400/40"
            >
              <Plus className="w-4 h-4" />
              <span>Cargar Nuevo Voucher</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="glass p-4 rounded-3xl border border-white/10 hover:border-white/20 transition-all shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{doc.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 uppercase">
                      {doc.type}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">{doc.subtitle} • Conf: <strong className="font-mono-code text-indigo-300">{doc.confirmationNumber}</strong></div>
                  <div className="text-[10px] text-slate-400 font-mono-code">{doc.passengerName} • {doc.validDates}</div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10 shrink-0">
                  <button
                    onClick={() => {
                      setEditingDocument({ ...doc });
                      setIsCreatingDocument(false);
                    }}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-cyan-600/30 text-cyan-300 hover:text-white border border-white/15 transition-all text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Modificar</span>
                  </button>

                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-red-600/30 text-red-400 hover:text-red-200 border border-white/15 transition-all text-xs font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= CATEGORY 5: JSON BACKUP & SCRATCHPAD ================= */}
      {activeCategory === 'jsonBackup' && (
        <div className="space-y-4">
          <div className="glass p-5 rounded-3xl border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code text-slate-300 uppercase font-bold">
                Editor Directo JSON (Sincronización Total)
              </span>
              <button
                onClick={refreshJsonScratchpad}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono-code"
              >
                Recargar JSON Actual
              </button>
            </div>

            {jsonError && (
              <div className="p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-xs text-red-300">
                {jsonError}
              </div>
            )}

            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full h-80 bg-black/60 border border-white/15 rounded-2xl p-4 font-mono-code text-xs text-emerald-300 focus:outline-none focus:border-emerald-500/50"
            />

            <button
              onClick={handleApplyJson}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Aplicar y Guardar Cambios JSON en Toda la App</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= CATEGORY 6: TOOLS & WEATHER ================= */}
      {activeCategory === 'tools' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <WeatherWidget />
          <CurrencyConverterWidget />
        </div>
      )}

      {/* ================= EDIT / CREATE FLIGHT MODAL ================= */}
      {editingFlight && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0e111a] border border-white/20 rounded-3xl shadow-2xl max-w-2xl w-full p-6 my-8 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white">
                {isCreatingFlight ? 'Cargar Nuevo Vuelo' : 'Modificar Vuelo'}
              </h3>
              <button
                onClick={() => setEditingFlight(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFlightEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Título Tramo</label>
                  <input
                    type="text"
                    value={editingFlight.legTitle || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, legTitle: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    placeholder="Ej. TRAMO 1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Aerolínea</label>
                  <input
                    type="text"
                    value={editingFlight.airline || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, airline: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    placeholder="Ej. IBERIA"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nº Vuelo</label>
                  <input
                    type="text"
                    value={editingFlight.flightNumber || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, flightNumber: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="Ej. IB6844"
                  />
                </div>
              </div>

              <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                <span className="text-[10px] font-mono-code text-blue-400 uppercase font-bold block">Ruta & Horarios</span>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">IATA Origen</label>
                    <input
                      type="text"
                      value={editingFlight.originIata || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, originIata: e.target.value.toUpperCase() })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white font-mono-code"
                      placeholder="EZE"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Origen</label>
                    <input
                      type="text"
                      value={editingFlight.originCity || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, originCity: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Buenos Aires"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Fecha Salida</label>
                    <input
                      type="text"
                      value={editingFlight.departureDate || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, departureDate: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Miércoles 23 Sep"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Salida</label>
                    <input
                      type="text"
                      value={editingFlight.departureTime || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, departureTime: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-emerald-300 font-mono-code"
                      placeholder="12:45"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1 border-t border-white/10">
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">IATA Destino</label>
                    <input
                      type="text"
                      value={editingFlight.destinationIata || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, destinationIata: e.target.value.toUpperCase() })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white font-mono-code"
                      placeholder="MAD"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Destino</label>
                    <input
                      type="text"
                      value={editingFlight.destinationCity || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, destinationCity: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Madrid"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Fecha Llegada</label>
                    <input
                      type="text"
                      value={editingFlight.arrivalDate || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, arrivalDate: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Jueves 24 Sep"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Llegada</label>
                    <input
                      type="text"
                      value={editingFlight.arrivalTime || ''}
                      onChange={(e) => setEditingFlight({ ...editingFlight, arrivalTime: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-blue-300 font-mono-code"
                      placeholder="06:30"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Asiento</label>
                  <input
                    type="text"
                    value={editingFlight.seat || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, seat: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-amber-400 font-mono-code"
                    placeholder="14A"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Embarque</label>
                  <input
                    type="text"
                    value={editingFlight.boardingTime || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, boardingTime: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-emerald-400 font-mono-code"
                    placeholder="11:45"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Puerta</label>
                  <input
                    type="text"
                    value={editingFlight.gate || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, gate: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="08"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Terminal</label>
                  <input
                    type="text"
                    value={editingFlight.terminal || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, terminal: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="T1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">PNR Localizador</label>
                  <input
                    type="text"
                    value={editingFlight.pnrCode || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, pnrCode: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-indigo-300 font-mono-code"
                    placeholder="AZTRIP-9948"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nº E-Ticket</label>
                  <input
                    type="text"
                    value={editingFlight.eticketNumber || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, eticketNumber: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-slate-300 font-mono-code"
                    placeholder="075-1234567890"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Pasajero</label>
                  <input
                    type="text"
                    value={editingFlight.passengerName || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, passengerName: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="LAUDA / AGUSTIN"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Clase</label>
                  <input
                    type="text"
                    value={editingFlight.class || ''}
                    onChange={(e) => setEditingFlight({ ...editingFlight, class: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-slate-300 font-mono-code"
                    placeholder="Turista"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingFlight(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/25 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Vuelo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT / CREATE TRAIN MODAL ================= */}
      {editingTrain && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0e111a] border border-white/20 rounded-3xl shadow-2xl max-w-2xl w-full p-6 my-8 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Train className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  {isCreatingTrain ? 'Cargar Nuevo Billete de Tren' : 'Modificar Billete de Tren'}
                </h3>
              </div>
              <button
                onClick={() => setEditingTrain(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTrainEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Título Trayecto</label>
                  <input
                    type="text"
                    value={editingTrain.journeyTitle || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, journeyTitle: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    placeholder="Ej. TREN ALTA VELOCIDAD"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Operador</label>
                  <input
                    type="text"
                    value={editingTrain.operator || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, operator: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    placeholder="Ej. Trenitalia Frecciarossa"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nº de Tren</label>
                  <input
                    type="text"
                    value={editingTrain.trainNumber || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, trainNumber: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="Ej. FR 9414"
                  />
                </div>
              </div>

              <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                <span className="text-[10px] font-mono-code text-emerald-400 uppercase font-bold block">Estaciones y Horarios</span>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Cód. Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originStationCode || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originStationCode: e.target.value.toUpperCase() })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white font-mono-code"
                      placeholder="ROM"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Estación Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originStationName || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originStationName: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Roma Termini"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Origen</label>
                    <input
                      type="text"
                      value={editingTrain.originCity || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, originCity: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Roma"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Salida</label>
                    <input
                      type="text"
                      value={editingTrain.departureTime || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, departureTime: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-emerald-300 font-mono-code"
                      placeholder="09:20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1 border-t border-white/10">
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Cód. Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationStationCode || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationStationCode: e.target.value.toUpperCase() })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white font-mono-code"
                      placeholder="FIR"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Estación Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationStationName || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationStationName: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Firenze S.M.N."
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Ciudad Destino</label>
                    <input
                      type="text"
                      value={editingTrain.destinationCity || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, destinationCity: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-white"
                      placeholder="Florencia"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Hora Llegada</label>
                    <input
                      type="text"
                      value={editingTrain.arrivalTime || ''}
                      onChange={(e) => setEditingTrain({ ...editingTrain, arrivalTime: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-emerald-300 font-mono-code"
                      placeholder="10:56"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Coche / Vagón</label>
                  <input
                    type="text"
                    value={editingTrain.coach || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, coach: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono-code"
                    placeholder="04"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Asiento</label>
                  <input
                    type="text"
                    value={editingTrain.seat || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, seat: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-amber-300 font-mono-code"
                    placeholder="12A"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Andén / Binario</label>
                  <input
                    type="text"
                    value={editingTrain.platform || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, platform: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-emerald-400 font-mono-code"
                    placeholder="Binario 8"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Código PNR</label>
                  <input
                    type="text"
                    value={editingTrain.pnrCode || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, pnrCode: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-indigo-300 font-mono-code"
                    placeholder="TRN-123456"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Fecha Salida</label>
                  <input
                    type="text"
                    value={editingTrain.departureDate || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, departureDate: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white"
                    placeholder="Lunes 21 Sep"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nombre Pasajero</label>
                  <input
                    type="text"
                    value={editingTrain.passengerName || ''}
                    onChange={(e) => setEditingTrain({ ...editingTrain, passengerName: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-white uppercase"
                    placeholder="AGUSTIN LAUDA"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingTrain(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/25 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Billete de Tren</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT / CREATE DESTINATION MODAL ================= */}
      {editingDestination && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass bg-[#0a0a14]/95 border border-white/15 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative my-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white font-display">
                  {isCreatingDestination ? 'Cargar Nuevo Destino' : 'Modificar Destino Turístico'}
                </h3>
              </div>
              <button
                onClick={() => setEditingDestination(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDestinationEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Nombre de la Ciudad</label>
                  <input
                    type="text"
                    value={editingDestination.cityName || ''}
                    onChange={(e) => setEditingDestination({ ...editingDestination, cityName: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold uppercase"
                    placeholder="Ej. ROMA"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Bandera</label>
                  <input
                    type="text"
                    value={editingDestination.countryFlag || ''}
                    onChange={(e) => setEditingDestination({ ...editingDestination, countryFlag: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-center text-lg text-white"
                    placeholder="🇮🇹"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase">País</label>
                    <span className="text-[9px] font-mono-code text-amber-400">Bandera automática</span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={editingDestination.countryName || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        const flagList = resolveCountryFlagList(val);
                        const detectedEmoji = flagList.map((f) => f.emoji).join(' ');
                        const detectedCode = flagList.map((f) => f.code).join(',');
                        setEditingDestination({
                          ...editingDestination,
                          countryName: val.toUpperCase(),
                          countryCode: detectedCode,
                          countryFlag: detectedEmoji,
                        });
                      }}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase pr-12"
                      placeholder="ESPAÑA, ITALIA, CROACIA, MONTENEGRO..."
                    />
                    <div className="absolute right-2.5 flex items-center">
                      <CountryFlagBadge country={editingDestination.countryName || editingDestination.countryFlag} size="xs" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Fechas de Estadía</label>
                  <input
                    type="text"
                    value={editingDestination.stayDates || ''}
                    onChange={(e) => setEditingDestination({ ...editingDestination, stayDates: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                    placeholder="24-27 septiembre"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Foto Panorámica del Destino</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={editingDestination.heroImage || ''}
                    onChange={(e) => setEditingDestination({ ...editingDestination, heroImage: e.target.value })}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px]"
                    placeholder="https://..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoPickerTarget({
                        mode: 'editingDestination',
                        currentUrl: editingDestination.heroImage,
                        title: editingDestination.cityName,
                        flag: editingDestination.countryFlag,
                      })
                    }
                    className="px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 rounded-xl flex items-center gap-1 shrink-0 font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Galería</span>
                  </button>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 mt-3">
                <span className="text-[10px] font-mono-code text-amber-400 uppercase font-bold block mb-2">
                  Hotel y Alojamiento
                </span>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Nombre del Hotel</label>
                    <input
                      type="text"
                      value={editingDestination.lodging?.name || ''}
                      onChange={(e) =>
                        setEditingDestination({
                          ...editingDestination,
                          lodging: { ...editingDestination.lodging, name: e.target.value.toUpperCase() },
                        })
                      }
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold"
                      placeholder="Ej. GRAND HOTEL"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Dirección Completa</label>
                    <input
                      type="text"
                      value={editingDestination.lodging?.address || ''}
                      onChange={(e) =>
                        setEditingDestination({
                          ...editingDestination,
                          lodging: { ...editingDestination.lodging, address: e.target.value },
                        })
                      }
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                      placeholder="Ej. Via Roma 123"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Check-In</label>
                      <input
                        type="text"
                        value={editingDestination.lodging?.checkInDate || ''}
                        onChange={(e) =>
                          setEditingDestination({
                            ...editingDestination,
                            lodging: { ...editingDestination.lodging, checkInDate: e.target.value },
                          })
                        }
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                        placeholder="Ej. 15:00 hs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Código Reserva</label>
                      <input
                        type="text"
                        value={editingDestination.lodging?.confirmationCode || ''}
                        onChange={(e) =>
                          setEditingDestination({
                            ...editingDestination,
                            lodging: { ...editingDestination.lodging, confirmationCode: e.target.value.toUpperCase() },
                          })
                        }
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-indigo-300 font-mono-code"
                        placeholder="HTL-99882"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingDestination(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-lg shadow-amber-600/25 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Destino</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT / CREATE ATTRACTION MODAL ================= */}
      {editingAttraction && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass bg-[#0a0a14]/95 border border-white/15 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative my-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white font-display">
                  {isCreatingAttraction ? 'Cargar Nuevo Lugar a Recorrer' : 'Modificar Atracción'}
                </h3>
              </div>
              <button
                onClick={() => setEditingAttraction(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAttractionEdit} className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Destino Asignado</label>
                <select
                  value={editingAttraction.destId}
                  onChange={(e) => setEditingAttraction({ ...editingAttraction, destId: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id} className="bg-[#0c0d14] text-white">
                      {d.countryFlag} {d.cityName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Nombre del Lugar</label>
                  {isFetchingAttrModalPhoto && (
                    <span className="text-[10px] text-blue-400 flex items-center gap-1 font-mono-code">
                      <Loader2 className="w-3 h-3 animate-spin" /> Buscando en Google...
                    </span>
                  )}
                  {!isFetchingAttrModalPhoto && attrModalPhotoStatus && (
                    <span className="text-[10px] text-emerald-400 font-mono-code font-bold">
                      {attrModalPhotoStatus}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingAttraction.attraction?.name || ''}
                    onChange={(e) => setEditingAttraction({
                      ...editingAttraction,
                      attraction: { ...editingAttraction.attraction, name: e.target.value.toUpperCase() }
                    })}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold uppercase"
                    placeholder="Ej. COLISEO ROMANO"
                  />
                  <button
                    type="button"
                    onClick={handleAutoFetchModalAttractionPhoto}
                    disabled={isFetchingAttrModalPhoto || !editingAttraction.attraction?.name?.trim()}
                    className="px-3 py-2 rounded-xl bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-400/40 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 disabled:opacity-40"
                    title="Buscar foto en Google"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Google Foto</span>
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-mono-code">
                  ⚡ La primera foto de Google se carga automáticamente al escribir el nombre.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase">Foto de la Atracción</label>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoPickerTarget({
                        mode: 'editingAttraction',
                        destId: editingAttraction.destId,
                        currentUrl: editingAttraction.attraction?.image || '',
                        title: editingAttraction.attraction?.name || 'Atracción',
                        flag: '📸',
                      })
                    }
                    className="text-[10px] text-amber-400 hover:text-amber-300 font-mono-code flex items-center gap-1"
                  >
                    <Camera className="w-3 h-3" /> Elegir de Galería / Subir
                  </button>
                </div>

                {/* Photo Preview */}
                {editingAttraction.attraction?.image && (
                  <div className="relative h-28 rounded-xl overflow-hidden border border-white/15 mb-2 bg-black/40 group">
                    <img
                      src={editingAttraction.attraction.image}
                      alt={editingAttraction.attraction.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-2.5">
                      <span className="text-[11px] font-bold text-white uppercase font-mono-code">
                        {editingAttraction.attraction.name || 'Vista Previa'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPhotoPickerTarget({
                            mode: 'editingAttraction',
                            destId: editingAttraction.destId,
                            currentUrl: editingAttraction.attraction?.image || '',
                            title: editingAttraction.attraction?.name || 'Atracción',
                            flag: '📸',
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-black/70 hover:bg-amber-600 backdrop-blur-md text-[10px] font-bold text-white border border-white/20 transition-all flex items-center gap-1"
                      >
                        <RefreshCw className="w-2.5 h-2.5" />
                        <span>Cambiar</span>
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="url"
                  value={editingAttraction.attraction?.image || ''}
                  onChange={(e) => setEditingAttraction({
                    ...editingAttraction,
                    attraction: { ...editingAttraction.attraction, image: e.target.value }
                  })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] font-mono-code"
                  placeholder="https://..."
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Categoría</label>
                  <select
                    value={editingAttraction.attraction?.category || 'monument'}
                    onChange={(e) => setEditingAttraction({
                      ...editingAttraction,
                      attraction: { ...editingAttraction.attraction, category: e.target.value as any }
                    })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="monument" className="bg-[#0c0d14]">Monumento</option>
                    <option value="museum" className="bg-[#0c0d14]">Museo</option>
                    <option value="viewpoint" className="bg-[#0c0d14]">Mirador</option>
                    <option value="walk" className="bg-[#0c0d14]">Paseo</option>
                    <option value="food" className="bg-[#0c0d14]">Comida</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Duración Sugerida</label>
                  <input
                    type="text"
                    value={editingAttraction.attraction?.recommendedDuration || ''}
                    onChange={(e) => setEditingAttraction({
                      ...editingAttraction,
                      attraction: { ...editingAttraction.attraction, recommendedDuration: e.target.value }
                    })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                    placeholder="2 horas"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Consejo / Audioguía</label>
                <textarea
                  value={editingAttraction.attraction?.audioGuideTip || ''}
                  onChange={(e) => setEditingAttraction({
                    ...editingAttraction,
                    attraction: { ...editingAttraction.attraction, audioGuideTip: e.target.value }
                  })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  placeholder="Consejos prácticos, horarios o audioguía..."
                  rows={2}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingAttraction(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-lg shadow-purple-600/25 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Lugar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT / CREATE DOCUMENT MODAL ================= */}
      {editingDocument && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass bg-[#0a0a14]/95 border border-white/15 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative my-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white font-display">
                  {isCreatingDocument ? 'Cargar Nuevo Voucher / Pase' : 'Modificar Voucher'}
                </h3>
              </div>
              <button
                onClick={() => setEditingDocument(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDocumentEdit} className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Título del Documento</label>
                <input
                  type="text"
                  value={editingDocument.title || ''}
                  onChange={(e) => setEditingDocument({ ...editingDocument, title: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold"
                  placeholder="Ej. RESERVA HOTEL ROMA"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Tipo de Documento</label>
                  <select
                    value={editingDocument.type || 'hotel'}
                    onChange={(e) => setEditingDocument({ ...editingDocument, type: e.target.value as any })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="hotel" className="bg-[#0c0d14]">Hotel</option>
                    <option value="flight" className="bg-[#0c0d14]">Vuelo</option>
                    <option value="cruise" className="bg-[#0c0d14]">Crucero</option>
                    <option value="insurance" className="bg-[#0c0d14]">Seguro Médico</option>
                    <option value="car" className="bg-[#0c0d14]">Alquiler Auto</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Nº Confirmación / Referencia</label>
                  <input
                    type="text"
                    value={editingDocument.confirmationNumber || ''}
                    onChange={(e) => setEditingDocument({ ...editingDocument, confirmationNumber: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code font-bold uppercase"
                    placeholder="Ej. BK-987421"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Subtítulo / Proveedor</label>
                <input
                  type="text"
                  value={editingDocument.subtitle || ''}
                  onChange={(e) => setEditingDocument({ ...editingDocument, subtitle: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                  placeholder="Ej. Booking.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Titular</label>
                  <input
                    type="text"
                    value={editingDocument.passengerName || ''}
                    onChange={(e) => setEditingDocument({ ...editingDocument, passengerName: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase"
                    placeholder="AGUSTIN LAUDA"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Fechas Válidas</label>
                  <input
                    type="text"
                    value={editingDocument.validDates || ''}
                    onChange={(e) => setEditingDocument({ ...editingDocument, validDates: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white"
                    placeholder="24-27 Septiembre"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">Contenido Código QR</label>
                <input
                  type="text"
                  value={editingDocument.qrPayload || ''}
                  onChange={(e) => setEditingDocument({ ...editingDocument, qrPayload: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code text-[11px]"
                  placeholder="Texto, URL o código de voucher..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingDocument(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold shadow-lg shadow-cyan-600/25 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Voucher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Picker Modal for Destinations & Attractions */}
      {photoPickerTarget && (
        <PhotoPickerModal
          isOpen={!!photoPickerTarget}
          currentPhotoUrl={photoPickerTarget.currentUrl}
          destinationName={photoPickerTarget.title}
          countryFlag={photoPickerTarget.flag}
          onClose={() => setPhotoPickerTarget(null)}
          onSelectPhoto={(newUrl) => {
            if (photoPickerTarget.mode === 'editingDestination' && editingDestination) {
              setEditingDestination({ ...editingDestination, heroImage: newUrl });
            } else if (photoPickerTarget.mode === 'destinationList' && photoPickerTarget.destId) {
              const updated = destinations.map((d) =>
                d.id === photoPickerTarget.destId ? { ...d, heroImage: newUrl } : d
              );
              onUpdateDestinations(updated);
              notify(`Foto actualizada para ${photoPickerTarget.title}`);
            } else if (photoPickerTarget.mode === 'editingAttraction') {
              if (editingAttraction) {
                setEditingAttraction({
                  ...editingAttraction,
                  attraction: { ...editingAttraction.attraction, image: newUrl },
                });
              }
              if (photoPickerTarget.destId) {
                const updated = destinations.map((d) => {
                  if (d.id === photoPickerTarget.destId) {
                    return {
                      ...d,
                      attractions: d.attractions.map((a) =>
                        a.name.toUpperCase() === photoPickerTarget.title.toUpperCase()
                          ? { ...a, image: newUrl }
                          : a
                      ),
                    };
                  }
                  return d;
                });
                onUpdateDestinations(updated);
              }
              notify(`Foto actualizada para ${photoPickerTarget.title}`);
            }
            setPhotoPickerTarget(null);
          }}
        />
      )}
    </div>
  );
};
