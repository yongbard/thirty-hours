// 「서른 시간」의 진행: 둘러보기, 다가가기, 서류, 자물쇠, 회중시계 돌려 보기, 보고서, 처음과 끝 장면.
import * as THREE from 'three';
import '@fontsource/gowun-batang/400.css';
import '@fontsource/gowun-batang/700.css';
import '@fontsource/nanum-pen-script/400.css';
import './style.css';
import { FAKE, INTRO, LOCKS, OUTRO, REPORT, TASKS, has, lackOf, newPlay, ready, store, wrong, type Lock, type Play } from './case';
import { PAGES, PAPERS, fonts, render, type Paper } from './papers';
import { ambience, muted, setMuted, sfx, startAudio, tickTock } from './sound';
import { BOX, LOCK, PANO, SAFE, SHOTS, keyAt } from './spots';
import { buildStage } from './stage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, params = new URLSearchParams(location.search), RAD = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 내 수첩: 본 것을 서류처럼 다시 볼 수 있게 한다
const note = (t: string, body: string): Paper => ({ t, w: 900, h: 620, draw: c => { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, 900, 620); c.strokeStyle = 'rgba(60,90,140,.25)'; c.lineWidth = 2; for (let y = 110; y < 600; y += 70) { c.beginPath(); c.moveTo(40, y); c.lineTo(860, y); c.stroke(); } c.fillStyle = '#22304a'; c.font = '400 58px "Nanum Pen Script", "Gowun Batang", cursive'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; body.split('\n').forEach((l, i) => c.fillText(l, 70, 100 + i * 70)); } });
const ALL: Record<string, Paper> = { ...PAPERS, ...PAGES, alarm: note('내 수첩: 책상 시계', '책상 위 태엽 탁상시계.\n3시 20분에 멈춰 있다.\n고장 난 데는 없어 보인다.'), watch: note('내 수첩: 회중시계', `4483번 나무 시계 속에 있었다.\n뒤 뚜껑 안쪽의 기계 번호: ${FAKE}\n감정서와 견주어 볼 것.`) };
// 저장에는 자물쇠 이름도 함께 들어 있으므로, 서류인 것만 고른다
const files = () => s.done.flatMap(d => (d === 'panel' ? ['log'] : d === 'ledger' ? ['ledger', 'ledger2'] : [d])).filter(d => ALL[d]);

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
  if (id === 'room') { to.p.copy(eye); to.q.setFromEuler(eul.set(head.pitch, head.yaw, 0)); to.fov = narrow(wide() > .8 ? 58 : 76); return; }
  const h = shotOf(id); to.p.set(...h.at); to.q.setFromRotationMatrix(look.lookAt(to.p, tmpV.set(...h.to), UP)).multiply(tmp.setFromEuler(eul.set(peek.pitch, peek.yaw, 0))); to.fov = nearFov();
}
const tmpV = new THREE.Vector3(); let zoom = 1, slide = 0, quiet = 0; // zoom: 휠이나 두 손가락, slide: 손을 놓은 뒤 미끄러지는 빠르기, quiet: 막 도착한 뒤 누른 것은 받지 않는다
const narrow = (f: number) => 2 * Math.atan(Math.tan(f * RAD / 2) / zoom) / RAD;
const nearFov = () => narrow(wide() > 1 ? Math.max(24, Math.min(40, 2 * Math.atan(Math.tan(30 * RAD) / wide()) / RAD)) : spot === 'desk' ? 84 : spot === 'shelf' || spot === 'wall' ? 92 : 58); // 세로 화면의 넓은 자리는 위아래를 방 그림으로 채운다
/** 다가간 그림(시야각 62도) 밖을 보지 않을 만큼만 고개를 돌린다 */
const room = () => { const f = nearFov() / 2 * RAD, h = Math.atan(Math.tan(f) * wide()); return [Math.max(0, 30 * RAD - h), Math.max(0, 30 * RAD - f)]; };
async function go(id: Spot, quick = false) {
  if (id === spot) return; busy = true; hush(); zoom = 1; slide = 0; $('tip').hidden = true; const a = spot === 'room' ? null : spot, b = id === 'room' ? null : id; st.slot(0, a); st.slot(1, b); U.k.value = 0; from.p.copy(camera.position); from.q.copy(camera.quaternion); from.fov = camera.fov; peek.yaw = peek.pitch = 0;
  if (!b && a) { goal(a); const e = new THREE.Euler().setFromQuaternion(from.q, 'YXZ'); head.yaw = e.y; head.pitch = THREE.MathUtils.clamp(e.x, -.35, .3); }
  if (b && spot === 'room') sfx.step(); spot = id; const [pw, ph] = room(); if (id === 'desk' && wide() < 1 && !has(s, 'claim')) peek.yaw = -pw; /* 폰에서 접수서가 화면 밖에 있지 않게 */ if (id === 'safeOpen' && wide() > 1) peek.pitch = -Math.min(ph, .13); /* 쪽지가 버튼에 가리지 않게 */ moveTime = calm ? .01 : quick ? .7 : 1.15; move = 0; hud(); await new Promise<void>(r => { arrive = r; }); st.slot(0, b); st.slot(1, b); U.k.value = 1; busy = false; quiet = performance.now() + 350; hud();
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
  $('back').hidden = spot === 'room' && !inspect && !winding; $('files').hidden = !files().length; const l = lockHere(); $('erase').hidden = !(l && l !== 'drawer' && code[l].length); st.lockG.visible = spot === 'drawer' || (spot === 'room' && !has(s, 'drawer')) || (busy && !has(s, 'drawer'));
  const digits = (c: number[]) => [0, 1, 2, 3].map(i => c[i] ?? '–').join(' '); st.showSafe(spot === 'safeOpen' ? '' : has(s, 'safe') ? '열림' : digits(code.safe)); st.showBox(has(s, 'panel') ? '기록 5건' : digits(code.panel), '#b8d4ff');
}

