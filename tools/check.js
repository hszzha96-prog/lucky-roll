// 检查内容表和素材对不对得上：node tools/check.js
import { existsSync } from 'node:fs';
import { SYMBOLS, ITEMS, FUSE, LENSES, ITEM } from '../js/data.js';
import { SEASONS } from '../js/seasons.js';
import { PHOTOS } from '../js/photos.js';

const root = new URL('..', import.meta.url), bad = [], ids = new Set(SYMBOLS.map((s) => s.id));
const has = (f) => existsSync(new URL(f, root));
const photo = (ph, who) => { if (!has(`photos/${ph}.jpg`)) bad.push(`${who}：缺 photos/${ph}.jpg`); if (!PHOTOS[ph]) bad.push(`${who}：photos.js 里没有 ${ph}`); };

for (const s of SYMBOLS) { if (!has(`sprites/${s.id}.webp`)) bad.push(`元素 ${s.id}：缺 sprites/${s.id}.webp`); if (s.ph) photo(s.ph, `元素 ${s.id}`); }
for (const t of [...ITEMS, ...FUSE, ...LENSES]) photo(t.ph, `技法或镜头 ${t.id}`);
for (const f of FUSE) for (const k of f.from) if (!ITEM[k]) bad.push(`合成 ${f.id}：没有技法 ${k}`);
for (const s of SEASONS) {
  for (const k of s.mode.starter) if (!ids.has(k)) bad.push(`赛季 ${s.id} 开局：没有元素 ${k}`);
  for (const [name, ph] of s.mode.stops) photo(ph, `赛季 ${s.id} ${name}`);
  for (const r of s.road) if (r.kind === 'sym') for (const k of r.v) if (!ids.has(k)) bad.push(`赛季 ${s.id} 奖励：没有元素 ${k}`);
}
console.log(bad.length ? bad.join('\n') : `没问题：${SYMBOLS.length} 个元素（含噪点）、${ITEMS.length} 条技法、${FUSE.length} 条合成、${LENSES.length} 支镜头、${SEASONS.length} 个赛季`);
process.exit(bad.length ? 1 : 0);
