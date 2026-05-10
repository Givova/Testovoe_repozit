import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: 'apps/frontend',
  build: {
    outDir: '../../dist/apps/frontend',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
});
