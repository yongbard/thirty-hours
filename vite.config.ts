/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
export default defineConfig({
  cacheDir: process.env.NO_HMR ? '../node_modules/.vite-bake' : undefined, root: 'src', base: './', server: { host: true, port: 5174, hmr: !process.env.NO_HMR, fs: { allow: ['..'] } },
  define: { __ROOT__: JSON.stringify('/@fs/' + process.cwd().replaceAll('\\', '/') + '/') }, // 굽는 화면만 쓴다
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 2000, target: 'es2022' },
  optimizeDeps: { exclude: ['three', 'three-gpu-pathtracer', 'three-mesh-bvh', 'oidn-web'] },
  test: { environment: 'node', include: ['**/*.test.ts'], maxWorkers: 10 },
});
