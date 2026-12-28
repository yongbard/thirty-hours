// Web Audio 합성 소리. 파일 없음.
let ctx: AudioContext | null = null, out: GainNode;
export let muted = false;
export function setMuted(m: boolean) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : .7, ctx.currentTime, .05); }
export function startAudio() {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = muted ? 0 : .7; out.connect(ctx.destination);
  // 낮게 깔리는 방 소리
  const src = noise(4); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170;
  const g = ctx.createGain(); g.gain.value = .16;
  src.connect(f).connect(g).connect(out); src.start();
}
function noise(sec: number) {
  const b = ctx!.createBuffer(1, ctx!.sampleRate * sec, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx!.createBufferSource(); s.buffer = b; return s;
}
function tone(freq: number, dur: number, vol: number, delay = 0, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function burst(freq: number, dur: number, vol: number, delay = 0, q = 1.5) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = noise(dur), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t);
}
/** 뒤에 깔리는 소리: 비, 바람. 빈 글이면 끈다 */
let bed: { s: AudioBufferSourceNode; g: GainNode } | null = null;
export function ambience(kind: '' | 'rain' | 'wind') {
  if (!ctx) return; if (bed) { const b = bed; b.g.gain.setTargetAtTime(0, ctx.currentTime, .4); b.s.stop(ctx.currentTime + 2.5); bed = null; } if (!kind) return;
  const s = noise(4), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.loop = true; f.type = kind === 'rain' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'rain' ? 1500 : 420; g.gain.value = 0; g.gain.setTargetAtTime(kind === 'rain' ? .05 : .12, ctx.currentTime, .8); s.connect(f).connect(g).connect(out); s.start(); bed = { s, g };
}
/** 태엽 시계의 똑딱 소리. 끝 장면에서 켠다 */
let ticking = 0;
export function tickTock(on: boolean) { clearInterval(ticking); let n = 0; if (on) ticking = window.setInterval(() => { burst(n++ % 2 ? 2500 : 3300, .025, .55, 0, 7); burst(900, .02, .25, .004, 5); }, 250); }
export const sfx = {
  key: () => { tone(1046, .07, .07); burst(2600, .02, .3, 0, 4); },
  tick: () => { burst(3200, .03, .5, 0, 4); tone(1700, .05, .05); },
  no: () => { tone(220, .16, .12, 0, 'square'); tone(196, .22, .12, .16, 'square'); },
  paper: () => { for (let i = 0; i < 6; i++) burst(2600 + Math.random() * 2400, .07, .12, i * .035, .8); },
  step: () => { burst(190, .1, .5); burst(1300, .035, .1, .02); },
  drawer: () => { burst(1800, .03, .7, 0, 3); for (let i = 0; i < 12; i++) burst(260 + i * 14, .1, .28, .12 + i * .05, 1.2); burst(140, .16, .9, .74); },
  safe: () => { tone(1318, .1, .08); tone(1760, .18, .08, .1); burst(300, .12, 1, .4); tone(70, .3, .4, .42); for (let i = 0; i < 6; i++) burst(180, .14, .3, .6 + i * .09); },
  wood: () => { burst(1400, .02, .6, 0, 4); burst(420, .09, .6, .1, 2); },
  metal: () => { tone(2637, .5, .05); tone(3951, .35, .03, .02); burst(4200, .03, .3, 0, 5); },
  wind: () => { for (let i = 0; i < 22; i++) burst(2400 + (i % 2) * 500, .035, .45, i * .075, 5); },
  ring: () => { for (const d of [0, .55]) for (let i = 0; i < 12; i++) { tone(1180, .06, .07, d + i * .034); tone(940, .06, .06, d + i * .034 + .017); } },
  theme: () => { [294, 349, 440, 392, 349, 294, 262, 294, 349, 440, 523, 440].forEach((f, i) => { tone(f, 3.2, .05, i * .75); tone(f / 2, 3.6, .035, i * .75, 'triangle'); }); },
};
