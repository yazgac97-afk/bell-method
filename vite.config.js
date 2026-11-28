import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import fs from 'fs';
// single source of truth for the version label shown in the app (11.0)
const ver = JSON.parse(fs.readFileSync('./android/version.json', 'utf8'));
export default defineConfig({
  base: './',
  plugins: [preact()],
  esbuild: { charset: 'utf8' },
  define: { __APP_VERSION__: JSON.stringify(ver.name), __APP_BUILD__: JSON.stringify(ver.code) },
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
});
