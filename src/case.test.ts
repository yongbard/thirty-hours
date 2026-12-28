import { expect, test } from 'vitest';
import { LOCKS, NEED, REPORT, TASKS, has, load, newPlay, nextTask, ready, wrong } from './case';
import { CUSTODY, FAKE, LOG, PAPERS, REAL, SAID } from './papers';
import { SHOTS } from './spots';
/** 캔버스 없이 서류에 적힌 글만 모은다 */
const words = (id: string) => { const out: string[] = [], c = new Proxy({}, { get: (_t, k) => (k === 'fillText' ? (t: string) => out.push(t) : k === 'measureText' ? (t: string) => ({ width: t.length * 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); PAPERS[id].draw(c as never); return out.join(' '); };
test('힌트가 가리키는 순서대로 끝까지 간다', () => { const s = newPlay(); for (let i = 0; i < 40; i++) { const t = nextTask(s); if (!t) break; expect(t.hints.length).toBeGreaterThan(0); s.done.push(t.id); } expect(ready(s)).toBe(true); for (const n of NEED) expect(has(s, n === 'log' ? 'panel' : n), n).toBe(true); expect(new Set(TASKS.map(t => t.id)).size).toBe(TASKS.length); });
test('자물쇠의 답이 서류에 있다', () => { expect(words('license')).toContain(`세운로 ${LOCKS.drawer}, 304호`); expect(words('contract')).toContain(`-${LOCKS.panel}`); expect(words('tag0001')).toContain(`${Number(LOCKS.safe.slice(0, 2))}월 ${Number(LOCKS.safe.slice(2))}일`); });
test('숨긴 시계는 장부에 없는 번호 하나다', () => { const n = CUSTODY.map(c => c[0]); expect(n).not.toContain('4483'); expect(n).toContain('4482'); expect(n).toContain('4484'); });
test('멈춘 시계에서 서른 시간을 거스르면 카드 1번이 나간 때다', () => { const out = LOG.find(l => l[3] === '카드 1' && l[2] === '설정')![1].split(':').map(Number), left = ((3 * 60 + 20 - 30 * 60) % 1440 + 1440) % 1440; expect(left).toBe(21 * 60 + 20); expect(Math.abs(out[0] * 60 + out[1] - left)).toBeLessThan(6); expect(REPORT[0].o[REPORT[0].a]).toContain('9시 20분'); });
test('11시 통화는 있을 수 없다: 그때 작업실에는 아무도 없었다', () => { const thu = LOG.filter(l => l[0].endsWith('목')); expect(thu[1][2]).toBe('설정'); expect(thu[1][1] < '23:00' && thu[2][1] > '23:00').toBe(true); expect(SAID[REPORT[2].a]).toContain('금고'); expect(words('claim')).toContain('금고까지'); });
test('감정서 번호와 시계 번호가 다르다', () => { expect(words('cert')).toContain(REAL); expect(FAKE).not.toBe(REAL); expect([...FAKE].sort().join()).toBe([...REAL].sort().join()); });
test('달력의 요일이 맞다', () => { expect(new Date(2026, 9, 22).getDay()).toBe(4); expect(new Date(2026, 9, 25).getDay()).toBe(0); });
test('보고서 채점', () => { expect(wrong(REPORT.map(r => r.a))).toBe(0); expect(wrong([-1, -1, -1, -1, -1])).toBe(5); });
test('저장: 망가진 것은 버린다', () => { const s = newPlay(); s.done.push('ledger'); expect(load(JSON.stringify(s))).toEqual(s); for (const bad of ['', '{}', '{"done":[1]}', JSON.stringify({ ...s, answers: [0] })]) expect(load(bad)).toBeNull(); });
test('카메라 자리 이름이 겹치지 않는다', () => expect(new Set(SHOTS.map(s => s.id)).size).toBe(SHOTS.length));
