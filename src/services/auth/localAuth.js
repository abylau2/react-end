// Demo-mode authentication, used only when Firebase keys are missing.
// Accounts live in this browser; passwords are stored as SHA-256 hashes, never in plain text.
import { storage } from '../storage.js';

const USERS = 'demo.users';
const SESSION = 'demo.session';
const listeners = new Set();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const publicUser = (u) => (u ? { uid: u.uid, email: u.email, displayName: u.displayName, createdAt: u.createdAt, provider: 'demo' } : null);
function current() {
  const uid = storage.get(SESSION);
  const users = storage.get(USERS, {});
  return publicUser(Object.values(users).find((u) => u.uid === uid));
}
const emit = () => listeners.forEach((cb) => cb(current()));

export const localAuth = {
  onChange(cb) {
    listeners.add(cb);
    setTimeout(() => cb(current()), 150);
    return () => listeners.delete(cb);
  },
  async signUp({ displayName, email, password }) {
    await wait(700);
    const users = storage.get(USERS, {});
    const key = email.trim().toLowerCase();
    if (users[key]) throw Object.assign(new Error('An account with this email already exists. Log in instead.'), { code: 'email-in-use' });
    const user = { uid: 'demo-' + crypto.randomUUID(), email: key, displayName: displayName.trim(), createdAt: new Date().toISOString(), hash: await hash(password) };
    storage.set(USERS, { ...users, [key]: user });
    storage.set(SESSION, user.uid);
    emit();
    return publicUser(user);
  },
  async signIn({ email, password }) {
    await wait(600);
    const user = storage.get(USERS, {})[email.trim().toLowerCase()];
    if (!user || user.hash !== (await hash(password))) {
      throw Object.assign(new Error("That email and password don't match an account. Check both and try again."), { code: 'invalid-credential' });
    }
    storage.set(SESSION, user.uid);
    emit();
    return publicUser(user);
  },
  async signOut() {
    await wait(200);
    storage.remove(SESSION);
    emit();
  },
  async updateName(displayName) {
    const users = storage.get(USERS, {});
    const uid = storage.get(SESSION);
    const key = Object.keys(users).find((k) => users[k].uid === uid);
    if (!key) throw new Error('Not signed in');
    users[key].displayName = displayName.trim();
    storage.set(USERS, users);
    emit();
  }
};
