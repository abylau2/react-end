/**
 * Data models stored per user. In Firebase they live under users/{uid}/…; in demo mode in this browser.
 *
 * @typedef {Object} Session            users/{uid}/sessions/{id}
 * @property {string} id
 * @property {string} name              3–80 characters
 * @property {string} date              YYYY-MM-DD, the evening the night starts
 * @property {string} startTime         HH:MM local time
 * @property {string} location          free text, e.g. "Kok-Zhailau"
 * @property {string} notes             up to 300 characters
 * @property {number} targetCount       kept in sync by the planner
 * @property {number} plannedMinutes    sum of minutes each target spends above 30°
 * @property {string} createdAt         ISO timestamp
 * @property {string} updatedAt         ISO timestamp
 *
 * @typedef {Object} Target             users/{uid}/sessions/{id}/targets/{objectId}
 * @property {string} objectId          e.g. "M31"
 * @property {string} name
 * @property {string} type
 * @property {string|null} image
 * @property {number} ra                hours
 * @property {number} dec               degrees
 * @property {string} peakTime          ISO time of highest altitude during the night
 * @property {number} peakAlt           degrees
 * @property {string|null} aboveFrom    ISO time it rises above 30°
 * @property {string|null} aboveTo      ISO time it sinks below 30°
 * @property {number} minutesAbove
 * @property {boolean} low              never clears 30° during the night
 * @property {boolean} moonUp           the Moon is up at the object's peak
 * @property {'planned'|'observed'} status
 * @property {string} addedAt
 *
 * @typedef {Object} Favorite           users/{uid}/favorites/{objectId}
 * @property {string} objectId
 * @property {string} name
 * @property {string} type
 * @property {string|null} image
 * @property {number[]|null} size       arcminutes
 * @property {number} ra
 * @property {string} addedAt
 *
 * @typedef {Object} Observation        users/{uid}/observations/{objectId}
 * @property {string} objectId
 * @property {string} name
 * @property {string} type
 * @property {string|null} image
 * @property {string} observedAt        ISO timestamp
 * @property {string|null} sessionId
 * @property {string} notes
 */
export {};
