import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({ plugins: [react(), tailwind(), VitePWA({
  registerType: 'autoUpdate',
  workbox: { globPatterns: ['**/*.{js,mjs,css,html,png}'], maximumFileSizeToCacheInBytes: 4_000_000, navigateFallbackDenylist: [/^\/api\//] },
  manifest: { name: 'PrépaLex X', short_name: 'PrépaLex', lang: 'fr', display: 'fullscreen', start_url: '/', theme_color: '#12162b', background_color: '#12162b',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }
})] })
