// 서류와 벽에 붙은 것들을 캔버스에 그린다. 방을 구울 때의 재질과, 게임에서 크게 보는 화면이 같이 쓴다.
export type C = CanvasRenderingContext2D;
export const SERIF = '"Gowun Batang", serif', PEN = '"Nanum Pen Script", "Gowun Batang", cursive', SANS = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
const INK = '#22201d', RED = '#a8321f', BLUE = '#24427a', PENCIL = '#55504a';
let heard: string[] | null = null; // 읽어 주기에 쓰려고 적힌 글을 모은다
interface O { font?: string; color?: string; w?: number; gap?: number; bold?: boolean; align?: CanvasTextAlign }
/** 글 한 덩이. 폭을 넘으면 줄을 바꾸고, 다음 줄의 y 를 준다 */
export function text(c: C, t: string, x: number, y: number, size: number, o: O = {}) {
  c.font = `${o.bold ? 700 : 400} ${size}px ${o.font ?? SERIF}`; c.fillStyle = o.color ?? INK; c.textAlign = o.align ?? 'left'; c.textBaseline = 'alphabetic'; const lh = size * (o.gap ?? 1.5), put = (l: string) => { heard?.push(l); c.fillText(l, x, y); y += lh; };
  for (const para of t.split('\n')) { let line = ''; for (const word of para.split(' ')) { const n = line ? line + ' ' + word : word; if (o.w && line && c.measureText(n).width > o.w) { put(line); line = word; } else line = n; } put(line); }
  return y;
}
const pen = (c: C, t: string, x: number, y: number, size = 58, o: O = {}) => text(c, t, x, y, size, { font: PEN, gap: 1.12, color: BLUE, ...o });
const line = (c: C, color: string, w: number, ...p: number[]) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sheet(c: C, w: number, h: number, color = '#f1ece0', seed = 1, old = 1) {
  c.fillStyle = color; c.fillRect(0, 0, w, h); const r = rng(seed * 97 + 5);
  for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, q = 60 + r() * 220, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(120,90,50,${(.015 + r() * .04) * old})`); g.addColorStop(1, 'rgba(120,90,50,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < w * h / 900; i++) { c.fillStyle = `rgba(80,60,40,${r() * .05})`; c.fillRect(r() * w, r() * h, 2, 2); }
}
const stamp = (c: C, t: string, x: number, y: number, s = 44) => { c.save(); c.translate(x, y); c.rotate(-.14); c.globalAlpha = .8; c.strokeStyle = RED; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, s * 1.15, 0, 7); c.stroke(); text(c, t, 0, s * .28, s * .72, { color: RED, bold: true, align: 'center' }); c.restore(); };

/** 장부에 적힌 시계. 선반의 4483 은 일부러 빠져 있다 */
export const CUSTODY: [string, string, string][] = [['0001', '괘종시계', '첫 손님. 찾아가지 않음'], ['4471', '전화기 모양 벽시계', '식당 사장님'], ['4478', '둥근 벽시계', '3층 사무실'], ['4480', '빨간 탁상시계', '학생'], ['4482', '나무 시계', '이 선생님'], ['4484', '금 회중시계', '오병석 사장']];
export const LOG: [string, string, string, string][] = [['10/22 목', '08:52', '해제', '카드 1'], ['10/22 목', '21:24', '설정', '카드 1'], ['10/22 목', '23:06', '해제', '카드 2'], ['10/22 목', '23:31', '설정', '카드 2'], ['10/25 일', '23:18', '해제', '관리실']];
export const REAL = '48213', FAKE = '48231';
/** 진술서의 문장. 보고서에서 하나를 고른다 */
export const SAID = ['목요일 밤 11시쯤 작업실 전화로 한도식 씨와 통화했습니다.', '금요일 아침에 가 보니 문이 잠겨 있었습니다.', '휴대 전화도 꺼져 있습니다.', '금고까지 싹 비우고 도망간 게 분명합니다.'];

// 장부는 펼친 채로 구웠고, 읽을 때는 한 쪽씩 크게 보여 준다
const ledgerSheet = (c: C) => {
    sheet(c, 1600, 1130, '#f0ead9', 11, 1); const g = c.createLinearGradient(740, 0, 860, 0); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(.5, 'rgba(60,40,20,.35)'); g.addColorStop(1, 'rgba(60,40,20,0)'); c.fillStyle = g; c.fillRect(740, 0, 120, 1130); for (let y = 150; y < 1100; y += 62) { line(c, 'rgba(60,90,140,.22)', 2, 50, y, 750, y); line(c, 'rgba(60,90,140,.22)', 2, 850, y, 1550, y); }
};
const ledgerLeft = (c: C) => {
    text(c, '맡아 둔 시계', 400, 100, 44, { bold: true, align: 'center' }); CUSTODY.forEach(([n, a, b], i) => { const y = 200 + i * 78; pen(c, n, 60, y, 48, { color: INK }); pen(c, a, 175, y, 44, { color: INK }); pen(c, b, 480, y, 38); });
    let y = 730; y = pen(c, '퇴근할 때 책상 시계 태엽 끝까지 감기.', 60, y, 46, { w: 670, color: PENCIL }) + 18; pen(c, '책상 서랍 번호는 우리 가게 번지. 호수 아님!', 60, y, 46, { w: 670, color: PENCIL });
};
const ledgerRight = (c: C) => {
    text(c, '10월', 1200, 100, 44, { bold: true, align: 'center' }); let y = 195; for (const [d, t] of [['19 월', '오 사장이 금 회중시계를 맡겼다. 짐 옮긴다고 해서 경비 카드 2번을 빌려줬다.'], ['20 화', '시계를 금고에 넣었다. 번호 누르는 걸 오 사장이 다 봤다. 카드도 아직 안 돌려준다.'], ['21 수', '시계 뒤 뚜껑을 열어 봤다. 이상하다. 감정서를 다시 보고 싶다.'], ['22 목', '금고에는 못 두겠다. 다른 데 숨기고 장부에도 안 적는다. 며칠 비우니 다녀와서 물어보자.']]) { pen(c, d, 860, y, 46, { color: RED }); y = pen(c, t, 985, y, 48, { w: 560, color: INK }) + 26; }
};

export interface Paper { t: string; w: number; h: number; draw: (c: C) => void }
export const PAGES: Record<string, Paper> = { ledger: { t: '작업 장부 1쪽', w: 800, h: 1130, draw: c => { ledgerSheet(c); ledgerLeft(c); } }, ledger2: { t: '작업 장부 2쪽', w: 800, h: 1130, draw: c => { c.translate(-800, 0); ledgerSheet(c); ledgerRight(c); } } };
export const PAPERS: Record<string, Paper> = {
  claim: { t: '사고 접수서', w: 1000, h: 1060, draw: c => {
    sheet(c, 1000, 1060, '#f6f5f0', 3, .3); text(c, '사고 접수서', 500, 130, 62, { bold: true, align: 'center' }); line(c, INK, 4, 80, 170, 920, 170); let y = 235;
    for (const [a, b] of [['접수', '10월 23일 금요일 오전 9시 12분, 전화'], ['접수한 사람', '오병석 (시계 수집가)'], ['물건', '1912년 금 회중시계, 한 개'], ['보험금', '80,000,000원'], ['수리공', '한도식 (68세), 연락 안 됨']]) { text(c, a, 90, y, 34, { color: '#6a645a' }); text(c, b, 300, y, 36); line(c, 'rgba(0,0,0,.18)', 2, 80, y + 22, 920, y + 22); y += 66; }
    text(c, '접수한 사람의 말', 90, y + 30, 38, { bold: true }); y += 100; for (const t of SAID) y = text(c, `「${t}」`, 90, y, 38, { w: 820, gap: 1.45 }) + 14; stamp(c, '접수', 840, 95); } },
  cert: { t: '감정서 사본', w: 1000, h: 1414, draw: c => {
    sheet(c, 1000, 1414, '#efe9da', 5, .7); c.strokeStyle = '#8a7340'; c.lineWidth = 6; c.strokeRect(45, 45, 910, 1324); c.lineWidth = 2; c.strokeRect(60, 60, 880, 1294); text(c, '감 정 서', 500, 190, 84, { bold: true, align: 'center' }); let y = 320;
    for (const [a, b] of [['품목', '금 회중시계'], ['만든 해', '1912년'], ['지름', '52 mm'], ['기계 번호', REAL], ['상태', '좋음. 뒤 뚜껑 안쪽에 번호가 새겨져 있음'], ['소유자', '오병석']]) { text(c, a, 130, y, 42, { color: '#6a5a34' }); y = text(c, b, 370, y, 46, { bold: a === '기계 번호', w: 500, gap: 1.3 }) + 34; }
    text(c, '위 물건은 진품임을 확인합니다.', 500, 1020, 46, { align: 'center' }); text(c, '2018년 4월', 500, 1110, 40, { align: 'center' }); stamp(c, '감정', 690, 1210, 54); } },
  license: { t: '사업자 등록증', w: 1000, h: 1300, draw: c => {
    sheet(c, 1000, 1300, '#f3efe2', 7, 1); c.strokeStyle = '#4a6a58'; c.lineWidth = 10; c.strokeRect(40, 40, 920, 1220); text(c, '사업자 등록증', 500, 190, 74, { bold: true, align: 'center' }); let y = 340; for (const [a, b] of [['상호', '한시계'], ['대표', '한도식'], ['여는 날', '1984년 3월 2일'], ['사업장', '세운로 274, 304호'], ['하는 일', '시계 수리']]) { text(c, a, 120, y, 46, { color: '#4a5a50' }); text(c, b, 360, y, 54, { bold: true }); y += 120; } text(c, '1984년 3월', 500, 1040, 46, { align: 'center' }); stamp(c, '세무서', 760, 1100, 60); } },
  calendar: { t: '벽 달력', w: 1000, h: 1200, draw: c => {
    sheet(c, 1000, 1200, '#f7f5ee', 9, .4); c.fillStyle = '#274a63'; c.fillRect(0, 0, 1000, 190); text(c, '10', 80, 150, 130, { bold: true, color: '#fff' }); text(c, '2026', 920, 130, 60, { color: '#dfe8ee', align: 'right' }); [...'일월화수목금토'].forEach((t, i) => text(c, t, 100 + i * 133, 265, 38, { bold: true, align: 'center', color: i ? INK : RED }));
    for (let d = 1; d <= 31; d++) { const q = d + 3, x = 100 + q % 7 * 133, y = 350 + Math.floor(q / 7) * 165; text(c, String(d), x, y, 48, { align: 'center', color: q % 7 ? INK : RED }); if (d >= 2 && d < 22 && q % 7) line(c, 'rgba(36,66,122,.55)', 4, x - 34, y + 14, x + 34, y - 38); }
    const at = (d: number, t: string) => { const q = d + 3; pen(c, t, 100 + q % 7 * 133, 350 + Math.floor(q / 7) * 165 + 46, 38, { align: 'center', color: RED, gap: .95 }); }; at(22, '밤부터\n굶기'); at(23, '아침 8시'); at(30, '실밥\n뽑기'); c.strokeStyle = RED; c.lineWidth = 6; c.beginPath(); c.ellipse(100 + 5 * 133, 335 + 3 * 165, 50, 42, .1, 0, 7); c.stroke(); } },
  ledger: { t: '작업 장부', w: 1600, h: 1130, draw: c => {
    ledgerSheet(c); ledgerLeft(c); ledgerRight(c); } },
  spring: { t: '탁상시계 보증 카드', w: 1000, h: 700, draw: c => { sheet(c, 1000, 700, '#e6ecdf', 13, 1); text(c, '태엽 탁상시계', 500, 130, 60, { bold: true, align: 'center' }); line(c, INK, 3, 90, 175, 910, 175); let y = 270; for (const t of ['태엽을 끝까지 감으면 서른 시간 갑니다.', '그 뒤에는 바늘이 그 자리에 멈춥니다.']) y = text(c, t, 90, y, 44, { w: 820 }) + 16; pen(c, '밥은 하루 한 번!', 610, 620, 64); } },
  contract: { t: '경비 계약서', w: 1000, h: 1300, draw: c => {
    sheet(c, 1000, 1300, '#f4f4f2', 15, .4); text(c, '무인 경비 계약서', 500, 140, 62, { bold: true, align: 'center' }); line(c, INK, 4, 80, 180, 920, 180); let y = 270; for (const [a, b] of [['고객', '한시계 한도식'], ['계약 번호', '2019-3306-7715'], ['카드', '두 장 (1번, 2번)']]) { text(c, a, 90, y, 40, { color: '#5a5f66' }); text(c, b, 330, y, 46, { bold: true }); y += 90; }
    y = text(c, '드나든 기록 보는 법', 90, y + 40, 44, { bold: true }) + 14; for (const t of ['문 옆 단말기에 비밀번호 네 자리를 누릅니다.', '비밀번호는 계약 번호의 마지막 네 자리입니다.', '나갈 때는 「설정」, 들어올 때는 「해제」로 남습니다.']) y = text(c, t, 90, y, 40, { w: 820 }) + 14; pen(c, '1번 카드는 내 것. 비밀번호는 안 바꿨음.', 90, y + 40, 56, { w: 800 }); } },
  safenote: { t: '금고 쪽지', w: 900, h: 640, draw: c => { sheet(c, 900, 640, '#f5e79a', 17, .8); pen(c, '금고 번호\n첫 손님이 시계를 맡긴 날.\n월, 일 네 자리.\n\n(그 시계는 아직 여기 있다)', 80, 130, 78, { w: 760, color: INK }); } },
  tag0001: { t: '괘종시계의 꼬리표', w: 900, h: 620, draw: c => { tagFace(c, '0001'); pen(c, '1984년 3월 17일\n첫 손님. 이사 가서 못 찾아가심.\n팔지 않음.', 110, 330, 62, { w: 700, color: INK }); } },
  log: { t: '드나든 기록', w: 1000, h: 860, draw: c => { c.fillStyle = '#dfe7df'; c.fillRect(0, 0, 1000, 860); text(c, '최근 기록', 500, 110, 54, { bold: true, align: 'center', font: SANS }); line(c, '#3a4a40', 3, 70, 150, 930, 150); LOG.forEach((l, i) => { const y = 240 + i * 92; l.forEach((t, k) => { if (i !== 1 || k !== 1) { text(c, t, [80, 330, 530, 720][k], y, 48, { font: SANS, color: '#1c2a22', bold: k === 1 }); return; } c.fillStyle = '#2c3a32'; for (let q = 0; q < 9; q++) c.fillRect(322 + q % 3 * 5, y - 44 + q * 6, 150 - q % 4 * 9, 4); /* 낡은 화면이라 이 줄의 시각만 안 보인다 */ }); }); text(c, '10/23 금, 10/24 토: 기록 없음', 80, 740, 38, { font: SANS, color: '#4a5a50' }); text(c, '화면이 낡아 한 줄은 시각이 안 보인다.', 80, 805, 38, { font: SANS, color: '#7a4a2a' }); } },
  receipt: { t: '금고 안의 쪽지', w: 900, h: 700, draw: c => { sheet(c, 900, 700, '#f2efe6', 19, .6); pen(c, '이 금고를 여는 사람에게.\n\n찾는 시계는 여기 없습니다.\n궁금하면 주인과 같이 뒤 뚜껑을 열어 봅시다.\n\n한도식', 80, 130, 64, { w: 740, color: INK }); } },
};
export const tagFace = (c: C, no: string) => { c.fillStyle = '#2a241d'; c.fillRect(0, 0, 900, 620); c.save(); c.beginPath(); c.moveTo(150, 30); c.lineTo(870, 30); c.lineTo(870, 590); c.lineTo(150, 590); c.lineTo(30, 450); c.lineTo(30, 170); c.closePath(); c.clip(); sheet(c, 900, 620, '#e9dcb8', Number(no) % 50, 1); c.restore(); c.fillStyle = '#2a241d'; c.beginPath(); c.arc(105, 310, 24, 0, 7); c.fill(); text(c, `No. ${no}`, 500, 190, 110, { bold: true, align: 'center' }); };
/** 캔버스에 그린다. 적힌 글을 돌려준다 */
export function render(p: { w: number; h: number; draw: (c: C) => void }, cv: HTMLCanvasElement, scale = 1) { cv.width = Math.round(p.w * scale); cv.height = Math.round(p.h * scale); const c = cv.getContext('2d')!; c.scale(scale, scale); heard = []; p.draw(c); const t = heard.join(' '); heard = null; return t; }
/** 그리기 전에 글꼴을 불러 둔다 */
export async function fonts() { const cv = document.createElement('canvas'); let all = '0123456789No.'; for (const p of Object.values(PAPERS)) all += render(p, cv, .05); const s = [...new Set(all)].join(''); await Promise.all([`400 40px ${SERIF}`, `700 40px ${SERIF}`, `400 40px "Nanum Pen Script"`].map(f => document.fonts.load(f, s))).catch(() => { /* 기본 글꼴로 그린다 */ }); }
