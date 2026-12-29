/// <reference types="vitest" />

import legacy from '@vitejs/plugin-legacy'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [
    vue(),
    legacy(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [
        'favicon.png',
        'promptual-logo.png',
        'manifest.webmanifest',
        'icons/*.webp',
        'icons/apple-touch-icon-*.png',
      ],
      manifest: false,
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
        globPatterns: ['**/*.{js,css,html,woff2}'],
        globIgnores: ['**/*-legacy-*.js'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/promptual\.puntuale\.nl\/jsonapi\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'promptual-api',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              networkTimeoutSeconds: 5,
            },
          },
          {
            urlPattern: /^https:\/\/promptual\.puntuale\.nl\/sites\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'promptual-images',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      treeshake: {
        // Ionic Vue registers each used element via its exported defineCustomElement.
        moduleSideEffects: [
          { test: /@ionic\/core\/components\/ion-[\w-]+\.js$/, sideEffects: false },
        ],
      },
      output: {
        codeSplitting: {
          groups: [
            { name: 'vue-runtime', test: /node_modules\/(?:@vue|vue|vue-router|pinia)\// },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/jsonapi': {
        target: 'https://promptual.puntuale.nl',
        changeOrigin: true,
        secure: true,
      },
      '/sites': {
        target: 'https://promptual.puntuale.nl',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom'
  }
})
