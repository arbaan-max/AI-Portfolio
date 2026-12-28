import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    // The lazily loaded three.js chunk is ~535 kB minified (~140 kB gzip); everything else is far smaller.
    chunkSizeWarningLimit: 600,
  },
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
});
