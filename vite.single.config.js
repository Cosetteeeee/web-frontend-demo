import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'node:path';

/**
 * 单文件构建：把 JS / CSS / JSON / 字体全部内联进一个 HTML，
 * 生成 `single/index.html`，复制成仓库根目录的 `d1.html` 后可直接双击打开。
 */
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  publicDir: false,
  build: {
    outDir: 'single',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: {
      input: { main: resolve(process.cwd(), 'index.html') },
      output: { inlineDynamicImports: true },
    },
  },
});
