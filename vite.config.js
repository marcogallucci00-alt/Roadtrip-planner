import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves project sites from /<repo-name>/, not from the domain
// root, so every absolute asset path (base, manifest icons, PWA scope) has
// to be prefixed with it consistently.
const BASE_PATH = '/Roadtrip-planner/'

// https://vite.dev/config/
export default defineConfig({
  base: BASE_PATH,
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'RoadTrip Planner',
        short_name: 'RoadTrip',
        description: 'Pianifica road trip: tappe, giorni, mappa e costi del tuo veicolo, tutto offline.',
        theme_color: '#e8391d',
        background_color: '#f5f5f3',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: BASE_PATH,
        scope: BASE_PATH,
        lang: 'it',
        icons: [
          { src: `${BASE_PATH}icons/icon-72.png`, sizes: '72x72', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-96.png`, sizes: '96x96', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-128.png`, sizes: '128x128', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-144.png`, sizes: '144x144', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-152.png`, sizes: '152x152', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${BASE_PATH}icons/icon-384.png`, sizes: '384x384', type: 'image/png' },
          { src: `${BASE_PATH}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${BASE_PATH}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            // Esri gray-canvas basemap tiles: cache what's been seen so the map still shows visited areas offline.
            urlPattern: /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/Canvas\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 4000, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Nominatim geocoding results: short-lived cache, network is authoritative when available.
            urlPattern: /^https:\/\/nominatim\.openstreetmap\.org\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'nominatim-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
              networkTimeoutSeconds: 8,
            },
          },
          {
            // OpenRouteService: its directions calls are POSTs, which are never
            // cached here — legs are cached per provider in IndexedDB instead.
            urlPattern: /^https:\/\/api\.heigit\.org\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            // OSRM route results: cache so previously computed legs still render offline.
            urlPattern: /^https:\/\/router\.project-osrm\.org\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'osrm-cache',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
              networkTimeoutSeconds: 8,
            },
          },
          {
            // Open-Meteo forecasts: short cache so a recently-seen forecast still shows offline.
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'weather-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 6 },
              cacheableResponse: { statuses: [0, 200] },
              networkTimeoutSeconds: 8,
            },
          },
        ],
      },
    }),
  ],
})
