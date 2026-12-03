// Picks Firebase when it is configured, otherwise the browser-only demo adapter.
import { isFirebaseConfigured } from '../config.js';
import { firebaseAuth } from './firebaseAuth.js';
import { localAuth } from './localAuth.js';

export const authService = isFirebaseConfigured ? firebaseAuth : localAuth;
export const authMode = isFirebaseConfigured ? 'firebase' : 'demo';
