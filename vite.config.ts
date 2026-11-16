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
    rolldownOptions: {
      input: {
        main: 'frontend/main.tsx',
        life: 'frontend/life-main.tsx',
        guide: 'frontend/guide-main.tsx',
        services: 'frontend/services-main.tsx',
        videos: 'frontend/videos-main.tsx',
        map: 'frontend/map-main.tsx',
        travel: 'frontend/travel-main.ts',
      },
      output: {
        // Keep the searchable reference data in a separate cacheable chunk.
        // These data-only modules have no runtime dependency on the guide UI.
        codeSplitting: { groups: [{
          name: 'everyday-guides',
          test: /[\\/]frontend[\\/]guide[\\/](?:everyday-(?:content|model)|(?:banking|commuter|loyalty|student-discounts)-guide)\.ts$/,
        }] },
      },
    },
  },
});
