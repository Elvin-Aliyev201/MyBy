import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          const marker = '/node_modules/';
          const markerIndex = normalizedId.lastIndexOf(marker);
          if (markerIndex === -1) {
            return undefined;
          }
          const pkgPath = normalizedId.slice(markerIndex + marker.length);
          const segments = pkgPath.split('/');
          const pkgName = pkgPath.startsWith('@') ? `${segments[0]}/${segments[1]}` : segments[0];

          if (pkgName === 'react' || pkgName === 'react-dom' || pkgName === 'react-router-dom' || pkgName === 'scheduler') {
            return 'vendor-react';
          }
          if (pkgName === '@tanstack/react-query' || pkgName === 'axios' || pkgName === 'zustand') {
            return 'vendor-data';
          }
          if (pkgName === 'lucide-react' || pkgName === 'sonner') {
            return 'vendor-ui';
          }
          if (pkgName === 'react-hook-form' || pkgName === 'zod' || pkgName === '@hookform/resolvers') {
            return 'vendor-forms';
          }
          if (pkgName === 'three') {
            return 'vendor-three';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5095',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5095',
        changeOrigin: true,
      },
    },
  },
});
