// Poly Haven(CC0) 원본을 data/raw 에 받는다. 굽는 데만 쓰므로 2k 재질 그대로 둔다. 실행: node src/tools/fetch-assets.mjs
import { access, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const H = { 'User-Agent': 'asset-fetch/1.0' }, RAW = 'data/raw';
export const MODELS = ['alarm_clock_01', 'mantel_clock_01', 'vintage_grandfather_clock_01', 'vintage_pocket_watch', 'pocket_watch', 'wall_clock', 'vintage_telephone_wall_clock', 'magnifying_glass_01', 'screwdrivers_02', 'flathead_screwdriver', 'bench_vice_01', 'desk_lamp_arm_01', 'metal_tool_chest', 'vintage_wooden_drawer_01', 'wooden_table_02', 'metal_office_desk', 'painted_wooden_chair_01', 'metal_stool_02', 'standing_picture_frame_01', 'hanging_picture_frame_01', 'small_oil_can_01', 'pliers', 'round_spectacles', 'potted_plant_04', 'decorative_book_set_01', 'cardboard_box_01', 'vintage_electric_kettle', 'hanging_industrial_lamp', 'steel_frame_shelves_01'];
export const TEXTURES = ['old_linoleum_flooring_01', 'beige_wall_001', 'painted_plaster_wall', 'wood_table_worn', 'blue_metal_plate', 'brown_leather'];
export const HDRIS = ['cobblestone_street_night', 'hansaplatz'];
const jobs = [], add = (url, file) => jobs.push([url, file]), files = async id => { const r = await fetch(`https://api.polyhaven.com/files/${id}`, { headers: H }); if (!r.ok) { console.log('없음', id); return null; } return r.json(); };
await Promise.all([
  ...TEXTURES.map(async id => { const f = await files(id); if (f) for (const m of ['Diffuse', 'nor_gl', 'arm']) if (f[m]) add(f[m]['2k'].jpg.url, join(RAW, id, m + '.jpg')); else console.log('재질 없음', id, m); }),
  ...MODELS.map(async id => { const f = await files(id); if (!f) return; if (!f.gltf) { console.log('gltf 없음', id); return; } const g = (f.gltf['2k'] ?? f.gltf['1k']).gltf; add(g.url, join(RAW, id, id + '.gltf')); for (const [p, v] of Object.entries(g.include)) add(v.url, join(RAW, id, p)); }),
  ...HDRIS.map(async id => { const f = await files(id); if (f) add(f.hdri['2k'].hdr.url, join(RAW, 'hdri', id + '.hdr')); })]);
let n = 0; await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = jobs.pop());) { const [url, file] = j; if (await access(file).then(() => true, () => false)) continue; const r = await fetch(url, { headers: H }); if (!r.ok) throw new Error(`${r.status} ${url}`); await mkdir(dirname(file), { recursive: true }); await writeFile(file, Buffer.from(await r.arrayBuffer())); n++; } }));
console.log('받은 파일', n);
