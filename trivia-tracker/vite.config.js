import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const palette = JSON.parse(readFileSync(new URL('./src/palette.json', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Tigu-Tiguay Trivia Tracker',
        short_name: 'Tigu-Tiguay',
        description: 'Trivia night score tracker for Borongan trivia events',
        theme_color: palette.header,
        background_color: palette.background,
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
