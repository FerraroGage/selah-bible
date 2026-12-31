import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// NATIVE=1 builds the bundle that goes inside the Android/iOS app: no service worker, and no PDFs
// (those are large; the app downloads them from the website instead, see VITE_PDF_BASE).
const native = process.env.NATIVE === '1';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  base: './',
  plugins: [
    react(),
    !native && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/icon.svg'],
      manifest: {
        name: 'Selah Bible',
        short_name: 'Selah',
        description: 'Read and listen to the Bible. Stories, people of character and a verse for every day.',
        theme_color: '#fbf8f2',
        background_color: '#fbf8f2',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Verse of the day', url: './#/today' },
          { name: 'Continue reading', url: './#/read' },
          { name: 'Reading plans', url: './#/plans' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*-latin-*.woff2', '**/*-latin-ext-*.woff2', 'data/index.json', 'data/BSB.json'],
        globIgnores: ['pdf/**'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [
          { urlPattern: /\/data\/[A-Z0-9]+\.json$/, handler: 'CacheFirst', options: { cacheName: 'bibles', expiration: { maxEntries: 200 } } },
          // letters for Russian, Vietnamese and others, kept once they have been needed
          { urlPattern: /\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'letters', expiration: { maxEntries: 40 } } },
        ],
      },
    }),
  ].filter(Boolean),
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
