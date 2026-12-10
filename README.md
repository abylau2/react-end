# Zenith — Messier observing planner

Zenith plans a night of deep-sky observing over Almaty. It works out which of the 110 Messier objects are up tonight, when each one is highest, and lets you build an observing session, mark objects as observed and track your progress through the Messier list.

React end-term project.

**Live app:** https://react-end-coral.vercel.app

## Features

- **Catalog (primary entity, 110 records):** server-side search, 6 filters (type, season, constellation, brightness, apparent size, above 30° tonight), sorting by 5 fields with ascending or descending order, pagination with a configurable page size. All of it is synced to the URL with `useSearchParams`, and the search box is debounced.
- **Object details:** 10 fields, a tonight altitude chart, add to session, favorite, mark observed. Unknown IDs show a "There is no M120" page.
- **Sessions (secondary entity, full CRUD):** create, read, update and delete with validation, loading, error and success feedback. Changes persist after reload.
- **Custom business feature (third resource, session targets):** "Add to session" computes the object's visibility for that session's night: peak time, peak altitude, the window above 30°, a low-altitude flag and a moonlight flag. It saves a target, re-orders the night by peak time and updates the session totals. Changing a session's date recalculates every target. "Mark observed" writes the observing log.
- **Authentication:** Firebase Authentication. Signup has email validation, password confirmation and the rules 8+ characters, a number and a special character. Login, logout, persistent session, protected routes that redirect to Login and come back afterwards, loading and error states, and the user's name in the navigation.
- **Personal data:** favorites, sessions and the observing log are stored per user in Firestore. Guests keep favorites on the device, and they move into the account on login. `firestore.rules` stop users from reading other users' data.
- **Dashboard (Logbook):** a planisphere of the whole Messier list with your trail in the order found, 4 calculated statistics (plates seen, nights out, sessions planned, planned viewing), breakdowns by kind and by month, interactive filtering by month, kind highlighting with a link to the catalogue, and click-through to objects.
- **PWA:** manifest and icons, a Workbox service worker, a precached app shell, network-first caching for catalog lists, stale-while-revalidate for details, cache-first for images and fonts. Also an offline page, an online/offline indicator, an install prompt and a "new version" prompt (cache invalidation).

## Design

The interface is a printed star atlas in deep space, after Messier's own catalogue of 1781. Headings are set in Cormorant Garamond, the text in Instrument Sans. The home page is tonight's southern sky drawn as an engraved plate, with real photographs laid on it, twinkling stars and meteors; named stars open a card, red marks show their object under a glass. Catalogue plates focus like an eyepiece on hover and open into the object page like a camera iris (View Transitions API). Animation uses CSS transforms or one requestAnimationFrame loop that writes transforms directly, stops off screen and in hidden tabs, and respects `prefers-reduced-motion`.

## Tech stack

Vite, React 18, React Router 6 (nested routes, shared layouts, dynamic routes, `React.lazy` + `Suspense`), Context API, Firebase Auth + Firestore, Vercel serverless functions, vite-plugin-pwa (Workbox).

## Getting started

```bash
npm install
cp .env.example .env      # fill in the Firebase keys (see below)
npm run dev               # http://localhost:5173, the /api functions run inside Vite
npm run build && npm run preview   # production build with the service worker
```

Without Firebase keys the app runs in **demo mode**: accounts and data are kept in the browser, and a banner says so. Add the keys and it switches to Firebase automatically.

### Environment variables

| Name | Purpose |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase web app config |
| `VITE_FIREBASE_PROJECT_ID` | Firebase web app config |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase web app config |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase web app config |
| `VITE_FIREBASE_APP_ID` | Firebase web app config |
| `VITE_API_BASE_URL` | Optional. Catalog API origin; empty means the same origin (`/api`) |

### Firebase setup

1. Create a project at console.firebase.google.com and add a **Web app**. Copy its config into `.env` (and into Vercel → Settings → Environment Variables).
2. Authentication → Sign-in method → enable **Email/Password**.
3. Firestore Database → create a database, then publish the rules from `firestore.rules` (Rules tab, or `firebase deploy --only firestore:rules`).
4. Authentication → Settings → Authorized domains → add your Vercel domain.

### Deploy to Vercel

Push the repository to GitHub, import it in Vercel (framework: Vite), add the env variables and deploy. `vercel.json` serves the SPA and the `/api` functions from the same domain over HTTPS.

## API documentation

Base URL: `/api` (same origin). All responses are JSON. Errors look like `{ "error": { "status": 400, "message": "…" } }`.

### `GET /api/objects`

List of Messier objects. Search, filtering, sorting and pagination run on the server.

