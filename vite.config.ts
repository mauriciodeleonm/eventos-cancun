import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { configDefaults } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt'],
      devOptions: { enabled: true },
      manifest: {
        name: 'Eventos Cancún',
        short_name: 'Eventos Cancún',
        lang: 'es',
        description:
          'Descubre los eventos de la semana y del mes en Cancún: deportivos, culturales, musicales, gastronómicos y familiares.',
        theme_color: '#9184d9',
        background_color: '#161826',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/pwa-512x512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    // Excluye las pruebas de las skills de agentes de IA instaladas en .agents/.claude
    // (no son parte del proyecto, nunca se commitean — ver .git/info/exclude).
    exclude: [...configDefaults.exclude, '.agents/**', '.claude/**'],
    // Pruebas deterministas: ignoran cualquier .env* local (ej. VITE_DATA_SOURCE=sheet
    // para probar la integración a mano) y siempre corren contra el mock data.
    env: {
      VITE_DATA_SOURCE: 'mock',
      VITE_EVENTS_CSV_URL: '',
    },
  },
});
