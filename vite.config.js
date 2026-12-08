import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: false,
  server: { host: '127.0.0.1', port: 5500 },
  build: {
    rollupOptions: {
      input: {
        index: resolve(process.cwd(), 'index.html'),
        d1: resolve(process.cwd(), 'd1.html'),
        d2: resolve(process.cwd(), 'd2.html'),
        d3: resolve(process.cwd(), 'd3.html'),
      },
    },
  },
});
