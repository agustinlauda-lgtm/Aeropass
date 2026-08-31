import {
  doc,
  onSnapshot,
  setDoc,
  getDocFromServer,
  getDoc,
  serverTimestamp,
  collection,
  getDocs,
} from 'firebase/firestore';
import { db, validateFirestoreConnection } from '../lib/firebase';
import { Flight, TrainJourney, Destination, DocumentPass, ItineraryActivity, Accommodation } from '../types/trip';
import { compressDataUrl } from '../utils/imageCompressor';

export interface TripPayload {
  flights: Flight[];
  trains?: TrainJourney[];
  accommodations?: Accommodation[];
  destinations: Destination[];
  documents: DocumentPass[];
  itinerary: ItineraryActivity[];
  updatedAt?: string;
  updatedBy?: string;
}

const SHARED_TRIP_DOC_ID = 'main-shared-trip';

// In-memory cache of photo overrides
const photoCache = new Map<string, string>();
let quotaExhausted = false;

function cleanUndefined<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (_, value) => (value === undefined ? '' : value))
  );
}

export const CloudSyncService = {
  isQuotaExhausted() {
    return quotaExhausted;
  },

  /**
   * Listen to real-time updates from Firestore for both the main trip and individual photos.
   * Whenever anyone modifies the trip or a photo from phone/desktop, this fires instantly.
   */
  subscribeToTrip(
    onUpdate: (data: TripPayload) => void,
    onStatusChange?: (status: 'connected' | 'syncing' | 'offline' | 'error') => void
  ) {
    if (quotaExhausted) {
      onStatusChange?.('offline');
      return () => {};
    }

    try {
      let lastTripData: TripPayload | null = null;

      const emitMergedUpdate = () => {
        if (!lastTripData) return;
        const mergedDestinations = (lastTripData.destinations || []).map((dest) => {
          const cachedPhoto = photoCache.get(dest.id);
          return cachedPhoto ? { ...dest, heroImage: cachedPhoto } : dest;
        });

        onUpdate({
          ...lastTripData,
          destinations: mergedDestinations,
        });
      };

      // 1. Listen to the main shared trip document
      const tripDocRef = doc(db, 'trips', SHARED_TRIP_DOC_ID);
      const unsubscribeTrip = onSnapshot(
        tripDocRef,
        { includeMetadataChanges: false },
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as TripPayload;
            if (data && (data.destinations || data.flights)) {
              (data.destinations || []).forEach((dest) => {
                if (dest.id && dest.heroImage) {
                  photoCache.set(dest.id, dest.heroImage);
                }
              });
              lastTripData = data;
              emitMergedUpdate();
              onStatusChange?.('connected');
            }
          } else {
            onStatusChange?.('connected');
          }
        },
        (error) => {
          if (error?.message?.includes('resource-exhausted') || error?.code === 'resource-exhausted' || error?.code === 'unavailable') {
            quotaExhausted = true;
          }
          onStatusChange?.('offline');
        }
      );

      // 2. Listen to the dedicated trip_photos collection in real time
      const photosColRef = collection(db, 'trip_photos');
      const unsubscribePhotos = onSnapshot(
        photosColRef,
        { includeMetadataChanges: false },
        (snapshot) => {
          let hasNewPhotos = false;
          snapshot.docChanges().forEach((change) => {
            const data = change.doc.data() as { id?: string; photoUrl?: string };
            const destId = data.id || change.doc.id;
            if (change.type === 'removed') {
              photoCache.delete(destId);
              hasNewPhotos = true;
            } else if (data.photoUrl) {
              photoCache.set(destId, data.photoUrl);
              hasNewPhotos = true;
            }
          });

          if (hasNewPhotos && lastTripData) {
            emitMergedUpdate();
          }
        },
        (error) => {
          if (error?.message?.includes('resource-exhausted') || error?.code === 'resource-exhausted' || error?.code === 'unavailable') {
            quotaExhausted = true;
          }
        }
      );

      return () => {
        unsubscribeTrip();
        unsubscribePhotos();
      };
    } catch (err) {
      console.warn('Could not establish Firestore subscription:', err);
      onStatusChange?.('offline');
      return () => {};
    }
  },

  /**
   * Dedicated single-photo push: writes directly to the destination's photo document in Firestore.
   */
  async pushDestinationPhoto(destId: string, photoUrl: string): Promise<boolean> {
    if (quotaExhausted) return false;
    try {
      if (!destId) return false;
      photoCache.set(destId, photoUrl);

      let optimizedUrl = photoUrl;
      if (photoUrl.startsWith('data:image/')) {
        optimizedUrl = await compressDataUrl(photoUrl);
      }

      const photoDocRef = doc(db, 'trip_photos', destId);
      await setDoc(
        photoDocRef,
        {
          id: destId,
          photoUrl: optimizedUrl,
          updatedAt: new Date().toISOString(),
          serverTime: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    } catch (err: any) {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('resource-exhausted')) {
        quotaExhausted = true;
      }
      console.warn(`Firestore destination photo sync info: ${err?.message || err}`);
      return false;
    }
  },

  /**
   * Push current trip data to Firestore (single batched document write, no redundant sub-doc loops).
   */
  async pushTripToCloud(payload: TripPayload): Promise<boolean> {
    if (quotaExhausted) return false;
    try {
      const tripDocRef = doc(db, 'trips', SHARED_TRIP_DOC_ID);
      const cleanFlights = cleanUndefined(payload.flights || []);
      const cleanTrains = cleanUndefined(payload.trains || []);
      const cleanAccommodations = cleanUndefined(payload.accommodations || []);
      const cleanDocuments = cleanUndefined(payload.documents || []);
      const cleanItinerary = cleanUndefined(payload.itinerary || []);
      const cleanDestinationsList = cleanUndefined(payload.destinations || []);

      await setDoc(
        tripDocRef,
        {
          flights: cleanFlights,
          trains: cleanTrains,
          accommodations: cleanAccommodations,
          destinations: cleanDestinationsList,
          documents: cleanDocuments,
          itinerary: cleanItinerary,
          updatedAt: new Date().toISOString(),
          serverTime: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    } catch (err: any) {
      if (err?.code === 'resource-exhausted' || err?.message?.includes('resource-exhausted')) {
        quotaExhausted = true;
      }
      console.warn('Firestore trip sync info:', err?.message || err);
      return false;
    }
  },

  /**
   * Fetch current cloud data directly from server (bypassing cache),
   * merging any custom photos from the trip_photos collection.
   */
  async fetchCloudTrip(): Promise<TripPayload | null> {
    if (quotaExhausted) return null;
    try {
      // 1. Fetch any custom photos from trip_photos collection
      try {
        const photosColRef = collection(db, 'trip_photos');
        const photosSnap = await getDocs(photosColRef);
        photosSnap.forEach((docSnap) => {
          const pData = docSnap.data() as { id?: string; photoUrl?: string };
          const destId = pData.id || docSnap.id;
          if (pData.photoUrl) {
            photoCache.set(destId, pData.photoUrl);
          }
        });
      } catch (err: any) {
        if (err?.code === 'resource-exhausted' || err?.code === 'unavailable') {
          quotaExhausted = true;
        }
      }

      // 2. Fetch main trip document
      const tripDocRef = doc(db, 'trips', SHARED_TRIP_DOC_ID);
      let snap;
      try {
        snap = await getDoc(tripDocRef);
      } catch (err: any) {
        if (err?.code === 'resource-exhausted' || err?.code === 'unavailable') {
          quotaExhausted = true;
        }
        return null;
      }

      if (snap && snap.exists()) {
        const tripData = snap.data() as TripPayload;
        // Merge custom photos from cache
        const mergedDestinations = (tripData.destinations || []).map((dest) => {
          const cachedPhoto = photoCache.get(dest.id);
          return cachedPhoto ? { ...dest, heroImage: cachedPhoto } : dest;
        });

        return {
          ...tripData,
          destinations: mergedDestinations,
        };
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Verify Firestore connection
   */
  async testConnection(): Promise<boolean> {
    return validateFirestoreConnection();
  },
};
