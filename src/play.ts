// 「서른 시간」의 진행: 둘러보기, 다가가기, 서류, 자물쇠, 회중시계 돌려 보기, 보고서, 처음과 끝 장면.
import * as THREE from 'three';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import '@fontsource/nanum-pen-script/400.css';
import './style.css';
import { FAKE, INTRO, LOCKS, OUTRO, REPORT, TASKS, has, newPlay, nextTask, ready, store, wrong, type Lock, type Play } from './case';
import { PAPERS, fonts, render, type Paper } from './papers';
import { ambience, muted, setMuted, sfx, startAudio, tickTock } from './sound';
import { BOX, LOCK, PANO, SAFE, SHOTS, keyAt } from './spots';
import { buildStage } from './stage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, params = new URLSearchParams(location.search), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 내 수첩: 본 것을 서류처럼 다시 볼 수 있게 한다
const note = (t: string, body: string): Paper => ({ t, w: 900, h: 620, draw: c => { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, 900, 620); c.strokeStyle = 'rgba(60,90,140,.25)'; c.lineWidth = 2; for (let y = 110; y < 600; y += 70) { c.beginPath(); c.moveTo(40, y); c.lineTo(860, y); c.stroke(); } c.fillStyle = '#22304a'; c.font = '400 58px "Nanum Pen Script", "Gowun Batang", cursive'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; body.split('\n').forEach((l, i) => c.fillText(l, 70, 100 + i * 70)); } });
const ALL: Record<string, Paper> = { ...PAPERS, alarm: note('내 수첩: 책상 시계', '책상 위 태엽 탁상시계.\n3시 20분에 멈춰 있다.\n고장 난 데는 없어 보인다.'), watch: note('내 수첩: 회중시계', `4483번 나무 시계 속에 있었다.\n뒤 뚜껑 안쪽의 기계 번호: ${FAKE}\n감정서와 견주어 볼 것.`) };
// 저장에는 자물쇠 이름도 함께 들어 있으므로, 서류인 것만 고른다
const files = () => s.done.map(d => (d === 'panel' ? 'log' : d)).filter(d => ALL[d]);

await fonts();
const st = await buildStage($<HTMLCanvasElement>('view'), params, f => { $('bar').style.width = `${f * 100}%`; }).catch(e => { $('loadmsg').textContent = '불러오지 못했어요. 새로고침해 주세요.'; throw e; });
const { camera, scene, U } = st, saved = store.get(); let s: Play = saved ?? newPlay();
addEventListener('resize', st.resize);

