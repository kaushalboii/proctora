import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, Functions } from 'firebase/functions';
import { getStorage, connectStorageEmulator, FirebaseStorage } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

// Public Firebase Web App identifiers for proctora-assesment (override via VITE_FIREBASE_* env vars)
const DEFAULT_PUBLIC_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCnZRgSh_r-X80oK5eXfHaA6SgbOKZqAbM',
  authDomain: 'proctora-assesment.firebaseapp.com',
  projectId: 'proctora-assesment',
  storageBucket: 'proctora-assesment.firebasestorage.app',
  messagingSenderId: '737241839658',
  appId: '1:737241839658:web:5f9518d852a72468e52b53',
  measurementId: 'G-SL2SCERMVJ',
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey,
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_PUBLIC_FIREBASE_CONFIG.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PUBLIC_FIREBASE_CONFIG.projectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_PUBLIC_FIREBASE_CONFIG.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    DEFAULT_PUBLIC_FIREBASE_CONFIG.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || DEFAULT_PUBLIC_FIREBASE_CONFIG.appId,
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || DEFAULT_PUBLIC_FIREBASE_CONFIG.measurementId,
};

export const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';
export const forceDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';
export const useCloudFunctions =
  useEmulators || import.meta.env.VITE_USE_CLOUD_FUNCTIONS === 'true';

export const isFirebaseConfigured =
  !forceDemoMode &&
  Boolean((firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId) || useEmulators);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let functions: Functions | null = null;
let storage: FirebaseStorage | null = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  const effectiveConfig =
    useEmulators && !import.meta.env.VITE_FIREBASE_API_KEY
      ? {
          apiKey: 'demo-emulator-api-key',
          authDomain: 'proctora-emulator.firebaseapp.com',
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'proctora-emulator',
          storageBucket: 'proctora-emulator.appspot.com',
          messagingSenderId: '000000000000',
          appId: '1:000000000000:web:proctoraemulator',
        }
      : firebaseConfig;

  app = getApps().length ? getApps()[0] : initializeApp(effectiveConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  functions = getFunctions(app);
  storage = getStorage(app);

  const recaptchaKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY;
  if (recaptchaKey && typeof window !== 'undefined' && !useEmulators) {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  if (useEmulators && !emulatorsConnected) {
    emulatorsConnected = true;
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
  }
}

export { app, auth, db, functions, storage, firebaseConfig };
