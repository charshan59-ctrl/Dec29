import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/')) {
            if (/\/(recharts|d3-[^/]+|victory-vendor|lodash|react-smooth|decimal.js-light|eventemitter3)\//.test(id)) return 'charts';
            if (/\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion';
            if (/\/(react|react-dom|react-router|react-router-dom|scheduler|@remix-run)\//.test(id)) return 'react-vendor';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  test: {
    environment: 'node',
    globals: true,
  },
});
