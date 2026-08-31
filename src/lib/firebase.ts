import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setLogLevel } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Silence verbose internal Firestore network warnings when operating in offline/quota fallback
setLogLevel('silent');

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with specific databaseId if provided
const customDbId = (firebaseConfig as any).firestoreDatabaseId;
export const db = customDbId && customDbId !== '(default)'
  ? getFirestore(app, customDbId)
  : getFirestore(app);

// Validation test connection helper required by guidelines
export async function validateFirestoreConnection(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'trips', 'main-shared-trip'));
    return snap.exists();
  } catch {
    return false;
  }
}

export { app };

