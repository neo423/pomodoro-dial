/// <reference types="vitest/config" />

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export function resolvePublicBase(command: 'serve' | 'build', mode: string): string {
  if (command !== 'build' || mode === 'cloudflare') {
    return '/';
  }

  return '/pomodoro-dial/';
}

export default defineConfig(({ command, mode }) => {
  const base = resolvePublicBase(command, mode);

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/apple-touch-icon.png'],
        manifest: {
          name: 'Pomodoro Dial',
          short_name: 'Pomodoro',
          description: '以機械圓盤設定與專注的番茄倒數計時器',
          theme_color: '#f3f1ec',
          background_color: '#f3f1ec',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: base,
          scope: base,
          lang: 'zh-Hant',
          icons: [
            {
              src: `${base}icons/icon-192.png`,
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: `${base}icons/icon-512.png`,
              sizes: '512x512',
              type: 'image/png'
            },
            {
              src: `${base}icons/icon-maskable-512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,txt}'],
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          skipWaiting: true,
          clientsClaim: true
        }
      })
    ],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      css: true,
      restoreMocks: true
    }
  };
});