// ── 카메라 ─────────────────────────────────────────────
type Spot = string; // 'room' 이거나 SHOTS 의 이름
let spot: Spot = 'room', playing = false, busy = false, over = false, inspect = false; const head = { yaw: 0, pitch: -.1 }, peek = { yaw: 0, pitch: 0 };
const eye = new THREE.Vector3(...PANO), look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), from = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60 }, to = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60 }, eul = new THREE.Euler(0, 0, 0, 'YXZ'), tmp = new THREE.Quaternion(); let move = 1, moveTime = 1.15;
const shotOf = (id: string) => SHOTS.find(x => x.id === id)!, wide = () => innerWidth / innerHeight;
/** 지금 자리에서 카메라가 있어야 할 곳 */
function goal(id: Spot) {
  if (id === 'room') { to.p.copy(eye); to.q.setFromEuler(eul.set(head.pitch, head.yaw, 0)); to.fov = wide() > .8 ? 58 : 76; return; }
  const h = shotOf(id); to.p.set(...h.at); to.q.setFromRotationMatrix(look.lookAt(to.p, tmpV.set(...h.to), UP)).multiply(tmp.setFromEuler(eul.set(peek.pitch, peek.yaw, 0))); to.fov = nearFov();
}
const tmpV = new THREE.Vector3(), nearFov = () => (wide() > 1 ? Math.max(24, Math.min(40, 2 * Math.atan(Math.tan(30 * RAD) / wide()) / RAD)) : spot === 'desk' ? 84 : spot === 'shelf' || spot === 'wall' ? 92 : 58); // 세로 화면의 넓은 자리는 위아래를 방 그림으로 채운다
/** 다가간 그림(시야각 62도) 밖을 보지 않을 만큼만 고개를 돌린다 */
const room = () => { const f = nearFov() / 2 * RAD, h = Math.atan(Math.tan(f) * wide()); return [Math.max(0, 30 * RAD - h), Math.max(0, 30 * RAD - f)]; };
async function go(id: Spot, quick = false) {
  if (id === spot) return; busy = true; hush(); const a = spot === 'room' ? null : spot, b = id === 'room' ? null : id; st.slot(0, a); st.slot(1, b); U.k.value = 0; from.p.copy(camera.position); from.q.copy(camera.quaternion); from.fov = camera.fov; peek.yaw = peek.pitch = 0;
  if (!b && a) { goal(a); const e = new THREE.Euler().setFromQuaternion(from.q, 'YXZ'); head.yaw = e.y; head.pitch = THREE.MathUtils.clamp(e.x, -.35, .3); }
  if (b && spot === 'room') sfx.step(); spot = id; moveTime = calm ? .01 : quick ? .7 : 1.15; move = 0; hud(); await new Promise<void>(r => { arrive = r; }); st.slot(0, b); st.slot(1, b); U.k.value = 1; busy = false; hud();
}
let arrive: (() => void) | null = null;

// ── 말과 화면 ──────────────────────────────────────────
let timer = 0, skip: (() => void) | null = null; const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
function say(t: string, ms = 0, act?: [string, () => void]) { $('say').querySelector('p')!.textContent = t; $('act').hidden = !act; if (act) { $('act').textContent = act[0]; $('act').onclick = () => { hush(); act[1](); }; } $('say').classList.add('on'); clearTimeout(timer); if (!act) timer = window.setTimeout(hush, ms || 2800 + t.length * 90); }
const hush = () => { $('say').classList.remove('on'); };
async function tell(t: string) { $('line').textContent = t; $('line').classList.add('on'); await new Promise<void>(r => { const id = setTimeout(end, 2000 + t.length * 95); function end() { clearTimeout(id); skip = null; r(); } setTimeout(() => { skip = end; }, 350); }); $('line').classList.remove('on'); await wait(260); }
const save = () => { if (playing && !over) store.set(s); };
const mark = (id: string) => { if (!s.done.includes(id)) { s.done.push(id); save(); hud(); } };
const code: Record<Lock, number[]> = { drawer: [0, 0, 0], safe: [], panel: [] };
const lockHere = (): Lock | null => (spot === 'drawer' ? 'drawer' : spot === 'safe' ? 'safe' : spot === 'panel' && !has(s, 'panel') ? 'panel' : null);
function hud() {
  $('back').hidden = spot === 'room' && !inspect; $('files').hidden = !files().length; $('files').textContent = `서류 ${files().length}`; const l = lockHere(); $('erase').hidden = !(l && l !== 'drawer' && code[l].length); st.lockG.visible = spot === 'drawer' || (spot === 'room' && !has(s, 'drawer')) || (busy && !has(s, 'drawer'));
  const digits = (c: number[]) => [0, 1, 2, 3].map(i => c[i] ?? '–').join(' '); st.showSafe(spot === 'safeOpen' ? '' : has(s, 'safe') ? '열림' : digits(code.safe)); st.showBox(has(s, 'panel') ? '기록 5건' : digits(code.panel), '#b8d4ff');
}