// ── 서류 ───────────────────────────────────────────────
// 짝이 되는 서류로 바로 넘어가는 버튼: 갈 서류, 버튼 글, 이것을 본 뒤에만 나온다
const PAIR: Record<string, [string, string, string]> = { ledger: ['ledger2', '다음 쪽', 'ledger'], ledger2: ['ledger', '앞쪽', 'ledger'], watch: ['cert', '감정서와 견주기', 'watch'], cert: ['watch', '시계 번호와 견주기', 'watch'] };
let fit = 1, big = 1, ox = 0, oy = 0, sharp = 0; // sharp: 지금 그려 둔 배율. 보이는 크기에 맞춰 그려야 글자가 또렷하다
/** 화면에 맞춰 놓고, 확대하고 끌어서 본다 */
function lay() { const p = ALL[page], b = $('page'), W = b.clientWidth, H = b.clientHeight; fit = Math.min(W / p.w, H / p.h, 1); const k = fit * big, mx = Math.max(0, (p.w * k - W) / 2), my = Math.max(0, (p.h * k - H) / 2); ox = THREE.MathUtils.clamp(ox, -mx, mx); oy = THREE.MathUtils.clamp(oy, -my, my); const cv = $<HTMLCanvasElement>('sheet'), need = Math.min(2, Math.ceil(k * devicePixelRatio * 4) / 4); if (need !== sharp) { sharp = need; cv.setAttribute('aria-label', render(p, cv, need)); } const c = cv.style; c.width = `${p.w * k}px`; c.height = `${p.h * k}px`; c.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px))`; b.classList.toggle('big', big > 1.01); }
/** 화면의 (x, y) 를 붙잡고 k 배로 */
function scaleTo(k: number, x?: number, y?: number) { const r = $('page').getBoundingClientRect(), n = THREE.MathUtils.clamp(k, 1, 1.7 / fit), q = n / big, a = x === undefined ? 0 : x - r.x - r.width / 2, b = y === undefined ? 0 : y - r.y - r.height / 2; ox = a - (a - ox) * q; oy = b - (b - oy) * q; big = n; lay(); }
type Pts = Map<number, { x: number; y: number }>; const gapOf = (m: Pts) => { const [a, b] = [...m.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
{ const P = $('page'), on: Pts = new Map(); let far = 0, gap = 0;
  P.addEventListener('pointerdown', e => { P.setPointerCapture(e.pointerId); on.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (on.size === 1) far = 0; else { far = 99; gap = gapOf(on); } });
  P.addEventListener('pointermove', e => { const q = on.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; far += Math.abs(dx) + Math.abs(dy); if (on.size === 2) { const [a, b] = [...on.values()], n = gapOf(on); scaleTo(big * n / gap, (a.x + b.x) / 2, (a.y + b.y) / 2); gap = n; } else if (on.size === 1) { ox += dx; oy += dy; lay(); } });
  const end = (e: PointerEvent) => { if (on.delete(e.pointerId) && !on.size && far < 8 && e.type === 'pointerup') scaleTo(big > 1.01 ? 1 : Math.max(1.8, 1 / fit), e.clientX, e.clientY); }; P.addEventListener('pointerup', end); P.addEventListener('pointercancel', end);
  P.addEventListener('wheel', e => { e.preventDefault(); scaleTo(big * Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false }); $('plus').onclick = () => scaleTo(big * 1.4); $('minus').onclick = () => scaleTo(big / 1.4); addEventListener('resize', () => { if (!$('desk').hidden && page) lay(); }); }
let page = ''; const thumbs = new Map<string, HTMLCanvasElement>();
function read(id: string) {
  const own = id === 'log' ? 'panel' : id === 'ledger2' ? 'ledger' : id; if (!has(s, own)) mark(own); page = id; const p = ALL[id], cv = $<HTMLCanvasElement>('sheet'); $('desk').hidden = false; $('ptitle').textContent = p.t; cv.setAttribute('role', 'img'); sharp = 0; big = 1; ox = oy = 0; sfx.paper(); hush();
  const pair = PAIR[id]; $('extra').hidden = !pair || !has(s, pair[2]); if (pair) { $('extra').textContent = pair[1]; $('extra').onclick = () => read(pair[0]); }
  $('strip').replaceChildren(...files().map(f => { const b = document.createElement('button'), n = document.createElement('span'); let c = thumbs.get(f); if (!c) { c = document.createElement('canvas'); render(ALL[f], c, .16); thumbs.set(f, c); } n.textContent = ALL[f].t; b.append(c, n); b.dataset.id = f; if (f === id) b.setAttribute('aria-current', 'true'); b.onclick = () => read(f); return b; })); $('strip').querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); lay();
}
$('files').onclick = () => { if (!busy && !winding) read(files().includes(page) ? page : files().at(-1)!); };
$('shut').onclick = () => { $('desk').hidden = true; const k = page === 'ledger2' ? 'ledger' : page, t = AFTER[k]; if (t && !s.lv['after' + k]) { s.lv['after' + k] = 1; save(); say(t); } };
/** 처음 덮을 때 한 번 나오는 길잡이 */
const AFTER: Record<string, string> = { claim: '다음은 책상 가운데의 장부를 보자.', ledger: '방을 둘러보자. 서랍 번호부터 찾으면 될 것 같다.' };

// ── 누르는 자리 ─────────────────────────────────────────
type Act = [at: Spot, id: string, v: [number, number, number], size: [number, number, number], f: () => void];
const see = (t: string) => () => { sfx.wood(); say(t); }, paper = (id: string) => () => read(id);
/** 꼬리표가 달린 시계. 열쇠가 있으면 뒤판을 열어 볼 수 있다 */
const clock = (no: string, name: string) => () => { if (no === '4483' && has(s, 'clock')) { void go('clockOpen'); return; } sfx.wood(); say(`${name}. 꼬리표 번호는 ${no}.${has(s, 'key') ? '' : ' 뒤판은 작은 열쇠로 잠겨 있다.'}`, 0, has(s, 'key') ? ['뒤판 열기', () => { void (async () => { if (!await wind('열쇠를 시계 방향으로 돌리자.', 1)) return; sfx.metal(); if (no !== '4483') { say('태엽과 톱니뿐이다. 도로 닫았다.'); return; } mark('clock'); sfx.wood(); await go('clockOpen'); say('기계를 들어낸 자리에 남색 천이 있고, 그 위에 금 회중시계가 놓여 있다.'); })(); }] : undefined); };
/** 앞의 것을 보기 전에는 읽지 않는다. 읽을 것이 한꺼번에 쏟아지지 않게 */
const locked = (at: Spot, id: string) => (id === 'claim' || id === 'desk' || !(DOORS[id] || ALL[id]) ? '' : !has(s, 'claim') && !has(s, 'ledger') ? '사고 접수서부터 읽자. 책상 오른쪽에 있다.' : !has(s, 'ledger') && id !== 'ledger' ? '장부부터 읽자. 책상 가운데에 있다.' : id === 'cert' && !has(s, 'watch') ? '내가 가져온 감정서다. 시계를 찾으면 꺼내서 견주어 보자.' : '');
const DOORS: Record<string, string> = { desk: '책상', drawer: '서랍', shelf: '시계 선반', grand: '괘종시계', safe: '금고', wall: '벽에 걸린 것', panel: '경비 단말기' };
const NAMES: Record<string, string> = { ...DOORS, door: '문', window: '창문', chest: '공구함', drawers: '부속 서랍장', poster: '벽그림', box: '상자', box2: '상자', chair: '의자', lamp: '스탠드', ledger: '작업 장부', alarm: '탁상시계', frame: '액자', glasses: '안경', glass: '돋보기', tools: '드라이버', tray: '부속 접시', c4482: '나무 시계', c4483: '나무 시계', c4480: '빨간 탁상시계', c4478: '둥근 벽시계', c4471: '전화기 모양 벽시계', kettle: '주전자', tag0001: '꼬리표', receipt: '쪽지', pad: '빈 받침', pocket: '회중시계', lcd: '화면' };
const nameOf = (id: string) => NAMES[id] ?? ALL[id]?.t ?? '';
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
const run = new Map<string, () => void>(); for (const [at, id, v, size, f] of ACTS) { st.hit(at, id, v, size); run.set(at + id, () => { const why = locked(at, id); if (why) { say(why); return; } f(); }); }
// 노란 버튼(다가갈 곳)과 노란 점(아직 안 본 것)
const SIGNS = ACTS.filter(([at, id]) => (at === 'room' ? DOORS[id] : ALL[id] || id === 'pad' || id === 'pocket')).map(([at, id, v]) => { const door = at === 'room', b = document.createElement('button'); b.hidden = true; if (door) { b.textContent = DOORS[id]; b.dataset.to = id; } else { b.className = 'dot'; b.setAttribute('aria-label', nameOf(id)); } b.addEventListener('pointerdown', e => { e.preventDefault(); press(e as PointerEvent, id); }); b.onclick = e => { if (!e.detail && !busy) run.get(at + id)!(); /* 자판으로 눌렀을 때 */ }; $('doors').append(b); return { at, id, p: new THREE.Vector3(...v), b, door, own: id === 'pad' ? 'key' : id === 'pocket' ? 'watch' : id }; });
function signs() { const free = playing && !busy && !over && !inspect && !winding && $('desk').hidden && $('form').hidden; for (const g of SIGNS) { const q = tmpV.copy(g.p).project(camera), show = free && g.at === spot && !locked(g.at, g.id) && (g.door || !has(s, g.own)) && q.z < 1 && Math.abs(q.x) < (g.door ? 1.02 : 1.6) && Math.abs(q.y) < 1.3; g.b.hidden = !show; if (!show) continue; const m = g.door ? g.b.offsetWidth / 2 + 8 : 22; g.b.style.transform = `translate(-50%, -50%) translate(${THREE.MathUtils.clamp((q.x + 1) / 2 * innerWidth, m, innerWidth - m)}px, ${THREE.MathUtils.clamp((1 - q.y) / 2 * innerHeight, 90, innerHeight - (g.door ? 100 : 84))}px)`; } }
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
function take() { inspect = true; asked = st.plate.visible = has(s, 'watch'); spin.x = .25; spin.y = .5; st.hand.visible = true; sfx.metal(); say('묵직한 금 회중시계다. 끌어서 뒤집어 보자.'); hud(); }
// ── 열쇠 돌리기 ─────────────────────────────────────────
let winding: { a: number; goal: number; last: number; done: (ok: boolean) => void } | null = null, shown = 0;
/** 끌어서 시계 방향으로 turns 바퀴 돌린다. 누르기만 해도 조금씩 돈다. 그만두면 false */
function wind(text: string, turns: number) { hush(); $('line').textContent = text; $('line').classList.add('on'); return new Promise<boolean>(done => { winding = { a: 0, goal: turns * Math.PI * 2, last: 0, done }; hud(); }).then(ok => { winding = null; $('line').classList.remove('on'); hud(); return ok; }); }
function twist(d: number) { const w = winding; if (!w || w.a >= w.goal) return; const was = w.a; w.a = THREE.MathUtils.clamp(w.a + d, 0, w.goal); if (Math.floor(w.a / .45) > Math.floor(was / .45)) { sfx.tick(); navigator.vibrate?.(6); } if (w.a >= w.goal) setTimeout(() => w.done(true), 350); }
const angle = (e: PointerEvent) => Math.atan2(e.clientY - innerHeight / 2, e.clientX - innerWidth / 2);
function putBack() { inspect = false; hud(); hush(); }

// ── 입력 ───────────────────────────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), view = $('view'); let down: { x: number; y: number; x0: number; y0: number; moved: number; far: number; sign: boolean; at: number; hit: string | null; id: number } | null = null, lastMove = 0, hovered = 0, pinch = 0; const pts: Pts = new Map();
const pick = (x: number, y: number) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, camera); const l = ray.intersectObjects(st.hits.filter(h => h.userData.at === spot && (spot !== 'drawer' || !has(s, 'drawer'))), false), vol = (o: THREE.Object3D) => { const p = ((o as THREE.Mesh).geometry as THREE.BoxGeometry).parameters; return p.width * p.height * p.depth; }; return l.length ? (l.filter(q => q.distance < l[0].distance + .5).sort((a, b) => vol(a.object) - vol(b.object))[0].object.userData.id as string) : null; };
/** sign: 노란 버튼에서 누르기 시작했으면 그 이름 */
function press(e: PointerEvent, sign?: string) {
  if (skip) { skip(); return; } if (!playing || ((busy || over) && !winding)) return; view.setPointerCapture(e.pointerId); if (e.isPrimary) { pts.clear(); down = null; } /* 떼는 신호를 놓친 손가락이 남아 있으면 그 뒤로 아무것도 안 눌린다 */ pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); slide = 0; $('tip').hidden = true;
  if (pts.size > 1) { if (down) down.far = 99; pinch = pts.size === 2 ? gapOf(pts) : 0; return; } const now = performance.now(); down = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0, far: !sign && now < quiet ? 99 : 0, sign: !!sign, at: now, hit: inspect || winding ? null : sign ?? pick(e.clientX, e.clientY), id: e.pointerId }; if (winding) winding.last = angle(e);
}
const zoomBy = (k: number) => { if (!inspect && !winding && !busy) zoom = THREE.MathUtils.clamp(zoom * k, 1, 2.6); };
view.addEventListener('pointerdown', e => press(e)); view.addEventListener('wheel', e => { e.preventDefault(); if (playing && !over) zoomBy(Math.exp(-e.deltaY * .001)); }, { passive: false }); view.addEventListener('pointerleave', () => { $('tip').hidden = true; });
function hover(e: PointerEvent) { if (e.pointerType !== 'mouse' || e.timeStamp - hovered < 60) return; hovered = e.timeStamp; const t = $('tip'), id = playing && !busy && !over && !inspect && !winding ? pick(e.clientX, e.clientY) : null, n = id && !(spot === 'room' && DOORS[id]) ? nameOf(id) : ''; view.style.cursor = id ? 'pointer' : playing && !busy ? 'grab' : 'default'; t.hidden = !n; t.textContent = n; t.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 150)}px, ${e.clientY + 18}px)`; }
view.addEventListener('pointermove', e => {
  const pt = pts.get(e.pointerId); if (!pt) { hover(e); return; } pt.x = e.clientX; pt.y = e.clientY; if (pts.size > 1) { if (pts.size === 2) { const n = gapOf(pts); if (pinch) zoomBy(n / pinch); pinch = n; } return; } if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.far = Math.max(down.far, Math.hypot(e.clientX - down.x0, e.clientY - down.y0));
  if (spot === 'drawer' && down.hit?.startsWith('w')) { if (Math.abs(dy) > 26) { wheel(Number(down.hit[1]), dy > 0 ? -1 : 1); down.y = e.clientY; down.far = 99; } return; }
  down.x = e.clientX; down.y = e.clientY; if (winding) { const a = angle(e); twist(Math.atan2(Math.sin(a - winding.last), Math.cos(a - winding.last))); winding.last = a; return; } if (inspect) { spin.y += dx * .009; spin.x = THREE.MathUtils.clamp(spin.x + dy * .009, -1.2, 1.2); return; } if (down.moved < 6) return; const u = camera.fov * RAD / innerHeight;
  if (spot === 'room') { const now = performance.now(), dt = Math.max(8, now - lastMove) / 1000; lastMove = now; slide = slide * .4 + THREE.MathUtils.clamp(dx * u * 1.15 / dt, -2.5, 2.5) * .6; head.yaw += dx * u * 1.15; head.pitch = THREE.MathUtils.clamp(head.pitch + dy * u * 1.15, -.95, .7); } else { const [a, b] = room(); peek.yaw = THREE.MathUtils.clamp(peek.yaw + dx * u, -a, a); peek.pitch = THREE.MathUtils.clamp(peek.pitch + dy * u, -b, b); } });
