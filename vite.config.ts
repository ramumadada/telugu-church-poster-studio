import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'fonts/LICENSES.txt',
        'bible/books.json',
        'bible/curated-verses.json',
      ],
      manifest: {
        name: 'Telugu Church Poster Studio',
        short_name: 'Church Posters',
        description:
          'Free mobile-first Telugu Unicode church poster & WhatsApp flyer generator. Offline-ready, zero ads, zero watermarks.',
        theme_color: '#102447',
        background_color: '#f7f4ed',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        id: '/',
        dir: 'ltr',
        lang: 'te-IN',
        categories: ['utilities', 'productivity', 'design'],
        shortcuts: [
          {
            name: 'Sunday Worship',
            short_name: 'ఆదివారపు ఆరాధన',
            description:
              'Design a Telugu Sunday Worship service poster & WhatsApp flyer',
            url: '/?template=sunday-worship',
            icons: [
              {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
              },
            ],
          },
          {
            name: 'Fast Prayer / Upavasa',
            short_name: 'ఉపవాస ప్రార్థన',
            description:
              'Design a Telugu Fasting Prayer (ఉపవాస ప్రార్థన) flyer',
            url: '/?template=fasting-prayer',
            icons: [
              {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
              },
            ],
          },
          {
            name: 'Sermon Takeaway',
            short_name: 'వాక్య సారాంశం',
            description:
              'Design a Telugu Sermon Takeaway quote card for WhatsApp',
            url: '/?template=sermon-takeaway',
            icons: [
              {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
              },
            ],
          },
        ],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['icons/*.png', 'icons/*.svg', 'og-poster-studio.png'],
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^template$/],
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/robots\.txt$/,
          /^\/sitemap\.xml$/,
          /^\/llms\.txt$/,
          /^\/llms-full\.txt$/,
          /^\/og-poster-studio\.png$/,
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/bible\/.+\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'telugu-bible-books-v1',
              expiration: {
                maxEntries: 150,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/fonts\/.+\.woff2$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'telugu-fonts-v1',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react', 'idb'],
        },
      },
    },
  },
});
