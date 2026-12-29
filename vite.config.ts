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

export function createPwaManifest(publicBase: string) {
  return {
    name: '番茄轉一刻',
    short_name: '番茄轉一刻',
    description: '番茄轉一刻（Pomodoro Dial）：轉動機械圓盤設定時間的番茄鐘',
    theme_color: '#f3f1ec',
    background_color: '#f3f1ec',
    display: 'standalone' as const,
    orientation: 'portrait-primary' as const,
    start_url: publicBase,
    scope: publicBase,
    lang: 'zh-Hant',
    icons: [
      {
        src: 'icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: 'icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: 'icons/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: 'icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  };
}

export default defineConfig(({ command, mode }) => {
  const base = resolvePublicBase(command, mode);

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: createPwaManifest(base),
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,txt}'],
          globIgnores: ['icons/icon-*.png', 'icons/*-source.png'],
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          importScripts: ['sw-notifications.js'],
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
