import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/compass.svg'],
      manifest: {
        name: 'Roam — Personal Travel Atlas',
        short_name: 'Roam',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#F5F1E8',
        theme_color: '#203D34',
        icons: [192, 512].map((n) => ({
          src: 'icons/compass-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
          purpose: 'any',
        })),
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,woff2,json,geojson,webp,svg,png,txt}'],
        maximumFileSizeToCacheInBytes: 5000000,
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    rollupOptions: { output: { manualChunks: { maplibre: ['maplibre-gl'] } } },
    chunkSizeWarningLimit: 1200,
  },
})
