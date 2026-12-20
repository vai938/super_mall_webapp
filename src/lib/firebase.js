// Firebase is optional. When the VITE_FIREBASE_* variables are missing the app
// runs in demo mode and never loads the Firebase SDK.
const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const REQUIRED_KEYS = ["apiKey", "authDomain", "projectId", "appId"];

export const isFirebaseConfigured = REQUIRED_KEYS.every(
  (key) => typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim() !== ""
);

let servicesPromise = null;

/**
 * Lazily initialises Firebase and returns the app, Firestore and Auth
 * instances plus the SDK modules, so callers don't import Firebase eagerly.
 */
export function getFirebase() {
  if (!isFirebaseConfigured) {
    return Promise.reject(new Error("Firebase is not configured."));
  }
  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [appSdk, firestore, auth] = await Promise.all([
        import("firebase/app"),
        import("firebase/firestore"),
        import("firebase/auth"),
      ]);
      const app = appSdk.getApps()[0] || appSdk.initializeApp(firebaseConfig);
      return {
        app,
        db: firestore.getFirestore(app),
        auth: auth.getAuth(app),
        firestore,
        authSdk: auth,
      };
    })().catch((error) => {
      servicesPromise = null;
      throw error;
    });
  }
  return servicesPromise;
}

/** Rejects if `promise` does not settle within `ms`. */
export function withTimeout(promise, ms = 12000, message = "The request timed out.") {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
