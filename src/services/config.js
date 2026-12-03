import { ALMATY } from '../../shared/astro.js';

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

/** True when Firebase keys are present. Without them the app runs in demo mode (browser-only storage). */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export const API_BASE_URL = (env.VITE_API_BASE_URL || '').replace(/\/$/, '');

/** Observing site used for every visibility calculation. */
export const SITE = ALMATY;
