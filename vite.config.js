import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import apiDevServer from './scripts/api-dev-server.js';

export default defineConfig({
  plugins: [
    react(),
    // Serves the same /api functions that Vercel deploys, so `npm run dev` and `npm run preview` work locally.
    apiDevServer(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Zenith — Messier observing planner',
        short_name: 'Zenith',
        description: 'Plan a night of deep-sky observing over Almaty and keep a log of the Messier objects you find.',
        theme_color: '#060913',
        background_color: '#060913',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['objects/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Catalog lists: try the network first so filters stay fresh, fall back to the last answer offline.
            urlPattern: ({ url }) => url.pathname === '/api/objects',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-objects',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [200] }
            }
          },
          {
            // Object details rarely change: answer from cache at once and refresh in the background.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/objects/') || url.pathname === '/api/stats',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'api-object-details',
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [200] }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/objects/'),
            handler: 'CacheFirst',
            options: { cacheName: 'object-images', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' }
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } }
          }
        ]
      }
    })
  ]
});
