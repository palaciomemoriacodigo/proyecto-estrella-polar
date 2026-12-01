import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { serviceWorker } from './sw-plugin';

// GitHub Pages publica en https://palaciomemoriacodigo.github.io/proyecto-estrella-polar/
export default defineConfig({
  base: '/proyecto-estrella-polar/',
  plugins: [svelte(), serviceWorker()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { include: ['src/**/*.test.ts'] },
});
