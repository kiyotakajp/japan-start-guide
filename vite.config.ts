import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  base: '/react-assets/',
  build: {
    outDir: 'dist/client',
    manifest: true,
    sourcemap: false,
    target: 'es2022',
    rolldownOptions: { input: {
      main: 'frontend/main.tsx',
      guide: 'frontend/guide-main.tsx',
      services: 'frontend/services-main.tsx',
      map: 'frontend/map-main.tsx',
    } },
  },
});
