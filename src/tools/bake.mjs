// 본 굽기. data/bake 에 PNG 를 쌓는다. 이미 있는 것은 건너뛴다. 실행: node src/tools/bake.mjs {표본 수} {크기} (새로고침 없는 서버: NO_HMR=1 npx vite --port 5175)
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const { SHOTS, PANO, FOV } = await import('../spots.ts'), [samples = '300', size = '2048'] = process.argv.slice(2), OUT = 'data/bake/'; fs.mkdirSync(OUT, { recursive: true });
// 게임의 입방체 그림은 안에서 볼 때 좌우가 뒤집히므로 x 를 반대로 굽는다
const cube = [['px', [-1, 0, 0]], ['nx', [1, 0, 0]], ['py', [0, 1, 0], [0, 0, -1]], ['ny', [0, -1, 0], [0, 0, 1]], ['pz', [0, 0, 1]], ['nz', [0, 0, -1]]].map(([id, dir, up]) => ({ id, at: PANO, dir, up, fov: 90 })), all = [...cube, ...SHOTS.map(s => ({ fov: FOV, ...s }))].filter(s => !fs.existsSync(OUT + s.id + '.png'));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 1800000, args: ['--enable-unsafe-webgpu', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const st of new Set(all.map(s => s.state ?? ''))) { const p = await b.newPage(); p.on('pageerror', e => console.log('오류', e.message)); await p.goto(`http://localhost:5175/bake.html?state=${st}`); await p.waitForFunction('window.ready', { timeout: 90000 });
  if (!st) fs.writeFileSync(OUT + 'bones.bin', Buffer.from(await p.evaluate(() => window.bones()), 'base64'));
  for (const s of all.filter(s => (s.state ?? '') === st)) { const r = await p.evaluate(o => window.shoot(o), { ...s, w: Number(size), h: Number(size), samples: Number(samples) }); fs.writeFileSync(OUT + s.id + '.png', Buffer.from(r.url.split(',')[1], 'base64')); console.log(s.id, Math.round(r.ms / 1000) + '초'); } await p.close(); }
await b.close(); console.log('끝');
