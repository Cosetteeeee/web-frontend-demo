import { copyFileSync, existsSync } from 'node:fs';

/**
 * 构建收尾：
 * 1) 把单文件版本复制到仓库根目录的 d1.html（可直接双击打开）
 * 2) 复制到 dist/d1.html，让 dist/src/d1.html 的跳转在部署后也成立
 */
const source = 'single/index.html';
if (!existsSync(source)) {
  console.error('single/index.html 不存在，请先运行 npm run build:single');
  process.exit(1);
}
copyFileSync(source, 'd1.html');
copyFileSync(source, 'dist/d1.html');
console.log('postbuild: d1.html / dist/d1.html 已更新');
