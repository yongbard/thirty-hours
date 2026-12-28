// 카메라가 서는 자리와, 게임에서 누르는 자리의 치수(미터). 굽는 쪽(room.ts)과 게임(play.ts)이 같이 쓴다.
export type V3 = [number, number, number];
export interface Shot { id: string; at: V3; to: V3; state?: 'drawer' | 'safe' | 'clock'; f?: number; fov?: number } // f: 조리개. 없으면 전부 또렷하다
export const PANO: V3 = [.1, 1.5, .55];
/** 다가간 자리. 그림은 2048x2048, 시야각 62도 */
export const FOV = 62;
export const SHOTS: Shot[] = [
  { id: 'desk', at: [.05, 1.62, -.42], to: [.05, .8, -1.16] },
  { id: 'deskTall', at: [.05, 1.62, -.42], to: [.05, .8, -1.16], fov: 88 }, // 세로 화면의 책상
  { id: 'alarm', at: [-.32, 1.0, -.78], to: [-.42, .87, -1.32], f: 3.5 },
  { id: 'drawer', at: [.7, .78, -.33], to: [.78, .655, -.66], f: 5.6 },
  { id: 'drawerOpen', at: [.74, 1.2, -.12], to: [.78, .6, -.54], state: 'drawer', f: 8 },
  { id: 'shelf', at: [-.55, 1.3, .02], to: [-2.1, 1.16, .02], f: 5.6 },
  { id: 'grand', at: [-1.0, 1.55, 1.24], to: [-1.76, 1.42, 1.24], f: 5.6 },
  { id: 'clockOpen', at: [-1.42, 1.1, .32], to: [-1.82, .99, .32], state: 'clock', f: 4 },
  { id: 'safe', at: [1.0, 1.08, -.42], to: [1.49, .95, -.42], f: 5.6 },
  { id: 'safeOpen', at: [1.05, 1.2, -.42], to: [1.75, .92, -.42], state: 'safe', f: 8 },
  { id: 'wall', at: [1.2, 1.62, .55], to: [2.2, 1.6, .55] },
  { id: 'panel', at: [.42, 1.45, 1.42], to: [.42, 1.42, 1.87], f: 4 }];
/** 열 개짜리 숫자판의 단추 자리(가로, 세로). 1 ~ 9 다음 0 */
export const keyAt = (i: number, s: number): [number, number] => [((i === 9 ? 1 : i % 3) - 1) * s, (1.5 - (i === 9 ? 3 : Math.floor(i / 3))) * s];
export const SAFE = { x: 1.49, y: .94, z: -.42, w: .52, h: .46, d: .46, key: .036, kx: -.1, ky: -.02, lcd: [-.1, .125, .13, .045] as const };
export const BOX = { x: .42, y: 1.42, z: 1.885, w: .17, h: .25, key: .034, ky: -.045, lcd: [0, .075, .13, .06] as const };
/** 책상 서랍의 번호 자물쇠 */
export const LOCK = { x: .78, y: .655, z: -.66, r: .013, w: .012, gap: .0155 };
