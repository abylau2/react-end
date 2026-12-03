// Fails if any file outside src/services touches localStorage directly (a project rule).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const bad = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(jsx?|tsx?)$/.test(f) && !p.includes('services') && readFileSync(p, 'utf8').includes('localStorage')) bad.push(p); });
walk('src');
if (bad.length) { console.error('Direct localStorage use found in:', bad); process.exit(1); }
console.log('OK: localStorage is only used inside src/services.');
