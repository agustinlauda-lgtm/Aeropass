import { Flight, TrainJourney, Destination, DocumentPass, ItineraryActivity, Accommodation } from '../types/trip';
import { INITIAL_FLIGHTS, INITIAL_TRAINS, INITIAL_DESTINATIONS, INITIAL_DOCUMENTS, INITIAL_ITINERARY, INITIAL_ACCOMMODATIONS } from '../data/mockTripData';

const STORAGE_KEYS = {
  FLIGHTS: 'aeropass_flights_v10_full',
  TRAINS: 'aeropass_trains_v10_full',
  ACCOMMODATIONS: 'aeropass_accommodations_v10_full',
  DESTINATIONS: 'aeropass_destinations_v10_full',
  DOCUMENTS: 'aeropass_documents_v10_full',
  ITINERARY: 'aeropass_itinerary_v10_full',
  OFFLINE_MODE_FLAG: 'aeropass_offline_mode',
  ACTIVE_TRIP_TITLE: 'aeropass_trip_title',
};

export const StorageService = {
  getFlights(): Flight[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FLIGHTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge to ensure base terminal, aircraft and coordinates updates are reflected
          return parsed.map((f: Flight) => {
            const base = INITIAL_FLIGHTS.find((initF) => initF.id === f.id);
            return {
              ...f,
              terminal: base?.terminal || f.terminal,
              aircraft: base?.aircraft || f.aircraft,
              pnrCode: f.pnrCode || base?.pnrCode,
            };
          });
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_FLIGHTS;
  },

  saveFlights(flights: Flight[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.FLIGHTS, JSON.stringify(flights));
    } catch (e) {
      console.warn('Could not save flights to localStorage', e);
    }
  },

  getAccommodations(): Accommodation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACCOMMODATIONS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = [...parsed];
          INITIAL_ACCOMMODATIONS.forEach((initA) => {
            if (!merged.some((a) => a.id === initA.id)) {
              merged.push(initA);
            }
          });
          return merged;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_ACCOMMODATIONS;
  },

  saveAccommodations(accommodations: Accommodation[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCOMMODATIONS, JSON.stringify(accommodations));
    } catch (e) {
      console.warn('Could not save accommodations to localStorage', e);
    }
  },

  getTrains(): TrainJourney[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRAINS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge with any INITIAL_TRAINS that might not be in the stored data & hydrate coords
          const merged: TrainJourney[] = parsed.map((t: TrainJourney): TrainJourney => {
            const base = INITIAL_TRAINS.find((initT) => initT.id === t.id);
            if (t.id === 'train-milan-zurich') {
              return {
                ...t,
                trainNumber: t.trainNumber === 'EC 314' ? 'EC 14' : (t.trainNumber || 'EC 14'),
                originCoords: t.originCoords || base?.originCoords,
                destCoords: t.destCoords || base?.destCoords,
              };
            }
            if (t.id === 'train-zurich-milan') {
              return {
                ...t,
                trainNumber: t.trainNumber === 'EC 325' ? 'EC 27' : (t.trainNumber || 'EC 27'),
                originCoords: t.originCoords || base?.originCoords,
                destCoords: t.destCoords || base?.destCoords,
              };
            }
            if (t.id === 'train-bologna-ravenna') {
              return {
                ...t,
                trainNumber: (t.trainNumber === 'RV 3907' || !t.trainNumber) ? 'RV 17455' : t.trainNumber,
                coach: base?.coach ?? '',
                pnrCode: base?.pnrCode ?? '2831013479',
                ticketNumber: base?.ticketNumber ?? '2831013479',
                qrPayload: base?.qrPayload ?? t.qrPayload,
                originCoords: t.originCoords || base?.originCoords,
                destCoords: t.destCoords || base?.destCoords,
              };
            }
            return {
              ...t,
              originCoords: t.originCoords || base?.originCoords,
              destCoords: t.destCoords || base?.destCoords,
            };
          });
          INITIAL_TRAINS.forEach((initT: TrainJourney) => {
            if (!merged.some((t: TrainJourney) => t.id === initT.id)) {
              merged.push(initT);
            }
          });
          return merged;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_TRAINS;
  },

  saveTrains(trains: TrainJourney[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TRAINS, JSON.stringify(trains));
    } catch (e) {
      console.warn('Could not save trains to localStorage', e);
    }
  },

  getDestinations(): Destination[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DESTINATIONS);
      if (data) {
        const parsed: Destination[] = JSON.parse(data);
        return parsed.map((d, i) => {
          const isCruise = d.cityName?.toUpperCase().includes('CRUCERO') || d.id === 'dest-crucero';
          return {
            ...d,
            order: typeof d.order === 'number' ? d.order : i + 1,
            countryFlag: isCruise ? '🇭🇷 🇲🇪 🇬🇷 🇮🇹' : d.countryFlag,
            countryName: isCruise ? 'Croacia, Montenegro, Grecia e Italia' : d.countryName,
            countryCode: isCruise ? 'HR,ME,GR,IT' : d.countryCode,
          };
        }).sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    } catch {
      // Fallback
    }
    return INITIAL_DESTINATIONS.map((d, i) => ({
      ...d,
      order: typeof d.order === 'number' ? d.order : i + 1,
    })).sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  saveDestinations(destinations: Destination[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DESTINATIONS, JSON.stringify(destinations));
    } catch (e) {
      console.warn('Could not save destinations to localStorage', e);
    }
  },

  getDocuments(): DocumentPass[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
      if (data) return JSON.parse(data);
    } catch {
      // Fallback
    }
    return INITIAL_DOCUMENTS;
  },

  saveDocuments(documents: DocumentPass[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(documents));
    } catch (e) {
      console.warn('Could not save documents to localStorage', e);
    }
  },

  getItinerary(): ItineraryActivity[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ITINERARY);
      if (data) return JSON.parse(data);
    } catch {
      // Fallback
    }
    return INITIAL_ITINERARY;
  },

  saveItinerary(itinerary: ItineraryActivity[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ITINERARY, JSON.stringify(itinerary));
    } catch (e) {
      console.warn('Could not save itinerary to localStorage', e);
    }
  },

  exportFullBackup(): string {
    const backup = {
      version: '1.1',
      exportedAt: new Date().toISOString(),
      flights: this.getFlights(),
      trains: this.getTrains(),
      accommodations: this.getAccommodations(),
      destinations: this.getDestinations(),
      documents: this.getDocuments(),
      itinerary: this.getItinerary(),
    };
    return JSON.stringify(backup, null, 2);
  },

  importBackup(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.flights) this.saveFlights(parsed.flights);
      if (parsed.trains) this.saveTrains(parsed.trains);
      if (parsed.accommodations) this.saveAccommodations(parsed.accommodations);
      if (parsed.destinations) this.saveDestinations(parsed.destinations);
      if (parsed.documents) this.saveDocuments(parsed.documents);
      if (parsed.itinerary) this.saveItinerary(parsed.itinerary);
      return true;
    } catch (err) {
      console.error('Failed to import backup JSON', err);
      return false;
    }
  },

  resetToDefaults(): void {
    localStorage.removeItem(STORAGE_KEYS.FLIGHTS);
    localStorage.removeItem(STORAGE_KEYS.TRAINS);
    localStorage.removeItem(STORAGE_KEYS.ACCOMMODATIONS);
    localStorage.removeItem(STORAGE_KEYS.DESTINATIONS);
    localStorage.removeItem(STORAGE_KEYS.DOCUMENTS);
    localStorage.removeItem(STORAGE_KEYS.ITINERARY);
  }
};
