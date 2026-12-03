import { isFirebaseConfigured } from '../config.js';
import { firestoreRepo } from './firestoreRepo.js';
import { localRepo } from './localRepo.js';

/** Per-user persistence: Firestore when configured, otherwise this browser (demo mode). */
export const repo = isFirebaseConfigured ? firestoreRepo : localRepo;
