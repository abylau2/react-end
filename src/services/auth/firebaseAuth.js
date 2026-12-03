// Firebase Authentication adapter. Sessions persist across reloads (browserLocalPersistence).
import { getFirebase } from '../firebase.js';

const MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists. Log in instead.',
  'auth/invalid-credential': "That email and password don't match an account. Check both and try again.",
  'auth/wrong-password': "That email and password don't match an account. Check both and try again.",
  'auth/user-not-found': "That email and password don't match an account. Check both and try again.",
  'auth/invalid-email': 'Enter an email address like name@example.com.',
  'auth/weak-password': 'Choose a stronger password.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute, then try again.',
  'auth/network-request-failed': 'No connection. Check your network and try again.'
};
const friendly = (err) => Object.assign(new Error(MESSAGES[err.code] || 'Something went wrong. Try again.'), { code: err.code });
const toUser = (u) => (u ? { uid: u.uid, email: u.email, displayName: u.displayName || u.email.split('@')[0], createdAt: u.metadata?.creationTime, provider: 'firebase' } : null);

export const firebaseAuth = {
  onChange(cb) {
    let unsub = () => {};
    let cancelled = false;
    getFirebase().then(({ auth, authMod }) => {
      if (cancelled) return;
      unsub = authMod.onAuthStateChanged(auth, (u) => cb(toUser(u)));
    }).catch(() => cb(null));
    return () => { cancelled = true; unsub(); };
  },
  async signUp({ displayName, email, password }) {
    const { auth, authMod, db, fsMod } = await getFirebase();
    try {
      const cred = await authMod.createUserWithEmailAndPassword(auth, email.trim(), password);
      await authMod.updateProfile(cred.user, { displayName: displayName.trim() });
      await fsMod.setDoc(fsMod.doc(db, 'users', cred.user.uid), { displayName: displayName.trim(), email: cred.user.email, createdAt: fsMod.serverTimestamp() });
      return toUser({ ...cred.user, displayName: displayName.trim() });
    } catch (err) {
      throw friendly(err);
    }
  },
  async signIn({ email, password }) {
    const { auth, authMod } = await getFirebase();
    try {
      return toUser((await authMod.signInWithEmailAndPassword(auth, email.trim(), password)).user);
    } catch (err) {
      throw friendly(err);
    }
  },
  async signOut() {
    const { auth, authMod } = await getFirebase();
    await authMod.signOut(auth);
  },
  async updateName(displayName) {
    const { auth, authMod, db, fsMod } = await getFirebase();
    await authMod.updateProfile(auth.currentUser, { displayName: displayName.trim() });
    await fsMod.setDoc(fsMod.doc(db, 'users', auth.currentUser.uid), { displayName: displayName.trim() }, { merge: true });
    await auth.currentUser.reload();
  }
};