// ── 서류 ───────────────────────────────────────────────
let page = ''; const thumbs = new Map<string, HTMLCanvasElement>();
function read(id: string) {
  const own = id === 'log' ? 'panel' : id; if (!has(s, own)) mark(own); page = id; const p = ALL[id], cv = $<HTMLCanvasElement>('sheet'); $('desk').hidden = false; $('ptitle').textContent = p.t; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', render(p, cv, 1.5)); cv.classList.remove('big'); $('page').scrollTo(0, 0); sfx.paper(); hush();
  $('strip').replaceChildren(...files().map(f => { const b = document.createElement('button'), n = document.createElement('span'); let c = thumbs.get(f); if (!c) { c = document.createElement('canvas'); render(ALL[f], c, .16); thumbs.set(f, c); } n.textContent = ALL[f].t; b.append(c, n); b.dataset.id = f; if (f === id) b.setAttribute('aria-current', 'true'); b.onclick = () => read(f); return b; })); $('strip').querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
$('files').onclick = () => { if (!busy) read(files().includes(page) ? page : files().at(-1)!); }; $('sheet').onclick = () => $('sheet').classList.toggle('big');
$('shut').onclick = () => { $('desk').hidden = true; if (after) { const f = after; after = null; f(); } }; let after: (() => void) | null = null;

// ── 누르는 자리 ─────────────────────────────────────────
type Act = [at: Spot, id: string, v: [number, number, number], size: [number, number, number], f: () => void];
const see = (t: string) => () => { sfx.wood(); say(t); }, paper = (id: string) => () => read(id);
/** 꼬리표가 달린 시계. 열쇠가 있으면 뒤판을 열어 볼 수 있다 */
const clock = (no: string, name: string) => () => { if (no === '4483' && has(s, 'clock')) { void go('clockOpen'); return; } sfx.wood(); say(`${name}. 꼬리표에 No. ${no}이라고 적혀 있다.${has(s, 'key') ? '' : ' 뒤판은 작은 열쇠로 잠겨 있다.'}`, 0, has(s, 'key') ? ['뒤판 열기', () => { sfx.metal(); if (no !== '4483') { say('열쇠로 뒤판을 열어 보았다. 태엽과 톱니뿐이다. 도로 닫았다.'); return; } void (async () => { mark('clock'); sfx.wood(); await go('clockOpen'); say('기계를 들어낸 자리에 남색 천이 있고, 그 위에 금 회중시계가 놓여 있다.'); })(); }] : undefined); };
const ACTS: Act[] = [
  ['room', 'desk', [.05, .95, -1.3], [1.7, .34, .8], () => void go('desk')], ['room', 'drawer', [.77, .5, -.74], [.44, .5, .14], () => void openDrawer()], ['room', 'shelf', [-1.85, 1.3, 0], [.6, .85, 1.5], () => void go('shelf')], ['room', 'grand', [-1.95, 1.1, 1.3], [.5, 2.2, .7], () => void go('grand')], ['room', 'safe', [1.76, .94, -.42], [.6, .5, .56], () => void go(has(s, 'safe') ? 'safeOpen' : 'safe')], ['room', 'wall', [2.17, 1.61, .55], [.1, .56, 1.1], () => void go('wall')], ['room', 'panel', [BOX.x, BOX.y, 1.86], [.3, .4, .12], () => void go('panel')],
  ['room', 'door', [1.25, 1.05, 1.88], [.95, 2.1, .12], see('들어온 문이다. 보고서를 보내기 전에는 나갈 수 없다.')], ['room', 'window', [.1, 1.66, -1.72], [1.8, 1.05, .05], see('비가 그칠 것 같지 않다. 길 건너 간판만 켜져 있다.')], ['room', 'chest', [1.82, .35, .5], [.5, .72, .75], see('공구함이다. 드라이버와 줄이 크기대로 꽂혀 있다. 꼼꼼한 사람이다.')], ['room', 'drawers', [-1.82, .45, 0], [.75, .85, 1.45], see('부속 서랍장이다. 칸마다 시계 부속이 종류대로 들어 있다.')], ['room', 'poster', [-.75, 1.55, 1.88], [.5, .7, .06], see('시계의 구조를 그린 그림이다. 톱니 하나가 멈추면 전부 멈춘다.')], ['room', 'box', [-.9, .3, 1.6], [.5, .65, .4], see('빈 상자다. 시계를 부칠 때 쓰는 것 같다.')], ['room', 'box2', [-1.9, .15, -1.3], [.45, .35, .55], see('빈 상자다. 시계를 부칠 때 쓰는 것 같다.')], ['room', 'chair', [-.5, .5, -.35], [.45, .95, .5], see('나무 의자다. 앉는 자리가 반들반들하게 닳았다.')], ['room', 'lamp', [-.4, 1.35, -1.25], [.35, .4, .35], see('스탠드다. 관리인이 켜 주고 갔다.')],
  ['desk', 'ledger', [.08, .82, -1.08], [.46, .05, .33], paper('ledger')], ['desk', 'claim', [.56, .81, -1.1], [.23, .03, .28], paper('claim')], ['desk', 'cert', [.63, .8, -1.38], [.23, .03, .2], paper('cert')], ['desk', 'alarm', [-.42, .87, -1.32], [.15, .18, .12], () => void (async () => { await go('alarm'); lookAlarm(); })()], ['desk', 'frame', [-.1, .9, -1.5], [.2, .22, .12], see('액자 속에 젊은 한도식이 있다. 새로 단 「한시계」 간판 앞에서 웃고 있다.')], ['desk', 'glasses', [.33, .82, -.92], [.2, .06, .18], see('돋보기안경이다. 두고 간 걸 보면, 일하러 간 것은 아니다.')], ['desk', 'glass', [.36, .81, -1.4], [.22, .04, .14], see('돋보기다. 시계 번호처럼 작은 글씨를 볼 때 썼을 것이다.')], ['desk', 'tools', [-.3, .81, -.98], [.24, .05, .16], see('손때 묻은 드라이버 두 개다.')], ['desk', 'tray', [-.17, .81, -1.24], [.14, .04, .14], see('작은 톱니와 나사를 담아 둔 접시다.')],
  ['alarm', 'alarm', [-.42, .87, -1.32], [.16, .2, .12], () => lookAlarm()],
  ['shelf', 'c4482', [-1.84, 1.0, -.12], [.2, .2, .34], clock('4482', '나무 시계')], ['shelf', 'c4483', [-1.84, 1.0, .32], [.2, .2, .34], clock('4483', '나무 시계')], ['shelf', 'c4480', [-1.8, 1.0, -.5], [.2, .2, .2], clock('4480', '빨간 탁상시계')], ['shelf', 'c4478', [-2.15, 1.66, -.42], [.12, .36, .36], clock('4478', '둥근 벽시계')], ['shelf', 'c4471', [-2.1, 1.58, .22], [.2, .5, .34], clock('4471', '전화기 모양 벽시계')], ['shelf', 'kettle', [-1.98, 1.0, .62], [.2, .2, .2], see('물이 식은 지 오래된 주전자다.')],
  ['grand', 'tag0001', [-1.75, 1.35, 1.3], [.25, 1.4, .6], paper('tag0001')],
  ['wall', 'license', [2.17, 1.62, .25], [.06, .46, .38], paper('license')], ['wall', 'calendar', [2.17, 1.6, .86], [.06, .46, .4], paper('calendar')],
  ['drawerOpen', 'contract', [.7, .6, -.675], [.19, .04, .24], paper('contract')], ['drawerOpen', 'spring', [.88, .605, -.745], [.16, .04, .11], paper('spring')], ['drawerOpen', 'safenote', [.88, .605, -.595], [.15, .04, .12], paper('safenote')],
  ['safeOpen', 'receipt', [1.6, .79, -.32], [.2, .08, .18], paper('receipt')], ['safeOpen', 'pad', [1.65, .78, -.5], [.2, .1, .2], () => { if (!has(s, 'key')) { sfx.metal(); mark('key'); say('시계를 놓았던 받침이 비어 있다. 받침 아래에서 작은 열쇠를 찾았다. 「시계 뒤판 여는 것」이라고 적힌 종이가 묶여 있다.', 9000); } else say('빈 받침이다.'); }],
  ['clockOpen', 'pocket', [-1.75, .99, .32], [.2, .2, .2], () => take()],
  ['panel', 'lcd', [BOX.x, BOX.y + .075, 1.86], [.15, .07, .04], () => { if (has(s, 'panel')) read('log'); else say('비밀번호 네 자리를 누르면 드나든 기록을 볼 수 있는 것 같다.'); }]];
const run = new Map<string, () => void>(); for (const [at, id, v, size, f] of ACTS) { st.hit(at, id, v, size); run.set(at + id, f); }
for (let i = 0; i < 10; i++) { const [x, y] = keyAt(i, SAFE.key), [a, b] = keyAt(i, BOX.key); st.hit('safe', 'k' + i, [SAFE.kx + x, SAFE.ky - .02 + y, st.front + .04], [.034, .034, .02], st.safeG); st.hit('panel', 'k' + i, [a, BOX.ky + b, .016], [.032, .032, .02], st.boxG); }
for (let i = 0; i < 3; i++) for (const u of [1, -1]) st.hit('drawer', `w${i}${u}`, [(i - 1) * LOCK.gap, u * .0125, .008], [LOCK.gap, .025, .014], st.lockG);
scene.updateMatrixWorld(true);
const lookAlarm = () => { mark('alarm'); say('태엽 탁상시계다. 3시 20분에 멈춰 있다. 고장 난 데는 없어 보인다.', 8000); };
async function openDrawer() { if (has(s, 'drawer')) { await go('drawerOpen'); return; } await go('drawer'); if (!s.lv.drawerSaid) { s.lv.drawerSaid = 1; say('번호 자물쇠가 걸려 있다. 숫자의 위아래를 누르거나 밀어서 돌리자.'); } }
/** 숫자판. 네 자리가 차면 맞는지 본다 */
function type(l: 'safe' | 'panel', i: number) {
  const c = code[l]; if (has(s, l) || c.length >= 4) return; c.push((i + 1) % 10); sfx.key(); const [x, y] = keyAt(i, l === 'safe' ? SAFE.key : BOX.key); if (l === 'safe') st.flash(st.safeG, SAFE.kx + x, SAFE.ky - .02 + y, st.front + .0445); else st.flash(st.boxG, x, BOX.ky + y, .0212); hud(); if (c.length < 4) return; busy = true;
  setTimeout(() => { busy = false; if (c.join('') === LOCKS[l]) { hush(); mark(l); if (l === 'safe') { sfx.safe(); setTimeout(() => void go('safeOpen', true).then(() => say('금고가 열렸다. 한가운데 있어야 할 시계가 없다.')), 700); } else { sfx.metal(); hud(); setTimeout(() => read('log'), 500); } } else { c.length = 0; sfx.no(); say('번호가 맞지 않는다.'); hud(); } }, 380);
}
let checking = 0; function wheel(i: number, u: number) { if (busy) return; const c = code.drawer; c[i] = (c[i] + u + 10) % 10; sfx.tick(); clearTimeout(checking); checking = window.setTimeout(() => { if (spot === 'drawer' && c.join('') === LOCKS.drawer && !has(s, 'drawer')) { mark('drawer'); sfx.drawer(); void go('drawerOpen', true).then(() => { hud(); say('서랍이 열렸다. 서류 세 장이 들어 있다.'); }); } }, 450); }

// ── 회중시계 돌려 보기 ──────────────────────────────────
const spin = { x: .25, y: .4 }; let held = 0, asked = false;
function take() { inspect = true; asked = st.plate.visible = has(s, 'watch'); spin.x = .25; spin.y = .5; st.hand.visible = true; sfx.metal(); say('묵직한 금 회중시계다. 끌어서 돌려 보자.'); hud(); }
function putBack() { inspect = false; hud(); hush(); }

// ── 입력 ───────────────────────────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), view = $('view'); let down: { x: number; y: number; moved: number; hit: string | null; id: number } | null = null;
const pick = (x: number, y: number) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, camera); const l = ray.intersectObjects(st.hits.filter(h => h.userData.at === spot && (spot !== 'drawer' || !has(s, 'drawer'))), false), vol = (o: THREE.Object3D) => { const p = ((o as THREE.Mesh).geometry as THREE.BoxGeometry).parameters; return p.width * p.height * p.depth; }; return l.length ? (l.filter(q => q.distance < l[0].distance + .5).sort((a, b) => vol(a.object) - vol(b.object))[0].object.userData.id as string) : null; };
view.addEventListener('pointerdown', e => { if (skip) { skip(); return; } if (!playing || busy || over || down) return; view.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, moved: 0, hit: inspect ? null : pick(e.clientX, e.clientY), id: e.pointerId }; });
view.addEventListener('pointermove', e => {
  if (!down) { if (playing && !busy && e.pointerType === 'mouse') view.style.cursor = inspect ? 'grab' : pick(e.clientX, e.clientY) ? 'pointer' : 'default'; return; } if (e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); 
  if (spot === 'drawer' && down.hit?.startsWith('w')) { if (Math.abs(dy) > 26) { wheel(Number(down.hit[1]), dy > 0 ? -1 : 1); down.y = e.clientY; down.moved = 99; } return; }
  down.x = e.clientX; down.y = e.clientY; if (inspect) { spin.y += dx * .009; spin.x = THREE.MathUtils.clamp(spin.x + dy * .009, -1.2, 1.2); return; } if (down.moved < 6) return; const u = camera.fov * RAD / innerHeight;
  if (spot === 'room') { head.yaw += dx * u * 1.15; head.pitch = THREE.MathUtils.clamp(head.pitch + dy * u * 1.15, -.95, .7); } else { const [a, b] = room(); peek.yaw = THREE.MathUtils.clamp(peek.yaw + dx * u, -a, a); peek.pitch = THREE.MathUtils.clamp(peek.pitch + dy * u, -b, b); } });
