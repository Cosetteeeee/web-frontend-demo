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
        main: resolve(process.cwd(), 'index.html'),
        d1: resolve(process.cwd(), 'src/d1.html'),
      },
    },
  },
});
