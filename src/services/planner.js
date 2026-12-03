// Business logic for the custom feature: placing a catalog object into an observing session.
// It works out when the object is highest that night, when it clears 30°, and whether the Moon interferes.
import { nightInfo, objectNight, moonPosition, altitude } from '../../shared/astro.js';
import { SITE } from './config.js';

export const MIN_ALT = 30;

/** Build a Target record for an object on the session's night. */
export function planTarget(object, session, site = SITE) {
  const night = nightInfo(session.date, site);
  const v = objectNight(object, night, site, MIN_ALT);
  const moon = moonPosition(v.peakTime);
  const moonUp = altitude(moon.ra, moon.dec, v.peakTime, site.lat, site.lon) > 0 && night.moonIllumination > 0.25;
  return {
    objectId: object.id,
    name: object.name || object.id,
    type: object.type,
    image: object.image || null,
    ra: object.ra,
    dec: object.dec,
    magnitude: object.magnitude ?? null,
    peakTime: v.peakTime.toISOString(),
    peakAlt: v.peakAlt,
    aboveFrom: v.aboveFrom ? v.aboveFrom.toISOString() : null,
    aboveTo: v.aboveTo ? v.aboveTo.toISOString() : null,
    minutesAbove: v.minutesAbove,
    low: !v.visible,
    moonUp,
    status: 'planned',
    addedAt: new Date().toISOString()
  };
}

/** Observing order: by the time each object is highest. */
export const orderTargets = (targets) => targets.slice().sort((a, b) => new Date(a.peakTime) - new Date(b.peakTime));

export function summarize(targets) {
  return {
    targetCount: targets.length,
    plannedMinutes: targets.reduce((sum, t) => sum + (t.minutesAbove || 0), 0)
  };
}

/** Recalculate every target when a session moves to another date. */
export function replan(targets, session, site = SITE) {
  return targets.map((t) => ({ ...planTarget({ id: t.objectId, name: t.name, type: t.type, image: t.image, ra: t.ra, dec: t.dec, magnitude: t.magnitude }, session, site), status: t.status, addedAt: t.addedAt }));
}