| Query | Type | Description |
|---|---|---|
| `q` | string | Search by name, number (`31`, `M31`), NGC, constellation, type or discoverer |
| `type` | csv | `galaxy`, `globular`, `open`, `nebula`, `planetary`, `other` |
| `constellation` | string | e.g. `Orion` |
| `season` | string | `winter`, `spring`, `summer`, `autumn` |
| `magMax` | number | Only objects brighter than this magnitude |
| `sizeMin` | number | Minimum apparent size, arcminutes |
| `visible` | `1` | Only objects above `minAlt` during the night |
| `night` | `YYYY-MM-DD` | Night to check (default: tonight) |
| `lat`, `lon`, `tz` | number | Observing site (default: Almaty, UTC+5 = `300`) |
| `minAlt` | number | Altitude limit for `visible`, default `30` |
| `sort` | string | `number`, `name`, `magnitude`, `size`, `distance` |
| `order` | string | `asc` or `desc` |
| `page` | number | Page number, from 1 |
| `limit` | number | Page size, 1–120 (default 12) |

Response:

```json
{
  "data": [{ "id": "M31", "number": 31, "name": "Andromeda Galaxy", "type": "galaxy", "typeLabel": "Spiral galaxy",
             "constellation": "Andromeda", "magnitude": 3.4, "size": [189.1, 61.7], "distanceLy": 2537494,
             "season": "autumn", "ra": 0.7123, "dec": 41.269, "image": "/objects/m31.jpg",
             "tonight": { "peakTime": "…", "peakAlt": 88, "aboveFrom": "…", "aboveTo": "…" } }],
  "meta": { "page": 1, "limit": 12, "total": 40, "totalPages": 4, "sort": "magnitude", "order": "asc", "night": "2026-12-03" },
  "facets": { "types": [], "seasons": [], "constellations": [], "sortFields": [] }
}
```

`tonight` is present only when `visible=1`.

### `GET /api/objects/:id`

Full record for one object: the list fields plus `ngc`, `morphology`, `discoveredBy`, `discoveryYear` and `imageCredit`. Returns `404` for an unknown ID (for example `M120`).

### `GET /api/stats`

Catalog-wide counts: `{ "data": { "total": 110, "byType": {…}, "constellations": 37 } }`.

### Firestore data model (per user)

| Path | Fields |
|---|---|
| `users/{uid}` | `displayName`, `email`, `createdAt` |
| `users/{uid}/sessions/{id}` | `name`, `date`, `startTime`, `location`, `notes`, `targetCount`, `plannedMinutes`, `createdAt`, `updatedAt` |
| `users/{uid}/sessions/{id}/targets/{objectId}` | `name`, `type`, `ra`, `dec`, `peakTime`, `peakAlt`, `aboveFrom`, `aboveTo`, `minutesAbove`, `low`, `moonUp`, `status` |
| `users/{uid}/favorites/{objectId}` | `name`, `type`, `image`, `size`, `ra`, `addedAt` |
| `users/{uid}/observations/{objectId}` | `name`, `type`, `observedAt`, `sessionId`, `notes` |

Full JSDoc schemas: `src/services/data/schemas.js`.

## Project structure

```
api/                    Vercel serverless functions (catalog API) + data
shared/astro.js         Astronomy maths shared by API and client
src/
  pages/                One file per page (lazy-loaded), sessions/ holds the nested routes
  layouts/              RootLayout, AuthLayout, ProtectedRoute
  components/           Reusable UI: ObjectCard (catalogue plate), NightPaths (objects crossing the night), Field, Pagination, States…
  features/atlas/       The engraved plate of tonight's sky (positions, star facts, live layer) and the Centaurus plate
  features/sky/ fx/     Sign-in sky, 404 black hole, night vision mode
  context/              AuthContext, UserDataContext (favorites + log), ToastContext
  hooks/                useDebounce, useFetch, useCatalogQuery, useSessions, useSessionPlan, useOnlineStatus…
  services/             API client, Firebase, auth and data adapters, planner (business logic), storage
  styles/               Tokens, base and shared component styles
```

Rules followed: components only render and handle input. Requests, caching, persistence and business logic live in `services/` and `hooks/`. `localStorage` is touched only in `src/services/storage.js` (checked by `npm run lint`).

### Custom hooks

- `useDebounce`: debounced value for the search box.
- `useFetch`: loading, error and data states with abort and out-of-order protection.
- `useCatalogQuery`: URL-synced search, filters, sorting and pagination.
- `useSessions`: sessions CRUD.
- `useSessionPlan` / `useAddToSession`: the business logic for adding, ordering and observing targets.
- `useOnlineStatus`, `useInstallPrompt`, `useNight`, `useDocumentTitle`, `useReducedMotion`.

## Credits

Object images are Stellarium nebula textures; each photographer is shown on the object's page. Coordinates, sizes and distances are from the Stellarium DSO catalog; discovery data is from the SEDS Messier database via Stellarium.
