import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // react-helmet-async é CommonJS: empacota no build de pré-renderização
  ssr: { noExternal: ['react-helmet-async'] },
  build: {
    rollupOptions: {
      input: { main: 'index.html', app: 'app.html' },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Navegação offline cai na casca do app, não na landing pré-renderizada
        navigateFallback: '/app.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
      // ISSO AQUI FORÇA O PWA A FUNCIONAR NO LOCALHOST
      devOptions: {
        enabled: true
      },
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'UltraOrça',
        short_name: 'UltraOrça',
        description: 'Gerador de Orçamentos Profissionais',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})