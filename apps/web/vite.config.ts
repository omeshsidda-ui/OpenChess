import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('/dexie')) {
            return 'vendor-dexie';
          }
          if (
            id.includes('/chess.js/') ||
            id.includes('/@mliebelt/pgn-parser/')
          ) {
            return 'vendor-chess';
          }
          if (id.includes('/react-chessboard/')) {
            return 'vendor-board';
          }
        },
      },
    },
  },
});
