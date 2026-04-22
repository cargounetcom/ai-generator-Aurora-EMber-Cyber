import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromCache, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);

// Connectivity Test
async function testConnection() {
  try {
    await getDocFromServer(doc(db, '_internal_', 'probe'));
  } catch (error: any) {
    if (error.message?.includes('the client is offline')) {
      console.warn("Cortex Foundry: Neural link offline. Check Firebase configuration.");
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}
