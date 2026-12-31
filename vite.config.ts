import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['art/calice-marajoara.png'],
      manifest: {
        name: 'Cálice de Brasa — Dark Brazilian Folklore Roguelite',
        short_name: 'Cálice de Brasa',
        description:
          'Roguelite por turnos de Folclore Brasileiro Sombrio com o Cálice Marajoara.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#0b0e14',
        theme_color: '#0b0e14',
        icons: [
          {
            src: './art/calice-marajoara.png',
            sizes: '256x256',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,webmanifest,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: './index.html',
        runtimeCaching: [
          {
            urlPattern: /\/art\/.*\.(?:png|jpg|jpeg|webp)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'calice-art',
              expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (
            norm.includes('/node_modules/react/') ||
            norm.includes('/node_modules/react-dom/') ||
            norm.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (norm.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (norm.includes('/src/data/') || norm.endsWith('/src/game/data.ts')) {
            return 'game-data';
          }
          if (norm.includes('/src/game/')) {
            return 'game-engine';
          }
          return undefined;
        },
      },
    },
  },
});
