import { firebaseConfig, isFirebaseConfigured } from './config.js';

let appPromise = null;

/** Lazily initialise Firebase so demo mode never downloads the SDK. */
export function getFirebase() {
  if (!isFirebaseConfigured) return Promise.reject(new Error('Firebase is not configured'));
  if (!appPromise) {
    appPromise = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]).then(
      ([appMod, authMod, fsMod]) => {
        const app = appMod.initializeApp(firebaseConfig);
        const auth = authMod.getAuth(app);
        const db = fsMod.initializeFirestore(app, {
          localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() })
        });
        return { app, auth, db, authMod, fsMod };
      }
    );
  }
  return appPromise;
}
