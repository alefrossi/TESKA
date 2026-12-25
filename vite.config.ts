import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Sve se pakuje u jedan index.html: otvara se dvoklikom, bez servera i bez interneta.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  server: { port: 5174, strictPort: true }, // 5173 koristi ENERGYLAB
  build: { outDir: 'dist', chunkSizeWarningLimit: 6000, assetsInlineLimit: 100_000_000 },
});