const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (!down || e.pointerId !== down.id) return; const d = down; down = null; if (performance.now() - lastMove > 90) slide = 0; if (e.type !== 'pointerup' || d.far > (d.sign ? 18 : 12)) return; if (winding) { twist(.6); return; } if (!d.hit || busy || (spot === 'room' && !d.sign && (d.far > 6 || performance.now() - d.at > 500))) return; // 방 안의 물건은 짧게 누른 것만. 돌아보다가 들어가지 않게. 노란 버튼은 오래 눌러도 된다
  if (d.hit.startsWith('w') && spot === 'drawer') { wheel(Number(d.hit[1]), Number(d.hit.slice(2))); return; } if (/^k\d$/.test(d.hit)) { type(spot as 'safe' | 'panel', Number(d.hit[1])); return; } run.get(spot + d.hit)?.(); };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
const back = () => { if (busy) return; if (winding) { winding.done(false); return; } if (inspect) { putBack(); return; } if (spot === 'alarm') void go('desk'); else if (spot === 'clockOpen') void go('shelf'); else void go('room'); };
addEventListener('keydown', e => { if (skip) { if (e.key === ' ' || e.key === 'Enter') skip(); return; } if (!playing) return; if (winding && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight')) { e.preventDefault(); twist(.6); return; } if (over) return; if (!$('tips').hidden) { if (e.key === 'Escape') $('tipshut').click(); return; } if (!$('form').hidden) { if (e.key === 'Escape') $('formshut').click(); return; } if (!$('desk').hidden) { const l = files(), i = l.indexOf(page); if (e.key === 'Escape') $('shut').click(); if (e.key === 'ArrowLeft') read(l[(i + l.length - 1) % l.length]); if (e.key === 'ArrowRight') read(l[(i + 1) % l.length]); return; } if (busy) return; if (e.key === 'Escape') { if (spot !== 'room' || inspect || winding) back(); return; } const l = lockHere(); if ((l === 'safe' || l === 'panel') && /^\d$/.test(e.key)) { type(l, (Number(e.key) + 9) % 10); return; } if (spot === 'room') { head.yaw += e.key === 'ArrowLeft' ? .25 : e.key === 'ArrowRight' ? -.25 : 0; head.pitch = THREE.MathUtils.clamp(head.pitch + (e.key === 'ArrowUp' ? .12 : e.key === 'ArrowDown' ? -.12 : 0), -.95, .7); } });
$('back').onclick = back; $('erase').onclick = () => { const l = lockHere(); if (l && l !== 'drawer' && !busy) { code[l].length = 0; hud(); } }; $('sound').onclick = () => { setMuted(!muted); $('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; };

// ── 힌트 창 ─────────────────────────────────────────────
interface Topic { key: string; name: string; hints: string[] }
/** 지금 할 수 있는 것. 다가가 있는 곳이 먼저고, 보고서를 한 번 틀린 뒤에는 문항별 힌트가 나온다 */
function topics(): Topic[] {
  const l = TASKS.filter(t => !has(s, t.id) && has(s, ...t.needs)), here = (id: string) => (id === spot || (spot === 'desk' && id === 'alarm') || (spot === 'wall' && id === 'calendar') || (spot === 'shelf' && id === 'clock') ? 0 : 1);
  const r = l.filter((t, i) => l.findIndex(q => q.name === t.name) === i).sort((a, b) => here(a.id) - here(b.id)).map((t): Topic => ({ key: t.id, name: t.name, hints: t.hints }));
  return s.lv.sent ? [...REPORT.flatMap((q, i): Topic[] => (lackOf(s, q).length ? [] : [{ key: `r${i}`, name: `보고서 ${i + 1}번`, hints: [q.why, q.o[q.a]] }])), ...r] : r;
}
let topic = '', sure = false; const opens = new Map<string, number>(); // opens: 다음 힌트가 열리는 때
function tips() {
  const l = topics(), t = l.find(q => q.key === topic) ?? l[0], body = $('tipbody'), p = (text: string, cls = '') => { const e = document.createElement('p'); e.textContent = text; e.className = cls; return e; };
  $('topics').replaceChildren(...(l.length > 1 ? l.map(q => { const b = document.createElement('button'); b.textContent = q.name; b.dataset.key = q.key; if (q === t) b.setAttribute('aria-current', 'true'); b.onclick = () => { topic = q.key; sure = false; tips(); }; return b; }) : []));
  if (!t) { body.replaceChildren(p('볼 것은 다 보았습니다. 보고서를 써 보세요.')); return; }
  topic = t.key; const n = Math.min(t.hints.length, s.lv[t.key] ?? 0), last = t.hints.length > 1 && n === t.hints.length - 1, left = Math.ceil(((opens.get(t.key) ?? 0) - performance.now()) / 1000);
  const out: HTMLElement[] = [p(t.name), ...t.hints.slice(0, n).map((h, i) => p(`${t.hints.length > 1 && i === t.hints.length - 1 ? '정답' : `힌트 ${i + 1}`}. ${h}`, 'got'))];
  if (n < t.hints.length) { const b = document.createElement('button'); b.id = 'more'; b.className = last ? '' : 'main'; b.disabled = left > 0; b.textContent = left > 0 ? `${last ? '정답은' : '다음 힌트는'} ${left}초 뒤에 볼 수 있습니다` : last ? (sure ? '한 번 더 누르면 정답이 나옵니다' : '정답 보기') : n ? '다음 힌트 보기' : '힌트 보기'; b.onclick = () => { if (last && !sure) { sure = true; tips(); return; } sure = false; s.lv[t.key] = n + 1; s.hints++; opens.set(t.key, performance.now() + 20000); save(); tips(); }; out.push(b); }
  body.replaceChildren(...out);
}
const openTips = () => { if (busy || winding) return; topic = topics()[0]?.key ?? ''; sure = false; $('tips').hidden = false; tips(); $('tipshut').focus(); };
$('hint').onclick = openTips; $('formhint').onclick = openTips; $('tipshut').onclick = () => { $('tips').hidden = true; }; $('tips').onclick = e => { if (e.target === $('tips')) $('tips').hidden = true; };
setInterval(() => { if (!$('tips').hidden && document.querySelector<HTMLButtonElement>('#more')?.disabled) tips(); }, 500);

// ── 보고서 ─────────────────────────────────────────────
// 근거를 찾은 문항만 답할 수 있고, 모자란 문항은 어디를 더 볼지 알려 준다
$('report').onclick = () => { if (busy || winding) return; if (!has(s, 'ledger')) { say('아직 쓸 말이 없다. 책상 위부터 살펴보자.'); return; } hush(); $('verdict').textContent = ''; $('form').hidden = false; $('formhint').hidden = !s.lv.sent; $('form').querySelector<HTMLElement>('[type=submit]')!.hidden = !ready(s);
  $('asks').replaceChildren(...REPORT.map((r, i) => { const f = document.createElement('fieldset'), g = document.createElement('legend'), lack = lackOf(s, r); g.textContent = `${i + 1}. ${r.q}`; if (lack.length) { const p = document.createElement('p'); p.className = 'lack'; p.textContent = `아직 모른다. 더 볼 곳: ${lack.join(', ')}`; f.append(g, p); return f; } f.append(g, ...r.o.map((o, k) => { const l = document.createElement('label'), q = document.createElement('input'); q.type = 'radio'; q.name = 'q' + i; q.checked = s.answers[i] === k; q.onchange = () => { s.answers[i] = k; save(); }; l.append(q, o); return l; })); return f; })); };
$('formshut').onclick = () => { $('form').hidden = true; };
$('form').querySelector('form')!.onsubmit = e => { e.preventDefault(); if (!ready(s)) return; const left = s.answers.filter(a => a < 0).length, n = wrong(s.answers); if (left) { $('verdict').textContent = `아직 고르지 않은 칸이 ${left}개 있습니다.`; return; } if (n) { s.lv.sent = 1; save(); sfx.no(); $('formhint').hidden = false; $('verdict').textContent = `앞뒤가 맞지 않는 칸이 ${n}개 있습니다. 서류를 다시 견주어 보세요.`; $('verdict').scrollIntoView({ block: 'nearest' }); return; } $('form').hidden = true; void ending(); };

// ── 처음과 끝 ───────────────────────────────────────────
async function ending() {
  over = true; const sec = Math.floor(s.seconds), hints = s.hints; store.clear(); document.body.classList.add('cine'); sfx.metal();
  for (const [i, [t, at]] of OUTRO.entries()) { if (at && at !== spot) { await go(at); busy = true; } if (i === 1) { sfx.ring(); await wait(1500); sfx.ring(); } if (i === 5) sfx.theme(); if (i === 9) { await wind('열쇠를 시계 방향으로 두 바퀴 돌려 태엽을 감자.', 2); await wait(300); } if (i === 10) { tickTock(true); await wait(1400); } await tell(t); }
  await wait(2500); $('fade').classList.add('on'); await wait(900); document.body.classList.remove('cine'); $('hud').hidden = true; $('result').innerHTML = ''; $('result').append('오병석은 가짜 시계를 맡겨 8천만 원짜리 보험에 넣고, 빌린 카드로 밤에 들어와 도로 가져가려 했다. 하지만 금고는 이미 비어 있었다. 그가 아는 것이 바로 그 증거였다.', document.createElement('br'), document.createElement('br'), `걸린 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초 · 힌트 ${hints}번`); $('end').hidden = false; $('fade').classList.remove('on');
}
$('again').onclick = () => location.reload();
async function begin() {
  startAudio(); ambience('rain'); $('intro').hidden = true; playing = true; $('hud').hidden = false; head.yaw = 0; head.pitch = -.1; hud(); if (saved) { say('살펴보던 곳에서 이어서 합니다.'); return; }
  busy = true; document.body.classList.add('cine'); for (const t of INTRO) await tell(t); document.body.classList.remove('cine'); busy = false; save(); say('책상에 가져온 서류를 놓아 두었다.', 6000);
}
$('start').onclick = () => void begin(); $('fresh').onclick = () => { store.clear(); location.reload(); };

// ── 매 프레임 ──────────────────────────────────────────
let last = performance.now(); const ease = (k: number) => k * k * (3 - 2 * k), sway = new THREE.Vector3(), base = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
goal('room'); base.p.copy(to.p); base.q.copy(to.q); camera.fov = to.fov;
st.renderer.setAnimationLoop(ms => {
  const raw = ms - last, dt = Math.min(.05, Math.max(0, raw / 1000)), t = ms / 1000; last = ms; if (playing && !over) { const b = Math.floor(s.seconds / 20); s.seconds += dt; if (Math.floor(s.seconds / 20) !== b) save(); }
  if (!playing && !calm) { head.yaw = .22 * Math.sin(t * .09); head.pitch = -.06; } goal(spot); if (slide && !down) { if (calm || spot !== 'room') slide = 0; head.yaw += slide * dt; slide *= Math.exp(-6 * dt); if (Math.abs(slide) < .01) slide = 0; }
  if (move < 1) { move = Math.min(1, move + Math.min(.4, raw / 1000) / moveTime); /* 느린 기기에서도 제때 도착하게 */ const k = ease(move); base.p.lerpVectors(from.p, to.p, k); base.q.slerpQuaternions(from.q, to.q, k); camera.fov = from.fov + (to.fov - from.fov) * k; U.k.value = ease(THREE.MathUtils.clamp((move - .15) / .7, 0, 1)); if (move >= 1) { arrive?.(); arrive = null; } } else { const c = 1 - Math.exp(-14 * dt); base.p.copy(to.p); base.q.slerp(to.q, c); camera.fov += (to.fov - camera.fov) * c; }
  camera.position.copy(base.p); camera.quaternion.copy(base.q); if (!calm) { const a = spot === 'room' ? 1 : .35; sway.set(Math.sin(t * .7) * .006 + Math.sin(t * 1.9) * .0018, Math.sin(t * .9 + 1) * .005 + Math.sin(t * 2.3) * .0015, 0).multiplyScalar(a).applyQuaternion(base.q); camera.position.add(sway); camera.quaternion.multiply(tmp.setFromEuler(eul.set(Math.sin(t * .8) * .0022 * a, Math.sin(t * .6 + 2) * .0026 * a, 0))); } camera.updateProjectionMatrix();
  held += ((inspect ? 1 : 0) - held) * (1 - Math.exp(-7 * dt)); st.hand.visible = held > .01; const near = .062 / Math.tan(camera.fov * RAD / 2) / Math.min(1, wide() * 1.15); st.hand.position.set(0, -.12 * (1 - held), -near); st.turn.rotation.set(spin.x, spin.y, 0); st.pane.visible = spot === 'room' || spot === 'desk' || spot === 'alarm' || busy; shown += ((winding ? 1 : 0) - shown) * (1 - Math.exp(-9 * dt)); st.winder.visible = shown > .01; st.winder.position.set(0, -.1 * (1 - shown), -.052 / Math.tan(camera.fov * RAD / 2) / Math.min(1, wide() * 1.15)); if (winding) st.knob.rotation.z += (-winding.a - st.knob.rotation.z) * (1 - Math.exp(-20 * dt)); st.U.dim.value = 1 - Math.max(held, shown) * .6;
  if (inspect && held > .9 && Math.cos(spin.y) * Math.cos(spin.x) < -.75 && !asked) { asked = true; say('뒤 뚜껑 가장자리에 손톱이 들어갈 만한 홈이 있다.', 0, ['뒤 뚜껑 열기', () => { st.plate.visible = true; sfx.metal(); mark('watch'); say(`뚜껑 안쪽에 기계 번호가 있다. ${FAKE}.`, 0, ['감정서와 견주기', () => read('cert')]); }]); }
  signs(); st.tick(dt, t, code.drawer); st.composer.render(); st.pace(raw);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
$('loading').hidden = true; $('start').hidden = false; $('start').textContent = saved ? '이어서 하기' : '들어가기'; $('fresh').hidden = !saved;
if (import.meta.env.DEV) Object.assign(window, { __g: { THREE, st, camera, has, code, get s() { return s; }, set s(v: Play) { s = v; hud(); }, get spot() { return spot; }, get busy() { return busy; }, get inspect() { return inspect; }, get winding() { return winding; }, twist, head, spin, go } });
