// 방을 경로 추적으로 굽는 화면. src/tools/bake.mjs 가 연다. 주소: bake.html?state=drawer
import '@fontsource/gowun-batang/400.css'; import '@fontsource/gowun-batang/700.css'; import '@fontsource/nanum-pen-script/400.css';
import * as THREE from 'three/webgpu';
import { OIDNDenoiser, WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera } from 'three-gpu-pathtracer/src/objects/PhysicalCamera.js';
import { initUNetFromURL } from 'oidn-web';
import { fonts } from './papers';
import { buildRoom } from './room';
import type { Shot } from './spots';
declare const __ROOT__: string;
const q = new URLSearchParams(location.search), canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGPURenderer({ canvas, antialias: false }); renderer.setPixelRatio(1); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = Number(q.get('exp') ?? 2); await renderer.init();
await fonts(); const { scene } = await buildRoom((q.get('state') || undefined) as Shot['state']);
const camera = new PhysicalCamera(60, 1, .01, 100) as THREE.PerspectiveCamera & { fStop: number; focusDistance: number }, pt = new WebGPUPathTracer(renderer); pt.maxBounces = 8; pt.dynamicLowRes = false; pt.renderDelay = 0; pt.fadeDuration = 0; pt.targetFrameTime = 60; pt.clampIndirect = 6; pt.filterGlossyFactor = .6;
pt.addEventListener('progress' as never, (e: { stage: string; progress: number | null; samples?: unknown }) => { Object.assign(window, { stage: `${e.stage} ${e.progress?.toFixed(2)} ${JSON.stringify(e.samples ?? '')}` }); });
let last = 0; const errs: string[] = [];
async function shoot(o: { at: number[]; dir?: number[]; to?: number[]; up?: number[]; fov: number; f?: number; w: number; h: number; samples: number }) {
  renderer.setSize(o.w, o.h, false); camera.aspect = o.w / o.h; camera.fov = o.fov; camera.up.set(...(o.up ?? [0, 1, 0]) as [number, number, number]); camera.position.set(...o.at as [number, number, number]); camera.lookAt(...(o.to ?? o.at.map((v, i) => v + o.dir![i])) as [number, number, number]); camera.fStop = o.f ?? 1e6; camera.focusDistance = o.to ? Math.hypot(...o.to.map((v, i) => v - o.at[i])) : 5; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const dn = new OIDNDenoiser({ initUNetFromURL: initUNetFromURL as never, auxWeightsUrl: __ROOT__ + 'data/oidn/base.tza' }); dn.addEventListener('error' as never, (e: { error: Error }) => errs.push('잡음 제거: ' + e.error.message)); pt.setDenoiser(dn); pt.maxSamples = o.samples;
  if (!last) await pt.setScene(scene as never, camera as never); else pt.updateCamera(); last = 1; pt.reset(); const t0 = performance.now(); let first = 0;
  while (!pt.complete) { pt.renderSample(); if (!first && !pt.compiling) first = performance.now(); await new Promise(r => requestAnimationFrame(r)); if (errs.length) throw new Error(errs.join()); }
  pt.renderSample(); const url = canvas.toDataURL('image/png'); return { url, compile: Math.round(first - t0), ms: Math.round(performance.now() - first) };
}
/** 게임이 그림을 입힐 뼈대: 모든 면의 세계 좌표 */
function bones() { const P: number[] = [], v = new THREE.Vector3(); scene.updateMatrixWorld(true); scene.traverse(o => { if (!(o instanceof THREE.Mesh)) return; const m = o.material as THREE.Material; if (/_glass$|_lense$/i.test(m.name)) return; const g = (o as THREE.Mesh).geometry, a = g.attributes.position, n = g.index?.count ?? a.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(a as THREE.BufferAttribute, g.index ? g.index.getX(i) : i).applyMatrix4(o.matrixWorld); if (Math.abs(v.z) < 3) P.push(v.x, v.y, v.z); else P.push(...P.slice(-3)); } }); const u = new Uint8Array(new Float32Array(P).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }
Object.assign(window, { shoot, bones, ready: true });
