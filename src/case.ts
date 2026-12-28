// 사건의 내용과 진행 규칙: 자물쇠 답, 보고서, 힌트, 저장. 화면(three)은 모른다.
import { FAKE, REAL, SAID } from './papers';
export const LOCKS = { drawer: '274', safe: '0317', panel: '7715' } as const;
export type Lock = keyof typeof LOCKS;
/** done: 연 것과 본 것. 서류 이름, 자물쇠 이름, 'key'(뒤판 열쇠), 'clock'(4483 을 엶) */
export interface Play { done: string[]; lv: Record<string, number>; hints: number; seconds: number; answers: number[] }
export const newPlay = (): Play => ({ done: [], lv: {}, hints: 0, seconds: 0, answers: [-1, -1, -1, -1, -1] });
export const has = (s: Play, ...ids: string[]) => ids.every(id => s.done.includes(id));

export interface Ask { q: string; o: string[]; a: number; why: string; need: string[] } // need: 답의 근거가 되는 것
export const REPORT: Ask[] = [
  { q: '한도식이 목요일에 작업실을 나선 때는?', o: ['저녁 7시쯤', '밤 9시 20분쯤', '밤 11시쯤', '밤 11시 반쯤'], a: 1, need: ['alarm', 'spring', 'ledger', 'log'], why: '책상 시계는 나갈 때 태엽을 감고, 서른 시간 뒤에 멈춥니다. 멈춘 시각에서 서른 시간을 거슬러 올라가 보세요. 경비 기록과도 맞아야 합니다.' },
  { q: '목요일 밤 11시 6분에 들어온 사람은?', o: ['한도식', '건물 관리인', '오병석', '모르는 도둑'], a: 2, need: ['log', 'ledger', 'contract'], why: '기록에 남은 카드 번호를 보고, 그때 그 카드를 누가 갖고 있었는지 장부에서 찾아보세요.' },
  { q: '오병석의 말에서, 금고를 직접 열어 본 사람만 할 수 있는 말은?', o: SAID, a: 3, need: ['claim'], why: '문은 잠겨 있었습니다. 문밖에 서 있던 사람이 알 수 없는 것이 하나 있습니다.' },
  { q: '오병석이 맡긴 회중시계는?', o: ['진품이고, 도둑맞았다', '진품이고, 작업실에 있다', '가짜이고, 작업실에 있다', '가짜이고, 한도식이 가져갔다'], a: 2, need: ['watch', 'cert'], why: '감정서에 적힌 기계 번호와 시계에 새겨진 번호를 한 자리씩 견주어 보세요.' },
  { q: '한도식은 지금 어디에 있을까?', o: ['외국으로 달아났다', '고향 집에 숨어 있다', '병원에 입원해 있다', '오병석의 집에 갇혀 있다'], a: 2, need: ['calendar', 'ledger'], why: '벽 달력의 빨간 글씨를 보세요. 전날 밤부터 굶고, 아침 8시에 무언가를 하고, 일주일 뒤에 실밥을 뽑습니다.' }];
export const wrong = (a: number[]) => REPORT.filter((r, i) => a[i] !== r.a).length;
/** 보고서를 쓰는 데 있어야 하는 것 */
export const NEED = [...new Set(REPORT.flatMap(r => r.need))];

