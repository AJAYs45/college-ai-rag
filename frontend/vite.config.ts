import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    // The FastAPI backend already allows the Vite origin via CORS, so calls go
    // out directly to VITE_API_BASE_URL. The proxy below is an optional
    // same-origin fallback: set VITE_API_BASE_URL=/proxy to route through it.
    proxy: {
      '/proxy': {
        target: process.env.VITE_BACKEND_ORIGIN || 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/proxy/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
