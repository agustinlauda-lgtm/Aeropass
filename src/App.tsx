import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Flight,
  TrainJourney,
  Accommodation,
  Destination,
  Attraction,
  DocumentPass,
  ItineraryActivity,
} from './types/trip';
import { StorageService } from './services/storageService';
import { CloudSyncService, TripPayload } from './services/cloudSyncService';
import { INITIAL_TRAINS, INITIAL_ACCOMMODATIONS, INITIAL_FLIGHTS } from './data/mockTripData';
import { NavigationHeader } from './components/NavigationHeader';
import { BottomNavBar, MainTabType } from './components/BottomNavBar';
import { FlightBoardingPass } from './components/FlightBoardingPass';
import { TrainBoardingPass } from './components/TrainBoardingPass';
import { AccommodationsView } from './components/AccommodationsView';
import { DestinationCardView } from './components/DestinationCardView';
import { DocumentsWalletView } from './components/DocumentsWalletView';
import { WeatherWidget } from './components/WeatherWidget';
import { CurrencyConverterWidget } from './components/CurrencyConverterWidget';
import { HomeDashboardView } from './components/HomeDashboardView';
import { DataManagerView } from './components/DataManagerView';
import { ManualEntryModal, ModalType } from './components/ManualEntryModal';
import { ArchitectureGuideModal } from './components/ArchitectureGuideModal';
import { TravelEmailRemindersModal } from './components/TravelEmailRemindersModal';
import { ShareTripModal } from './components/ShareTripModal';
import { GmailReminderService } from './services/gmailReminderService';
import { MobileFrameWrapper } from './components/MobileFrameWrapper';
import { CheckCircle2 } from 'lucide-react';
import {
  getNextUpcomingFlightId,
  getNextUpcomingFlight,
  getFlightCountdown,
} from './utils/flightTiming';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<MainTabType>('home');
  const [isMobileDeviceMode, setIsMobileDeviceMode] = useState<boolean>(false);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'connected' | 'syncing' | 'offline' | 'saved'>('connected');

  // Core Data State (Loaded from LocalStorage)
  const [flights, setFlights] = useState<Flight[]>(() => StorageService.getFlights());
  const [activeFlightId, setActiveFlightId] = useState<string>(() => {
    const initialFlights = StorageService.getFlights();
    return getNextUpcomingFlightId(initialFlights) || initialFlights[0]?.id || 'flight-1';
  });

  const [trains, setTrains] = useState<TrainJourney[]>(() => StorageService.getTrains());
  const [activeTrainId, setActiveTrainId] = useState<string>(() => trains[0]?.id || 'train-1');

  const [accommodations, setAccommodations] = useState<Accommodation[]>(() => StorageService.getAccommodations());

  const [destinations, setDestinations] = useState<Destination[]>(() => StorageService.getDestinations());
  const [activeDestinationId, setActiveDestinationId] = useState<string>(() => destinations[0]?.id || 'dest-roma');

  const [documents, setDocuments] = useState<DocumentPass[]>(() => StorageService.getDocuments());
  const [itinerary, setItinerary] = useState<ItineraryActivity[]>(() => StorageService.getItinerary());

  // Modal Controllers
  const [isEntryModalOpen, setIsEntryModalOpen] = useState<boolean>(false);
  const [modalType, setModalType] = useState<ModalType>('flight');
  const [targetDestIdForAttr, setTargetDestIdForAttr] = useState<string>('');
  const [isArchModalOpen, setIsArchModalOpen] = useState<boolean>(false);
  const [isEmailRemindersModalOpen, setIsEmailRemindersModalOpen] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);

  // Toast Notification & Sync Refs
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isRemoteUpdateRef = useRef<boolean>(false);
  const isInitialMountRef = useRef<boolean>(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // 1. Real-time Firebase Cloud Sync Listener & Initial Hydration
  useEffect(() => {
    if (isOfflineMode) {
      setCloudSyncStatus('offline');
      return;
    }

    let isMounted = true;

    // Initial explicit fetch from server to get changes made from phone immediately
    CloudSyncService.fetchCloudTrip()
      .then((remoteTrip) => {
        if (!isMounted) return;

        if (remoteTrip) {
          isRemoteUpdateRef.current = true;

          if (Array.isArray(remoteTrip.destinations) && remoteTrip.destinations.length > 0) {
            setDestinations(remoteTrip.destinations);
            StorageService.saveDestinations(remoteTrip.destinations);
          }
          if (Array.isArray(remoteTrip.flights) && remoteTrip.flights.length > 0) {
            const cleanedFlights = remoteTrip.flights.map((f) => {
              const base = INITIAL_FLIGHTS.find((initF) => initF.id === f.id);
              return {
                ...f,
                seat: f.seat && f.seat !== 'Por Asignar' && ['14A', '18C', '06B', '12A', '15F', '08D', '16C', '05A'].includes(f.seat) ? 'Por Asignar' : (f.seat || 'Por Asignar'),
                gate: f.gate && f.gate !== 'Por Confirmar' && ['04', '24B', 'N14', 'B03', '02', 'E14', '42', '18'].includes(f.gate) ? 'Por Confirmar' : (f.gate || 'Por Confirmar'),
                boardingGroup: 'Por Confirmar',
                terminal: base?.terminal || (f.id === 'flight-1' ? 'Terminal P' : f.terminal),
                checkInDesk: f.id === 'flight-1' ? 'Sector F' : f.checkInDesk,
                aircraft: base?.aircraft || f.aircraft,
              };
            });
            setFlights(cleanedFlights);
            StorageService.saveFlights(cleanedFlights);
          }
          if (Array.isArray(remoteTrip.accommodations) && remoteTrip.accommodations.length > 0) {
            const mergedAcc = [...remoteTrip.accommodations];
            INITIAL_ACCOMMODATIONS.forEach((initA) => {
              if (!mergedAcc.some((a) => a.id === initA.id)) {
                mergedAcc.push(initA);
              }
            });
            setAccommodations(mergedAcc);
            StorageService.saveAccommodations(mergedAcc);
          } else {
            const defaultAcc = StorageService.getAccommodations();
            if (defaultAcc.length > 0) {
              setAccommodations(defaultAcc);
            }
          }
          if (Array.isArray(remoteTrip.trains) && remoteTrip.trains.length > 0) {
            const mergedTrains = remoteTrip.trains.map((t) => {
              // Clean any previously generated platform defaults if they are not confirmed
              if (t.platform === 'Binario 5' || t.platform === 'Gleis 7' || t.platform === 'Binario 4 Ovest') {
                return { ...t, platform: 'Por Confirmar' };
              }
              return t;
            });
            INITIAL_TRAINS.forEach((initT) => {
              if (!mergedTrains.some((t) => t.id === initT.id)) {
                mergedTrains.push(initT);
              }
            });
            setTrains(mergedTrains);
            StorageService.saveTrains(mergedTrains);
          } else {
            const defaultTrains = StorageService.getTrains();
            if (defaultTrains.length > 0) {
              setTrains(defaultTrains);
            }
          }
          if (Array.isArray(remoteTrip.documents) && remoteTrip.documents.length > 0) {
            setDocuments(remoteTrip.documents);
            StorageService.saveDocuments(remoteTrip.documents);
          }
          if (Array.isArray(remoteTrip.itinerary) && remoteTrip.itinerary.length > 0) {
            setItinerary(remoteTrip.itinerary);
            StorageService.saveItinerary(remoteTrip.itinerary);
          }
        }

        setCloudSyncStatus('connected');
        setTimeout(() => {
          if (isMounted) {
            isRemoteUpdateRef.current = false;
            isInitialMountRef.current = false;
          }
        }, 400);
      })
      .catch(() => {
        if (isMounted) {
          isInitialMountRef.current = false;
          isRemoteUpdateRef.current = false;
        }
      });

    // Real-time listener for live updates from phone or other tabs
    const unsubscribe = CloudSyncService.subscribeToTrip(
      (remoteTrip: TripPayload) => {
        if (!remoteTrip) return;
        isRemoteUpdateRef.current = true;

        if (Array.isArray(remoteTrip.destinations) && remoteTrip.destinations.length > 0) {
          setDestinations(remoteTrip.destinations);
          StorageService.saveDestinations(remoteTrip.destinations);
        }
        if (Array.isArray(remoteTrip.flights) && remoteTrip.flights.length > 0) {
          setFlights(remoteTrip.flights);
          StorageService.saveFlights(remoteTrip.flights);
        }
        if (Array.isArray(remoteTrip.trains) && remoteTrip.trains.length > 0) {
          setTrains(remoteTrip.trains);
          StorageService.saveTrains(remoteTrip.trains);
        }
        if (Array.isArray(remoteTrip.accommodations) && remoteTrip.accommodations.length > 0) {
          setAccommodations(remoteTrip.accommodations);
          StorageService.saveAccommodations(remoteTrip.accommodations);
        }
        if (Array.isArray(remoteTrip.documents) && remoteTrip.documents.length > 0) {
          setDocuments(remoteTrip.documents);
          StorageService.saveDocuments(remoteTrip.documents);
        }
        if (Array.isArray(remoteTrip.itinerary) && remoteTrip.itinerary.length > 0) {
          setItinerary(remoteTrip.itinerary);
          StorageService.saveItinerary(remoteTrip.itinerary);
        }

        setCloudSyncStatus('connected');
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 400);
      },
      (status) => {
        setCloudSyncStatus(status);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isOfflineMode]);

  // 2. Auto-push local changes to Cloud ONLY when user actively modifies data
  useEffect(() => {
    StorageService.saveFlights(flights);
    StorageService.saveTrains(trains);
    StorageService.saveAccommodations(accommodations);
    StorageService.saveDestinations(destinations);
    StorageService.saveDocuments(documents);
    StorageService.saveItinerary(itinerary);

    // Skip pushing on initial load to avoid overwriting phone data
    if (isInitialMountRef.current || isRemoteUpdateRef.current || isOfflineMode) {
      return;
    }

    setCloudSyncStatus('syncing');
    const timer = setTimeout(async () => {
      const success = await CloudSyncService.pushTripToCloud({
        flights,
        trains,
        accommodations,
        destinations,
        documents,
        itinerary,
      });
      setCloudSyncStatus(success ? 'connected' : 'offline');
    }, 500);

    return () => clearTimeout(timer);
  }, [flights, trains, accommodations, destinations, documents, itinerary, isOfflineMode]);

  // 3. Automated 24h Background Email Reminder Dispatcher (runs every 45s when online)
  useEffect(() => {
    if (isOfflineMode) return;

    const runReminderCheck = async () => {
      try {
        const sent = await GmailReminderService.checkAndDispatchUpcomingReminders(flights, trains);
        if (sent > 0) {
          showToast(`📧 ${sent} recordatorio(s) de viaje 24h enviado(s) por Gmail`);
        }
      } catch (err) {
        console.error('Error en verificación automática de recordatorios:', err);
      }
    };

    runReminderCheck();
    const interval = setInterval(runReminderCheck, 45000);
    return () => clearInterval(interval);
  }, [flights, trains, isOfflineMode]);

  const handleForceCloudPush = async () => {
    setCloudSyncStatus('syncing');
    const success = await CloudSyncService.pushTripToCloud({
      flights,
      trains,
      accommodations,
      destinations,
      documents,
      itinerary,
    });
    setCloudSyncStatus(success ? 'connected' : 'offline');
    showToast(success ? '☁️ Datos subidos a la nube con éxito' : 'No se pudo conectar a la nube');
  };

  const handlePullFromCloud = async () => {
    setCloudSyncStatus('syncing');
    const remoteTrip = await CloudSyncService.fetchCloudTrip();
    if (remoteTrip) {
      isRemoteUpdateRef.current = true;
      if (Array.isArray(remoteTrip.destinations) && remoteTrip.destinations.length > 0) {
        setDestinations(remoteTrip.destinations);
        StorageService.saveDestinations(remoteTrip.destinations);
      }
      if (Array.isArray(remoteTrip.flights) && remoteTrip.flights.length > 0) {
        setFlights(remoteTrip.flights);
        StorageService.saveFlights(remoteTrip.flights);
      }
      if (Array.isArray(remoteTrip.trains) && remoteTrip.trains.length > 0) {
        setTrains(remoteTrip.trains);
        StorageService.saveTrains(remoteTrip.trains);
      }
      if (Array.isArray(remoteTrip.documents) && remoteTrip.documents.length > 0) {
        setDocuments(remoteTrip.documents);
        StorageService.saveDocuments(remoteTrip.documents);
      }
      if (Array.isArray(remoteTrip.itinerary) && remoteTrip.itinerary.length > 0) {
        setItinerary(remoteTrip.itinerary);
        StorageService.saveItinerary(remoteTrip.itinerary);
      }
      setCloudSyncStatus('connected');
      showToast('🔄 Datos sincronizados desde el teléfono / nube');
      setTimeout(() => {
        isRemoteUpdateRef.current = false;
      }, 300);
    } else {
      setCloudSyncStatus('connected');
      showToast('Nube al día (no hay datos pendientes)');
    }
  };

  // Handlers for adding and modifying content
  const handleSaveFlight = (newFlight: Flight) => {
    const updated = [...flights, newFlight];
    setFlights(updated);
    setActiveFlightId(newFlight.id);
    showToast(`Vuelo ${newFlight.flightNumber} agregado con éxito`);
  };

  const handleSaveTrain = (newTrain: TrainJourney) => {
    const updated = [...trains, newTrain];
    setTrains(updated);
    setActiveTrainId(newTrain.id);
    showToast(`Billete de tren ${newTrain.trainNumber} agregado con éxito`);
  };

  const handleDeleteTrain = (trainId: string) => {
    const trainToDelete = trains.find((t) => t.id === trainId);
    const updatedTrains = trains.filter((t) => t.id !== trainId);
    setTrains(updatedTrains);
    if (activeTrainId === trainId && updatedTrains.length > 0) {
      setActiveTrainId(updatedTrains[0].id);
    }
    showToast(trainToDelete ? `Tren ${trainToDelete.trainNumber} eliminado` : 'Billete de tren eliminado');
  };

  const handleSaveDestination = (newDest: Destination) => {
    const assignedOrder = Number(newDest.order) || (destinations.length + 1);
    const destWithOrder = { ...newDest, order: assignedOrder };
    const updated = [...destinations, destWithOrder]
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map((d, i) => ({ ...d, order: i + 1 }));
    setDestinations(updated);
    setActiveDestinationId(destWithOrder.id);
    showToast(`Destino ${destWithOrder.cityName} creado`);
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
    setDestinations(reindexed);
    showToast(`"${moved.cityName}" reordenado a la posición #${newIndex + 1}`);
  };

  const handleReorderDestinations = (newDestinations: Destination[]) => {
    const reindexed = newDestinations.map((d, i) => ({ ...d, order: i + 1 }));
    setDestinations(reindexed);
    showToast('Orden de destinos actualizado');
  };

  const handleChangeDestinationPhoto = async (destId: string, newPhotoUrl: string) => {
    const updated = destinations.map((d) =>
      d.id === destId ? { ...d, heroImage: newPhotoUrl } : d
    );
    setDestinations(updated);
    StorageService.saveDestinations(updated);
    showToast('Foto del destino actualizada');

    if (!isOfflineMode) {
      setCloudSyncStatus('syncing');
      await CloudSyncService.pushDestinationPhoto(destId, newPhotoUrl);
      await CloudSyncService.pushTripToCloud({
        flights,
        trains,
        destinations: updated,
        documents,
        itinerary,
      });
      setCloudSyncStatus('connected');
    }
  };

  const handleChangeAttractionPhoto = async (destId: string, attrId: string, newPhotoUrl: string) => {
    const updated = destinations.map((d) => {
      if (d.id === destId) {
        return {
          ...d,
          attractions: d.attractions.map((a) =>
            a.id === attrId ? { ...a, image: newPhotoUrl } : a
          ),
        };
      }
      return d;
    });
    setDestinations(updated);
    StorageService.saveDestinations(updated);
    showToast('Foto de la atracción actualizada');

    if (!isOfflineMode) {
      setCloudSyncStatus('syncing');
      await CloudSyncService.pushTripToCloud({
        flights,
        trains,
        destinations: updated,
        documents,
        itinerary,
      });
      setCloudSyncStatus('connected');
    }
  };

  const handleSaveAttraction = (destId: string, newAttr: Attraction) => {
    const updated = destinations.map((d) => {
      if (d.id === destId) {
        return {
          ...d,
          attractions: [...d.attractions, newAttr],
        };
      }
      return d;
    });
    setDestinations(updated);
    showToast(`Atracción ${newAttr.name} añadida`);
  };

  const handleToggleAttractionVisited = (destId: string, attrId: string) => {
    const updated = destinations.map((d) => {
      if (d.id === destId) {
        return {
          ...d,
          attractions: d.attractions.map((a) =>
            a.id === attrId ? { ...a, visited: !a.visited } : a
          ),
        };
      }
      return d;
    });
    setDestinations(updated);
  };

  const handleSaveActivity = (newAct: ItineraryActivity) => {
    const updated = [...itinerary, newAct];
    setItinerary(updated);
    showToast(`Actividad agregada al día ${newAct.dayIndex}`);
  };

  const handleToggleActivity = (id: string) => {
    const updated = itinerary.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setItinerary(updated);
  };

  const handleSaveDocument = (newDoc: DocumentPass) => {
    const updated = [...documents, newDoc];
    setDocuments(updated);
    showToast(`Pase / Voucher "${newDoc.title}" guardado`);
  };

  // Backup Import & Export
  const handleExportBackup = () => {
    const jsonStr = StorageService.exportFullBackup();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aeropass-viaje-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada correctamente (JSON)');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = StorageService.importBackup(content);
        if (success) {
          setFlights(StorageService.getFlights());
          setTrains(StorageService.getTrains());
          setDestinations(StorageService.getDestinations());
          setDocuments(StorageService.getDocuments());
          setItinerary(StorageService.getItinerary());
          showToast('Itinerario restaurado con éxito desde el archivo');
        } else {
          showToast('Error al importar el archivo JSON');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetData = () => {
    StorageService.resetToDefaults();
    setFlights(StorageService.getFlights());
    setTrains(StorageService.getTrains());
    setDestinations(StorageService.getDestinations());
    setDocuments(StorageService.getDocuments());
    setItinerary(StorageService.getItinerary());
    showToast('Datos restablecidos al itinerario inicial');
  };

  const handleDeleteFlight = (flightId: string) => {
    const flightToDelete = flights.find((f) => f.id === flightId);
    const updatedFlights = flights.filter((f) => f.id !== flightId);
    setFlights(updatedFlights);
    if (activeFlightId === flightId && updatedFlights.length > 0) {
      setActiveFlightId(updatedFlights[0].id);
    }
    showToast(flightToDelete ? `Vuelo ${flightToDelete.flightNumber} eliminado` : 'Vuelo eliminado');
  };

  const handleUpdateFlight = (updatedFlight: Flight) => {
    const updatedFlights = flights.map((f) =>
      f.id === updatedFlight.id ? updatedFlight : f
    );
    setFlights(updatedFlights);
    showToast(`Vuelo ${updatedFlight.flightNumber} actualizado`);
  };

  const handleReorderFlights = (reorderedFlights: Flight[]) => {
    setFlights(reorderedFlights);
    showToast('Orden de vuelos actualizado');
  };

  const handleUpdateTrain = (updatedTrain: TrainJourney) => {
    const updatedTrains = trains.map((t) =>
      t.id === updatedTrain.id ? updatedTrain : t
    );
    setTrains(updatedTrains);
    showToast(`Tren ${updatedTrain.trainNumber} actualizado`);
  };

  const handleReorderTrains = (reorderedTrains: TrainJourney[]) => {
    setTrains(reorderedTrains);
    showToast('Orden de trenes actualizado');
  };

  const handleUpdateAccommodation = (updatedStay: Accommodation) => {
    const updated = accommodations.map((a) =>
      a.id === updatedStay.id ? updatedStay : a
    );
    setAccommodations(updated);
    showToast(`Alojamiento "${updatedStay.name}" actualizado`);
  };

  const handleDeleteAccommodation = (id: string) => {
    const stayToDelete = accommodations.find((a) => a.id === id);
    const updated = accommodations.filter((a) => a.id !== id);
    setAccommodations(updated);
    showToast(stayToDelete ? `Alojamiento "${stayToDelete.name}" eliminado` : 'Alojamiento eliminado');
  };

  const handleReorderAccommodations = (reordered: Accommodation[]) => {
    setAccommodations(reordered);
    showToast('Orden de alojamientos actualizado');
  };

  const handleSaveNewAccommodation = (newStay: Accommodation) => {
    const updated = [...accommodations, newStay];
    setAccommodations(updated);
    showToast(`Alojamiento "${newStay.name}" guardado con éxito`);
  };

  // Quick modals triggers
  const openAddFlight = () => {
    setModalType('flight');
    setIsEntryModalOpen(true);
  };

  const openAddTrain = () => {
    setModalType('train');
    setIsEntryModalOpen(true);
  };

  const openAddDestination = () => {
    setModalType('destination');
    setIsEntryModalOpen(true);
  };

  const openAddAttraction = (destId: string) => {
    setTargetDestIdForAttr(destId);
    setModalType('attraction');
    setIsEntryModalOpen(true);
  };

  const openAddActivity = () => {
    setModalType('activity');
    setIsEntryModalOpen(true);
  };

  const openAddDocument = () => {
    setModalType('document');
    setIsEntryModalOpen(true);
  };

  const handleNavigateTab = (tab: MainTabType) => {
    if (tab === 'flights') {
      const nextUpcomingId = getNextUpcomingFlightId(flights);
      if (nextUpcomingId) {
        setActiveFlightId(nextUpcomingId);
      }
    }
    setActiveTab(tab);
  };

  const upcomingFlight = getNextUpcomingFlight(flights) || flights[0];
  const nextFlightCountdownHeader = upcomingFlight
    ? `Próximo: ${upcomingFlight.airline} ${upcomingFlight.flightNumber} (${upcomingFlight.originIata} ➔ ${upcomingFlight.destinationIata}) • ${upcomingFlight.departureTime} hs`
    : 'Sin vuelos activos';

  return (
    <div className="min-h-screen text-neutral-100 flex flex-col justify-between relative selection:bg-blue-500/30 selection:text-blue-200">
      {/* Ambient Mesh Gradient Background */}
      <div className="mesh-bg pointer-events-none" />

      {/* Hidden File Input for JSON Backup Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileImport}
        accept=".json"
        className="hidden"
      />

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-blue-600/90 backdrop-blur-xl text-white font-medium text-xs shadow-2xl flex items-center gap-2 border border-blue-400/40"
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <NavigationHeader
        isOfflineMode={isOfflineMode}
        onToggleOffline={() => {
          setIsOfflineMode(!isOfflineMode);
          showToast(!isOfflineMode ? 'Modo Offline Forzado Activado' : 'Conexión a Red Restaurada');
        }}
        isMobileDeviceMode={isMobileDeviceMode}
        onToggleMobileMode={() => setIsMobileDeviceMode(!isMobileDeviceMode)}
        onOpenArchitectureGuide={() => setIsArchModalOpen(true)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportClick}
        onResetData={handleResetData}
        onOpenDataManager={() => handleNavigateTab('dataManager')}
        onOpenEmailReminders={() => setIsEmailRemindersModalOpen(true)}
        onOpenShareTrip={() => setIsShareModalOpen(true)}
        onGoHome={() => handleNavigateTab('home')}
        nextFlightCountdown={nextFlightCountdownHeader}
        cloudSyncStatus={cloudSyncStatus}
        onForceCloudPush={handleForceCloudPush}
      />

      {/* Main Responsive Screen Workspace (with optional phone frame simulation) */}
      <MobileFrameWrapper
        isMobileDeviceMode={isMobileDeviceMode}
        onToggleMode={() => setIsMobileDeviceMode(!isMobileDeviceMode)}
      >
        <main className="w-full max-w-4xl mx-auto px-2 sm:px-4 py-4 pb-28">
          {/* TAB 0: HOME DASHBOARD (PÁGINA DE INICIO CON CUENTA REGRESIVA Y PRÓXIMO LUGAR) */}
          {activeTab === 'home' && (
            <motion.div
              key="tab-home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <HomeDashboardView
                flights={flights}
                destinations={destinations}
                accommodations={accommodations}
                itinerary={itinerary}
                documents={documents}
                onNavigateTab={handleNavigateTab}
                onSelectFlight={(flightId) => {
                  setActiveFlightId(flightId);
                  setActiveTab('flights');
                }}
                onSelectDestination={(destId) => {
                  setActiveDestinationId(destId);
                  setActiveTab('destinations');
                }}
                onToggleAttractionVisited={handleToggleAttractionVisited}
                onOpenAddFlight={openAddFlight}
                onOpenAddAttraction={openAddAttraction}
                onOpenEmailReminders={() => setIsEmailRemindersModalOpen(true)}
                onOpenShareTrip={() => setIsShareModalOpen(true)}
              />
            </motion.div>
          )}

          {/* TAB 1: FLIGHT BOARDING PASS (TARJETA DE EMBARQUE DE VUELOS) */}
          {activeTab === 'flights' && (
            <motion.div
              key="tab-flights"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <FlightBoardingPass
                flights={flights}
                activeFlightId={activeFlightId}
                onSelectFlight={(id) => setActiveFlightId(id)}
                onOpenAddModal={openAddFlight}
                onDeleteFlight={handleDeleteFlight}
                onUpdateFlight={handleUpdateFlight}
                onReorderFlights={handleReorderFlights}
              />
            </motion.div>
          )}

          {/* TAB 1.5: TRAIN BOARDING PASS (BILLETES Y PASES DE TREN) */}
          {activeTab === 'trains' && (
            <motion.div
              key="tab-trains"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <TrainBoardingPass
                trains={trains}
                activeTrainId={activeTrainId}
                onSelectTrain={(id) => setActiveTrainId(id)}
                onOpenAddModal={openAddTrain}
                onDeleteTrain={handleDeleteTrain}
                onUpdateTrain={handleUpdateTrain}
                onReorderTrains={handleReorderTrains}
              />
            </motion.div>
          )}

          {/* TAB 1.8: ACCOMMODATIONS (ALOJAMIENTOS, HOTELES, AIRBNB Y VOUCHERS) */}
          {activeTab === 'accommodations' && (
            <motion.div
              key="tab-accommodations"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AccommodationsView
                accommodations={accommodations}
                onUpdateAccommodation={handleUpdateAccommodation}
                onDeleteAccommodation={handleDeleteAccommodation}
                onReorderAccommodations={handleReorderAccommodations}
                onSaveNewAccommodation={handleSaveNewAccommodation}
                onOpenDocumentsWallet={() => setActiveTab('wallet')}
              />
            </motion.div>
          )}

          {/* TAB 2: DESTINATIONS & ATTRACTIONS (FICHA TURÍSTICA) */}
          {activeTab === 'destinations' && (
            <motion.div
              key="tab-destinations"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <DestinationCardView
                destinations={destinations}
                activeDestinationId={activeDestinationId}
                onSelectDestination={(id) => setActiveDestinationId(id)}
                onToggleAttractionVisited={handleToggleAttractionVisited}
                onOpenAddDestination={openAddDestination}
                onOpenAddAttraction={openAddAttraction}
                onMoveDestination={handleMoveDestination}
                onReorderDestinations={handleReorderDestinations}
                onChangeDestinationPhoto={handleChangeDestinationPhoto}
                onChangeAttractionPhoto={handleChangeAttractionPhoto}
              />
            </motion.div>
          )}

          {/* TAB 3: DIGITAL WALLET & QR PASSES */}
          {activeTab === 'wallet' && (
            <motion.div
              key="tab-wallet"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <DocumentsWalletView
                documents={documents}
                onOpenAddDocument={openAddDocument}
              />
            </motion.div>
          )}

          {/* TAB 5: CENTRAL DATA MANAGER & CHARGER */}
          {activeTab === 'dataManager' && (
            <motion.div
              key="tab-data-manager"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <DataManagerView
                flights={flights}
                trains={trains}
                destinations={destinations}
                itinerary={itinerary}
                documents={documents}
                onUpdateFlights={(newFlights) => {
                  setFlights(newFlights);
                  if (newFlights.length > 0 && !newFlights.find(f => f.id === activeFlightId)) {
                    setActiveFlightId(newFlights[0].id);
                  }
                  showToast('Vuelos actualizados');
                }}
                onUpdateTrains={(newTrains) => {
                  setTrains(newTrains);
                  if (newTrains.length > 0 && !newTrains.find(t => t.id === activeTrainId)) {
                    setActiveTrainId(newTrains[0].id);
                  }
                  showToast('Billetes de tren actualizados');
                }}
                onUpdateDestinations={(newDestinations) => {
                  setDestinations(newDestinations);
                  if (newDestinations.length > 0 && !newDestinations.find(d => d.id === activeDestinationId)) {
                    setActiveDestinationId(newDestinations[0].id);
                  }
                  showToast('Destinos actualizados');
                }}
                onUpdateItinerary={(newItinerary) => {
                  setItinerary(newItinerary);
                  showToast('Itinerario actualizado');
                }}
                onUpdateDocuments={(newDocs) => {
                  setDocuments(newDocs);
                  showToast('Documentos actualizados');
                }}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportClick}
                onResetData={handleResetData}
                onResetAll={handleResetData}
                onShowToast={showToast}
                onNavigateToTab={(tab) => setActiveTab(tab as any)}
                onForceCloudPush={handleForceCloudPush}
                onPullFromCloud={handlePullFromCloud}
                onOpenShareTrip={() => setIsShareModalOpen(true)}
              />
            </motion.div>
          )}

          {/* TAB 6: TRAVEL TOOLS (WEATHER & CURRENCY CONVERTER) */}
          {activeTab === 'tools' && (
            <motion.div
              key="tab-tools"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-4xl mx-auto space-y-6"
            >
              <div className="text-center sm:text-left mb-2">
                <h2 className="text-xl font-bold text-white">Herramientas del Viajero</h2>
                <p className="text-xs text-slate-400">
                  Clima satelital en vivo y conversor de moneda multidivisa para control de gastos.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <WeatherWidget
                  destinations={destinations}
                  activeDestinationId={activeDestinationId}
                />
                <CurrencyConverterWidget />
              </div>
            </motion.div>
          )}
        </main>
      </MobileFrameWrapper>

      {/* Persistent Bottom Navigation Bar */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={handleNavigateTab}
      />

      {/* Manual Entry Modals */}
      <ManualEntryModal
        isOpen={isEntryModalOpen}
        modalType={modalType}
        selectedDestIdForAttr={targetDestIdForAttr}
        destinations={destinations}
        onClose={() => setIsEntryModalOpen(false)}
        onSaveFlight={handleSaveFlight}
        onSaveTrain={handleSaveTrain}
        onSaveDestination={handleSaveDestination}
        onSaveAttraction={handleSaveAttraction}
        onSaveActivity={handleSaveActivity}
        onSaveDocument={handleSaveDocument}
      />

      {/* Flutter / React Native Architecture Guide Modal */}
      <ArchitectureGuideModal
        isOpen={isArchModalOpen}
        onClose={() => setIsArchModalOpen(false)}
      />

      {/* 24-Hour Travel Email Reminders Modal (Gmail Integration) */}
      <TravelEmailRemindersModal
        isOpen={isEmailRemindersModalOpen}
        onClose={() => setIsEmailRemindersModalOpen(false)}
        flights={flights}
        trains={trains}
      />

      {/* Share Trip Modal (WhatsApp, QR Code, JSON Backup) */}
      <ShareTripModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        tripData={{
          flights,
          trains,
          accommodations,
          destinations,
          documents,
          itinerary,
        }}
        onShowToast={showToast}
      />
    </div>
  );
}