export interface Task { id: string; needs: string[]; name: string; hints: string[] }
export const TASKS: Task[] = [
  { id: 'ledger', needs: [], name: '책상 위', hints: ['책상에 다가가 펼쳐진 장부를 읽어 보세요.'] },
  { id: 'claim', needs: [], name: '책상 위', hints: ['책상 오른쪽에 가져온 서류 두 장이 있습니다. 사고 접수서부터 읽어 보세요.'] },
  { id: 'cert', needs: [], name: '책상 위', hints: ['책상 오른쪽, 접수서 뒤에 감정서 사본이 있습니다.'] },
  { id: 'drawer', needs: ['ledger'], name: '책상 서랍', hints: ['장부 왼쪽 아래에 서랍 번호 이야기가 있습니다. 가게의 번지가 필요합니다.', '번지는 오른쪽 벽 사업자 등록증에 있습니다. 호수가 아니라 길 이름 뒤의 숫자입니다.', '세운로 274, 304호. 번호는 274입니다.'] },
  { id: 'contract', needs: ['drawer'], name: '열린 서랍', hints: ['서랍 안에 경비 계약서가 있습니다.'] },
  { id: 'safenote', needs: ['drawer'], name: '열린 서랍', hints: ['서랍 안에 노란 쪽지가 있습니다.'] },
  { id: 'spring', needs: ['drawer'], name: '열린 서랍', hints: ['서랍 안쪽에 작은 초록색 카드가 있습니다.'] },
  { id: 'safe', needs: ['safenote'], name: '금고', hints: ['노란 쪽지에 따르면 번호는 첫 손님이 시계를 맡긴 날입니다. 그 시계는 아직 이 방에 있습니다.', '장부에서 0001번은 괘종시계입니다. 왼쪽 구석의 큰 시계에 꼬리표가 달려 있습니다.', '1984년 3월 17일. 번호는 0317입니다.'] },
  { id: 'panel', needs: ['contract'], name: '문 옆 경비 단말기', hints: ['서랍에 있던 계약서에 드나든 기록을 보는 법이 있습니다.', '비밀번호는 계약 번호의 마지막 네 자리입니다.', '2019-3306-7715. 번호는 7715입니다.'] },
  { id: 'key', needs: ['safe'], name: '열린 금고', hints: ['금고 안에 작은 열쇠가 있습니다.'] },
  { id: 'clock', needs: ['key', 'ledger'], name: '왼쪽의 시계들', hints: ['장부에 「다른 데 넣어 두고, 장부에도 안 적는다」고 했습니다. 방에 있는 시계의 꼬리표와 장부의 목록을 견주어 보세요.', '장부는 4482에서 4484로 건너뜁니다. 없는 번호가 하나 있습니다.', '서랍장 위의 나무 시계 둘 가운데 꼬리표가 4483인 것을 여세요.'] },
  { id: 'watch', needs: ['clock'], name: '나무 시계 속', hints: ['나무 시계 속의 회중시계를 꺼내서 뒤집어 보세요. 뒤 뚜껑을 열면 안쪽에 번호가 있습니다.'] },
  { id: 'alarm', needs: [], name: '책상 시계', hints: ['책상 위의 탁상시계가 멈춰 있습니다. 몇 시인지 가까이에서 보세요.'] },
  { id: 'calendar', needs: [], name: '오른쪽 벽', hints: ['오른쪽 벽의 달력을 보세요.'] }];
export const nextTask = (s: Play) => TASKS.find(t => !s.done.includes(t.id) && has(s, ...t.needs));
export const ready = (s: Play) => TASKS.every(t => s.done.includes(t.id));

const KEY = 'thirty-hours';
export function load(raw: string | null): Play | null { try { const s = JSON.parse(raw ?? 'null') as Play; return s && Array.isArray(s.done) && s.done.every(d => typeof d === 'string') && s.lv && typeof s.lv === 'object' && [s.hints, s.seconds].every(v => Number.isFinite(v) && v >= 0) && Array.isArray(s.answers) && s.answers.length === REPORT.length && s.answers.every(Number.isInteger) ? s : null; } catch { return null; } }
export const store = { get: () => { try { return load(localStorage.getItem(KEY)); } catch { return null; } }, set: (s: Play) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장만 안 됨 */ } }, clear: () => { try { localStorage.removeItem(KEY); } catch { /* 저장만 안 됨 */ } } };

export const INTRO = ['10월 25일 일요일, 밤 11시 18분. 비.', '시계 수리공 한도식이 사흘째 연락되지 않는다.', '그가 맡아 둔 8천만 원짜리 회중시계도 함께 사라졌다고 한다.', '나는 보험 조사원이다. 건물 관리인이 문을 열고 불을 켜 주었다.', '내일 아침까지 보고서를 내야 한다. 그는 정말 시계를 훔쳤을까.'];
export const OUTRO: [string, 'alarm' | 'desk' | ''][] = [['보고서를 보냈다. 12시 10분.', 'desk'], ['그때 작업실 전화가 울린다.', ''], ['「여보세요? 거기 누구요? 불이 켜졌다고 관리실에서 연락이 와서.」', ''], ['「한도식입니다. 쓸개 떼러 며칠 병원에 있어요. 전화기는 꺼 놨고. 애들이 알면 걱정하니까.」', ''], ['보험 회사라고 하자, 그가 조용히 웃는다.', ''], ['「그 회중시계요? 가짜예요. 진짜는 오 사장이 갖고 있겠지. 그래서 잘 숨겨 뒀는데.」', ''], ['「찾았습니다. 4483번이요.」', ''], ['「…허허. 장부까지 봤구먼.」', ''], ['「그럼 온 김에, 책상 시계 태엽 좀 감아 주겠소? 그놈이 서른 시간밖에 못 가거든.」', 'alarm'], ['태엽을 끝까지 감았다.', 'alarm'], ['사흘 만에, 작업실에 시계 소리가 돌아왔다.', 'alarm']];
export { FAKE, REAL };
