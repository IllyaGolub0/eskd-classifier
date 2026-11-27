import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    // Keep public/media served cleanly; vite copies public/ into dist/
    copyPublicDir: true,
    sourcemap: false,
  },
});