const up = (e: PointerEvent) => { if (!down || e.pointerId !== down.id) return; const d = down; down = null; if (e.type !== 'pointerup' || d.moved > 9 || !d.hit || busy) return; if (d.hit.startsWith('w') && spot === 'drawer') { wheel(Number(d.hit[1]), Number(d.hit.slice(2))); return; } if (/^k\d$/.test(d.hit)) { type(spot as 'safe' | 'panel', Number(d.hit[1])); return; } run.get(spot + d.hit)?.(); };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
const back = () => { if (busy) return; if (inspect) { putBack(); return; } if (spot === 'alarm') void go('desk'); else if (spot === 'clockOpen') void go('shelf'); else void go('room'); };
addEventListener('keydown', e => { if (skip) { if (e.key === ' ' || e.key === 'Enter') skip(); return; } if (!playing || over) return; if (!$('form').hidden) { if (e.key === 'Escape') $('formshut').click(); return; } if (!$('desk').hidden) { const l = files(), i = l.indexOf(page); if (e.key === 'Escape') $('shut').click(); if (e.key === 'ArrowLeft') read(l[(i + l.length - 1) % l.length]); if (e.key === 'ArrowRight') read(l[(i + 1) % l.length]); return; } if (busy) return; if (e.key === 'Escape') { if (spot !== 'room' || inspect) back(); return; } const l = lockHere(); if ((l === 'safe' || l === 'panel') && /^\d$/.test(e.key)) { type(l, (Number(e.key) + 9) % 10); return; } if (spot === 'room') { head.yaw += e.key === 'ArrowLeft' ? .25 : e.key === 'ArrowRight' ? -.25 : 0; head.pitch = THREE.MathUtils.clamp(head.pitch + (e.key === 'ArrowUp' ? .12 : e.key === 'ArrowDown' ? -.12 : 0), -.95, .7); } });
$('back').onclick = back; $('erase').onclick = () => { const l = lockHere(); if (l && l !== 'drawer' && !busy) { code[l].length = 0; hud(); } }; $('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; };
$('hint').onclick = () => { if (busy) return; const give = (id: string, name: string, l: string[]) => { const n = Math.min(l.length, (s.lv[id] ?? 0) + 1); if (n > (s.lv[id] ?? 0)) { s.lv[id] = n; s.hints++; } save(); say(`${name}. ${l[n - 1]}`, 12000); }, here = TASKS.find(t => t.id === spot && !has(s, t.id)); const t = here && has(s, ...here.needs) ? here : nextTask(s); if (t) give(t.id, t.name, t.hints); else say('볼 것은 다 보았습니다. 보고서를 써 보세요. 보고서에서 틀린 칸이 있으면 힌트가 나옵니다.', 9000); };

// ── 보고서 ─────────────────────────────────────────────
$('report').onclick = () => { if (busy) return; if (!ready(s)) { const n = TASKS.filter(t => !has(s, t.id)).length; say(n > 9 ? '아직 쓸 말이 없다. 책상 위부터 살펴보자.' : `아직 보고서를 쓸 수 없다. 확인하지 못한 것이 ${n}가지 남았다.`); return; } hush(); $('verdict').textContent = ''; $('form').hidden = false;
  $('asks').replaceChildren(...REPORT.map((r, i) => { const f = document.createElement('fieldset'), g = document.createElement('legend'); g.textContent = `${i + 1}. ${r.q}`; f.append(g, ...r.o.map((o, k) => { const l = document.createElement('label'), q = document.createElement('input'); q.type = 'radio'; q.name = 'q' + i; q.checked = s.answers[i] === k; q.onchange = () => { s.answers[i] = k; save(); }; l.append(q, o); return l; })); return f; })); };
$('formshut').onclick = () => { $('form').hidden = true; };
$('form').querySelector('form')!.onsubmit = e => { e.preventDefault(); const left = s.answers.filter(a => a < 0).length, n = wrong(s.answers); if (left) { $('verdict').textContent = `아직 고르지 않은 칸이 ${left}개 있습니다.`; return; } if (n) { const i = REPORT.findIndex((r, k) => s.answers[k] !== r.a); s.hints++; save(); sfx.no(); $('verdict').textContent = `앞뒤가 맞지 않는 칸이 ${n}개 있습니다. ${i + 1}번을 다시 보세요. ${REPORT[i].why}`; $('verdict').scrollIntoView({ block: 'nearest' }); return; } $('form').hidden = true; void ending(); };

// ── 처음과 끝 ───────────────────────────────────────────
async function ending() {
  over = true; const sec = Math.floor(s.seconds), hints = s.hints; store.clear(); document.body.classList.add('cine'); sfx.metal();
  for (const [i, [t, at]] of OUTRO.entries()) { if (at && at !== spot) { await go(at); busy = true; } if (i === 1) { sfx.ring(); await wait(1500); sfx.ring(); } if (i === 5) sfx.theme(); if (i === 9) { sfx.wind(); await wait(900); } if (i === 10) { tickTock(true); await wait(1400); } await tell(t); }
  await wait(2500); $('fade').classList.add('on'); await wait(900); document.body.classList.remove('cine'); $('hud').hidden = true; $('result').innerHTML = ''; $('result').append('오병석은 가짜 시계를 맡겨 8천만 원짜리 보험에 넣고, 빌린 카드로 밤에 들어와 도로 가져가려 했다. 하지만 금고는 이미 비어 있었다. 그가 아는 것이 바로 그 증거였다.', document.createElement('br'), document.createElement('br'), `걸린 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초 · 힌트 ${hints}번`); $('end').hidden = false; $('fade').classList.remove('on');
}
$('again').onclick = () => location.reload();
async function begin() {
  startAudio(); ambience('rain'); $('intro').hidden = true; playing = true; $('hud').hidden = false; head.yaw = 0; head.pitch = -.1; hud(); if (saved) { say('살펴보던 곳에서 이어서 합니다.'); return; }
  busy = true; document.body.classList.add('cine'); for (const t of INTRO) await tell(t); document.body.classList.remove('cine'); busy = false; save(); say('책상부터 살펴보자.', 6000);
}
$('start').onclick = () => void begin(); $('fresh').onclick = () => { store.clear(); location.reload(); };

// ── 매 프레임 ──────────────────────────────────────────
let last = performance.now(); const ease = (k: number) => k * k * (3 - 2 * k), sway = new THREE.Vector3(), base = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
goal('room'); base.p.copy(to.p); base.q.copy(to.q); camera.fov = to.fov;
st.renderer.setAnimationLoop(ms => {
  const raw = ms - last, dt = Math.min(.05, Math.max(0, raw / 1000)), t = ms / 1000; last = ms; if (playing && !over) { const b = Math.floor(s.seconds / 20); s.seconds += dt; if (Math.floor(s.seconds / 20) !== b) save(); }
  if (!playing && !calm) { head.yaw = .22 * Math.sin(t * .09); head.pitch = -.06; } goal(spot);
  if (move < 1) { move = Math.min(1, move + dt / moveTime); const k = ease(move); base.p.lerpVectors(from.p, to.p, k); base.q.slerpQuaternions(from.q, to.q, k); camera.fov = from.fov + (to.fov - from.fov) * k; U.k.value = ease(THREE.MathUtils.clamp((move - .15) / .7, 0, 1)); if (move >= 1) { arrive?.(); arrive = null; } } else { const c = 1 - Math.exp(-14 * dt); base.p.copy(to.p); base.q.slerp(to.q, c); camera.fov += (to.fov - camera.fov) * c; }
  camera.position.copy(base.p); camera.quaternion.copy(base.q); if (!calm) { const a = spot === 'room' ? 1 : .35; sway.set(Math.sin(t * .7) * .006 + Math.sin(t * 1.9) * .0018, Math.sin(t * .9 + 1) * .005 + Math.sin(t * 2.3) * .0015, 0).multiplyScalar(a).applyQuaternion(base.q); camera.position.add(sway); camera.quaternion.multiply(tmp.setFromEuler(eul.set(Math.sin(t * .8) * .0022 * a, Math.sin(t * .6 + 2) * .0026 * a, 0))); } camera.updateProjectionMatrix();
  held += ((inspect ? 1 : 0) - held) * (1 - Math.exp(-7 * dt)); st.hand.visible = held > .01; const near = .062 / Math.tan(camera.fov * RAD / 2) / Math.min(1, wide() * 1.15); st.hand.position.set(0, -.12 * (1 - held), -near); st.turn.rotation.set(spin.x, spin.y, 0); st.pane.visible = spot === 'room' || spot === 'desk' || spot === 'alarm' || busy; st.U.dim.value = 1 - held * .6;
  if (inspect && held > .9 && Math.cos(spin.y) * Math.cos(spin.x) < -.75 && !asked) { asked = true; say('뒤 뚜껑 가장자리에 손톱이 들어갈 만한 홈이 있다.', 0, ['뒤 뚜껑 열기', () => { st.plate.visible = true; sfx.metal(); mark('watch'); say(`뚜껑 안쪽에 기계 번호가 새겨져 있다. ${FAKE}. 감정서에 적힌 번호와 견주어 보자.`, 9000); }]); }
  st.tick(dt, t, code.drawer); st.composer.render(); st.pace(raw);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
$('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '들어가기'; $('fresh').hidden = !saved;
if (import.meta.env.DEV) Object.assign(window, { __g: { THREE, st, camera, has, nextTask, code, get s() { return s; }, set s(v: Play) { s = v; hud(); }, get spot() { return spot; }, get busy() { return busy; }, get inspect() { return inspect; }, head, spin, go } });
