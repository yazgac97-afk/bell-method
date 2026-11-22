import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
export default defineConfig({
  base: './',
  plugins: [preact()],
  esbuild: { charset: 'utf8' },
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
});
