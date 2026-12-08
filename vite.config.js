import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: true,
    open: false,
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1600,
  },
});
