// Red "night vision" mode, the way observers dim their screens at the eyepiece.
// A tiny external store so any component can read it with useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import { storage } from '../../services/storage.js';

const listeners = new Set();
let on = false;

function apply() { document.documentElement.classList.toggle('night', on); }

export function initNightVision() {
  on = Boolean(storage.get('nightVision', false));
  apply();
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    toggleNightVision();
  });
}
export function toggleNightVision() {
  on = !on; storage.set('nightVision', on); apply();
  listeners.forEach((l) => l());
}
export function useNightVision() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => on, () => false);
}
