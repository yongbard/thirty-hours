/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
// 아이폰 홈 화면에 추가하면 앱처럼 전체 화면으로 열고, 처음 한 번 켠 뒤에는 인터넷 없이도 되게 한다
const homeApp = (name: string, icon: string): Plugin => ({ name: 'home-app', apply: 'build',
  transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'manifest', href: './app.webmanifest' } }, { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './' + icon } }, { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' } }, { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' } }, { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: name } },
    { tag: 'script', children: `if ('serviceWorker' in navigator && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) navigator.serviceWorker.register('./sw.js')` }],
  writeBundle({ dir }) {
    const files = (readdirSync(dir!, { recursive: true, withFileTypes: true })).filter(f => f.isFile() && f.name !== 'sw.js').map(f => relative(dir!, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort(), hash = createHash('sha256'); for (const f of files) hash.update(f).update(readFileSync(join(dir!, f)));
    writeFileSync(join(dir!, 'app.webmanifest'), JSON.stringify({ name, short_name: name, start_url: './', scope: './', display: 'standalone', background_color: '#000000', theme_color: '#000000', icons: [{ src: './' + icon, sizes: '180x180', type: 'image/png' }] }));
    // 파일을 통째로 받아 둔 것만 쓴다. 새 판은 뒤에서 받아 두었다가 앱을 껐다 켜면 바뀐다
    writeFileSync(join(dir!, 'sw.js'), `const OWN = 'home:' + registration.scope, NOW = OWN + '#${hash.digest('hex').slice(0, 12)}', FILES = ${JSON.stringify(['./', 'app.webmanifest', ...files.filter(f => f !== 'app.webmanifest')])};
addEventListener('install', e => e.waitUntil(caches.open(NOW).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(OWN + '#') && k !== NOW).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(registration.scope)) e.respondWith(caches.open(NOW).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r ?? fetch(e.request))); });
`);
  } });
export default defineConfig({
  plugins: [homeApp('서른 시간', 'icon.png')],
  cacheDir: process.env.NO_HMR ? '../node_modules/.vite-bake' : undefined, root: 'src', base: './', server: { host: true, port: 5174, hmr: !process.env.NO_HMR, fs: { allow: ['..'] } },
  define: { __ROOT__: JSON.stringify('/@fs/' + process.cwd().replaceAll('\\', '/') + '/') }, // 굽는 화면만 쓴다
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 2000, target: 'es2022' },
  optimizeDeps: { exclude: ['three', 'three-gpu-pathtracer', 'three-mesh-bvh', 'oidn-web'] },
  test: { environment: 'node', include: ['**/*.test.ts'], maxWorkers: 10 },
});
