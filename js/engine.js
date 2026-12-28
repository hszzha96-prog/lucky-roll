// 一卷好运 · 规则。纯数据，不碰界面，node 里可以直接跑模拟（tools/sim.js）。
import { SYMBOLS, SYM, ITEMS, ITEM, FUSE, LENSES, STOPS, ISO, STARTER, CHAIN, CAP, DAILY_STOPS, TWISTS } from './data.js';
import { SEASON, stopsOf } from './seasons.js';
export const N = 20;

const NB = Array.from({ length: N }, (_, i) => { const c = i % 5, r = (i / 5) | 0, o = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && c + x >= 0 && c + x < 5 && r + y >= 0 && r + y < 4) o.push((r + y) * 5 + c + x); return o; });
const WARM = ['灯', '食', '暖'];

export function rng(S) { S.seed = (S.seed + 0x6d2b79f5) | 0; let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) | 0; };
// 每日一卷：同一步永远是同一个结果，跟之前怎么选无关
const step = (S, k) => { if (S.base != null) S.seed = hash(`${S.base}/${k}`); };

// —— 开一局 ——
// o: { mode: 'road' | 'daily' | 赛季号, iso, seed, day, extra: 已解锁进主线的赛季元素, perk }
export function newRun(o = {}) {
  const mode = o.mode || 'road', iso = mode === 'road' ? o.iso || 0 : 0;
  const S = { v: 2, mode, seed: o.seed ?? (Math.random() * 2 ** 31) | 0, iso, uid: 1, silver: 0, leg: 0, shot: 0, ci: 0, light: 0, hold: 0, deck: [], items: [], lens: [], cut: 1, redo: 1, wait: 1, gone: 0, phase: 'shoot', todo: [], offer: null, board: Array(N).fill(null), best: 0, bestBoard: null, bestChain: 0, total: 0, shotsTaken: 0, offers: 0, seen: {}, extra: o.extra || [] };
  let start = STARTER;
  if (mode === 'daily') { const D = dailyOf(o.day); S.day = o.day; S.base = 'd' + o.day; S.twist = D.twist.id; start = D.deck; S.lens.push(...D.lens); D.items.forEach((k) => learn(S, k)); S.cut += D.twist.cut || 0; }
  else if (SEASON[mode]) start = SEASON[mode].mode.starter;
  S.light = cycle(S)[0]; start.forEach((id) => give(S, id));
  if (o.perk) { S.cut += o.perk.cut || 0; S.redo += o.perk.redo || 0; }
  for (let k = 0; k <= iso; k++) for (let j = 0; j < (ISO[k].grain || 0); j++) give(S, 'grain');
  S.shots = shotsFor(S);
  return S;
}
export function dailyOf(day) {
  const R = { seed: hash('一卷好运' + day) }, any = (a) => a[(rng(R) * a.length) | 0];
  const twist = any(TWISTS), hero = any(SYMBOLS.filter((s) => (s.r === 1 || s.r === 2) && !s.hidden && !s.s && s.id !== 'cliff'));
  const fit = LENSES.filter((l) => l.t.some((t) => hero.tags.includes(t))), l1 = fit.length ? any(fit) : any(LENSES), lens = [l1.id];
  if (twist.lens) lens.push(any(LENSES.filter((l) => l !== l1)).id);
  const tags = l1.t.length ? l1.t : hero.tags, kin = SYMBOLS.filter((s) => s.r >= 0 && s.r < 2 && !s.hidden && !s.s && s.id !== hero.id && s.tags.some((t) => tags.includes(t)));
  const deck = [hero.id, hero.id]; while (deck.length < 7) deck.push(any(kin).id); deck.push(any(SYMBOLS.filter((s) => s.r === 0 && !s.s)).id);
  const items = twist.fuse ? any(FUSE).from.slice() : [];
  return { day, twist, hero, lens, deck, items };
}
export const twistOf = (S) => (S.twist && TWISTS.find((t) => t.id === S.twist)) || {};
export function give(S, id) { const s = { u: S.uid++, id }; S.deck.push(s); S.seen[id] = 1; return s; }

// —— 路线 ——
export const routeOf = (S) => (S.mode === 'daily' ? DAILY_STOPS.map((k, i) => (i ? STOPS[k] : { ...STOPS[k], rent: 180 })) : SEASON[S.mode] ? stopsOf(SEASON[S.mode]) : STOPS);
export const lastLeg = (S) => routeOf(S).length;
const lensLegs = (S) => (S.mode === 'daily' ? [3] : SEASON[S.mode] ? SEASON[S.mode].mode.lensAt : [3, 6, 9]);
const isoSum = (S, k) => ISO.slice(0, S.iso + 1).some((x) => x[k]);
export const stopOf = (S) => { const R = routeOf(S), z = R[R.length - 1]; return R[S.leg] || { name: '还在路上', date: '', ph: R[S.leg % R.length].ph, rent: Math.round(z.rent * 1.8 ** (S.leg - R.length + 1)), shots: 10 }; };
export function rentOf(S) { let r = stopOf(S).rent; for (let k = 0; k <= S.iso; k++) r *= ISO[k].rent || 1; r *= twistOf(S).rent || 1; mods(S).forEach((t) => { r *= t.rent || 1; }); return Math.round(r); }
export const mods = (S) => [...S.items, ...S.lens].map((k) => ITEM[k]);
export const has = (S, k) => mods(S).reduce((a, t) => a + (t[k] || 0), 0);
const shotsFor = (S) => stopOf(S).shots + has(S, 'shots') + (twistOf(S).shots || 0);
export const chainStep = (S) => Math.min(CHAIN, twistOf(S).step || CHAIN, ...mods(S).map((t) => t.step || CHAIN));

// —— 光线 ——
const cycle = (S) => twistOf(S).cyc || (SEASON[S.mode] ? SEASON[S.mode].mode.cyc : [0, 1, 2, 3, 4]);
function stepLight(S) { if (S.light === 4 && has(S, 'longNight') && !S.hold) { S.hold = 1; return; } const C = cycle(S); S.hold = 0; S.ci = (S.ci + 1) % C.length; S.light = C[S.ci]; }
export function forecast(S, n = 6) { const T = { light: S.light, ci: S.ci, hold: S.hold, items: S.items, lens: S.lens, twist: S.twist, mode: S.mode }, o = []; for (let k = 0; k < n; k++) { o.push(T.light); stepLight(T); } return o; }
export function waitLight(S) { if (S.wait < 1 || S.phase !== 'shoot') return false; S.wait--; stepLight(S); return true; }

// —— 一张照片的结算上下文 ——
class Shot {
  constructor(S, B, opt = {}) {
    this.S = S; this.B = B; this.D = SYM; this.deck = S.deck; this.light = S.light; this.last = S.shot === S.shots - 1; this.first = S.shot === 0;
    this.A = Array(N).fill(0); this.M = Array(N).fill(1); this.C = Array(N).fill(0); this.K = Array(N).fill(0); this.Q = []; this.dead = new Set(); this.ice = new Set(); this.log = []; this.spawned = []; this.turned = []; this.dry = opt.dry; this.chain = 0; this.ran = 0;
    this.safeTag = mods(S).map((t) => t.safe).filter(Boolean);
  }
  rnd() { return this.dry ? Math.random() : rng(this.S); }
  at(i) { return this.B[i]; } id(i) { return this.B[i].id; } def(i) { return SYM[this.B[i].id]; } r(i) { return (i / 5) | 0; }
  _f(a, t) { return a.filter((j) => this.B[j] && !this.ice.has(j) && (!t.length || t.some((x) => this.def(j).tags.includes(x)))); }
  adj(i, ...t) { return this._f(NB[i], t); }
  cross(i) { return this._f([i - 5, i + 5, i % 5 ? i - 1 : -1, i % 5 < 4 ? i + 1 : -1].filter((j) => j >= 0 && j < N), []); }
  empt(i) { return NB[i].filter((j) => !this.B[j]).length; }
  row(i, ...t) { const r = this.r(i) * 5; return this._f([0, 1, 2, 3, 4].map((c) => r + c).filter((j) => j !== i), t); }
  col(i, ...t) { const c = i % 5; return this._f([0, 1, 2, 3].map((r) => r * 5 + c).filter((j) => j !== i), t); }
  side(i) { const c = i % 5, o = []; if (c > 0) o.push(i - 1); if (c < 4) o.push(i + 1); return this._f(o, []); }
  above(i) { return this._f([i - 5].filter((j) => j >= 0), [])[0] ?? null; } below(i) { return this._f([i + 5].filter((j) => j < N), [])[0] ?? null; }
  all(...t) { return this._f([...Array(N).keys()], t); }
  where(f) { return this._f([...Array(N).keys()], []).filter(f); }
  gone() { return this.S.gone; }
  safe(i) { return this.safeTag.some((t) => this.def(i).tags.includes(t)); }
  hit(x) { if ((x.from != null && x.from !== x.i) || x.t === 'spawn' || x.t === 'grow' || x.t === 'turn') { this.chain++; x.c = this.chain; } this.log.push(x); }
  add(i, n, from = null) { this.A[i] += n; this.hit({ t: 'add', i, n, from }); }
  mul(i, m, from = null) { this.M[i] *= m; this.hit({ t: 'mul', i, n: m, from }); }
  cash(i, n, from = null) { this.C[i] += n; this.hit({ t: 'cash', i, n, from }); }
  grow(i, n) { this.B[i].p = (this.B[i].p || 0) + n; this.hit({ t: 'grow', i, n }); }
  kill(i, from) { if (this.dead.has(i)) return; this.dead.add(i); this.hit({ t: 'kill', i, from }); }
  spawn(id, from) { if (this.spawned.length > 5) return; this.spawned.push(id); this.hit({ t: 'spawn', i: from, id }); }
  turn(i, id) { if (this.turned.some((x) => x[0] === i)) return; this.turned.push([i, id]); this.hit({ t: 'turn', i, id }); }
  again(i, from = null) { if (this.K[i] >= 2 || !this.def(i).fx) return; this.K[i]++; this.Q.push([i, from]); }
  run() { while (this.Q.length && this.ran < 60) { const [i, from] = this.Q.shift(); this.ran++; this.hit({ t: 'again', i, from }); this.def(i).fx(this, i); } }
}

// 这一板哪些格结霜（赛季玩法）
export const frostOf = (S, B, r) => { if (!SEASON[S.mode]) return []; const a = shuffle([...Array(N).keys()].filter((i) => B[i]), r); return a.slice(0, Math.min(a.length >> 1, 3 + ((S.leg / 2) | 0))); };

// 算出这一板值多少。会改动传进来的元素计数，所以预估时传副本。
export function score(S, B, opt = {}) {
  const g = new Shot(S, B, opt), its = mods(S), thaw = [];
  (opt.frost || []).forEach((i) => { const w = NB[i].find((j) => B[j] && g.def(j).tags.some((t) => WARM.includes(t))); if (w == null) g.ice.add(i); else thaw.push([i, w]); });
  thaw.forEach(([i, w]) => { g.M[i] *= 2; g.hit({ t: 'thaw', i, from: w }); });
  const live = (i) => B[i] && !g.ice.has(i);
  for (let i = 0; i < N; i++) if (live(i)) { const d = g.def(i); its.forEach((t) => { if (t.tag) { let n = 0; d.tags.forEach((x) => { n = Math.max(n, t.tag[x] || 0); }); if (n) g.A[i] += n; } }); }
  for (let i = 0; i < N; i++) if (live(i) && g.def(i).fx) g.def(i).fx(g, i);
  its.forEach((t) => { if (t.again) g.all(...t.again).forEach((i) => g.again(i)); if (t.re) t.re(g).forEach((i) => g.again(i)); });
  g.run();
  its.forEach((t) => t.board && t.board(g));
  const lp = has(S, 'lightPlus'), fx = has(S, 'first');
  const lit = [], T = Array(N).fill(0);
  for (let i = 0; i < N; i++) if (live(i)) {
    const d = g.def(i), v = d.v + (B[i].p || 0) + g.A[i];
    if (d.light === S.light) { g.M[i] *= (d.lm || 2) + lp; lit.push(i); }
    if (g.first && fx) g.M[i] *= fx;
    g.M[i] = Math.min(CAP, g.M[i]); T[i] = Math.round(v > 0 ? v * g.M[i] : v) + g.C[i];
  }
  const c0 = g.C.slice();
  for (let i = 0; i < N; i++) if (live(i) && g.def(i).post) g.def(i).post(g, i, T);
  its.forEach((t) => { if (t.macro) { const b = T.indexOf(Math.max(...T)); if (T[b] > 0) g.adj(b).forEach((j) => g.cash(j, Math.round(T[b] * t.macro), b)); } });
  for (let i = 0; i < N; i++) T[i] += g.C[i] - c0[i];
  let flat = 0, whole = 0, extra = 0; const notes = [];
  its.forEach((t) => {
    let n = 0; if (t.flat) n = t.flat(g); if (t.top) n = Math.round(Math.max(0, ...T) * t.top); if (t.tops) n = T.slice().sort((a, b) => b - a).slice(0, t.tops).reduce((a, b) => a + Math.max(0, b), 0);
    if (n) { flat += n; notes.push([t.id, n]); } if (t.whole) whole += t.whole(g); if (t.chain) extra += t.chain(g);
  });
  const chain = g.chain + extra, x = 1 + Math.floor(chain / chainStep(S)) * 0.5 + whole, raw = Math.max(0, T.reduce((a, b) => a + b, 0) + flat);
  let sum = Math.round(raw * x); const fl = has(S, 'floor');
  if (fl && sum < fl) { notes.push(['matte', fl - sum]); sum = fl; }
  return { g, T, sum, raw, x, chain, lit, notes, ice: [...g.ice], thaw: thaw.map((t) => t[0]) };
}

function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function deal(deck, r) { const B = Array(N).fill(null), cells = shuffle([...Array(N).keys()], r), d = shuffle(deck.slice(), r); for (let k = 0; k < Math.min(N, d.length); k++) B[cells[k]] = d[k]; return B; }

// —— 按下快门 ——
export function shoot(S) {
  if (S.phase !== 'shoot') return null;
  step(S, 'shot' + S.shotsTaken); const r = () => rng(S), B = deal(S.deck, r), before = B.map((s) => s && { ...s }), frost = frostOf(S, B, r);
  const R = score(S, B, { frost }), { g } = R;
  S.silver += R.sum; S.total += R.sum; S.shotsTaken++; S.bestChain = Math.max(S.bestChain, R.chain);
  if (R.sum > S.best) { S.best = R.sum; S.bestBoard = before.map((s) => (s ? s.id : '')).join(','); S.bestAt = { leg: S.leg, light: S.light, chain: R.chain, x: R.x }; }
  g.dead.forEach((i) => { S.deck = S.deck.filter((s) => s !== B[i]); S.gone++; });
  g.turned.forEach(([i, id]) => { B[i].id = id; B[i].n = 0; S.seen[id] = 1; });
  g.spawned.forEach((id) => { if (S.deck.length < 60) give(S, id); });
  const out = { board: before, T: R.T, sum: R.sum, raw: R.raw, x: R.x, chain: R.chain, lit: R.lit, notes: R.notes, ice: R.ice, thaw: R.thaw, log: g.log, light: S.light, last: g.last };
  S.board = B.map((s, i) => (s && !g.dead.has(i) ? { id: s.id, u: s.u } : null));
  S.shot++; stepLight(S);
  if (S.shot >= S.shots) S.phase = S.silver >= rentOf(S) ? 'pay' : 'over';
  else { S.phase = 'pick'; S.offer = makeOffer(S); }
  return out;
}

// —— 选新元素 ——
export function odds(leg) { const k = Math.min(leg, 11); return [Math.max(0.36, 0.84 - k * 0.055), Math.min(0.38, 0.16 + k * 0.026), Math.min(0.2, k * 0.024), Math.min(0.06, Math.max(0, k - 1) * 0.0066)]; }
const legPower = (S) => (S.mode === 'road' ? S.leg : S.leg * 1.5 + (S.mode === 'daily' ? 2 : 1));
function rollR(S, min = 0) { const o = odds(legPower(S)); for (let t = 0; t < 40; t++) { let x = rng(S) * o.reduce((a, b) => a + b), r = 0; for (; r < 3; r++) { if (x < o[r]) break; x -= o[r]; } if (r >= min) return r; } return min; }
export const inPool = (S, s) => !s.hidden && (!s.s || s.s === S.mode || S.extra.includes(s.id));
export function makeOffer(S, min = 0) {
  step(S, 'offer' + S.offers++); min = Math.max(min, twistOf(S).min || 0);
  const n = 3 + has(S, 'offer') + (twistOf(S).offer || 0), out = [], love = S.lens.flatMap((k) => ITEM[k].t);
  for (let t = 0; out.length < n && t < 300; t++) {
    const r = rollR(S, min); let p = SYMBOLS.filter((s) => s.r === r && inPool(S, s) && !out.includes(s.id));
    if (SEASON[S.mode] && rng(S) < 0.3) { const q = p.filter((s) => s.s === S.mode); if (q.length) p = q; } else if (love.length && rng(S) < 0.4) { const q = p.filter((s) => s.tags.some((x) => love.includes(x))); if (q.length) p = q; }
    if (p.length) out.push(p[(rng(S) * p.length) | 0].id);
  }
  out.forEach((id) => { S.seen[id] = S.seen[id] || 2; }); return out;
}
export function pick(S, id) { if (S.phase !== 'pick') return; if (id) give(S, id); else { S.silver += has(S, 'skip'); S.redo += has(S, 'skipRedo'); } next(S); }
export function cut(S, u) { const k = S.deck.findIndex((s) => s.u === u); if (S.cut < 1 || k < 0) return false; S.cut--; S.deck.splice(k, 1); S.gone++; return true; }
export function reroll(S) {
  if (S.redo < 1 || !['pick', 'item', 'lens'].includes(S.phase)) return false; S.redo--;
  S.offer = S.phase === 'pick' ? makeOffer(S, S.bonus ? 1 : 0) : S.phase === 'item' ? itemOffer(S) : lensOffer(S); return true;
}

// —— 到站：车票 → 元素 → （大站）镜头 → 技法 ——
function next(S) { S.offer = null; S.bonus = 0; const p = S.todo.shift(); S.phase = p || 'shoot'; if (p === 'pick') { S.bonus = 1; S.offer = makeOffer(S, S.leg > 1 ? 1 : 0); } else if (p === 'lens') S.offer = lensOffer(S); else if (p === 'item') S.offer = itemOffer(S); if (p && !S.offer.length) next(S); }
export function pay(S) {
  if (S.phase !== 'pay') return false;
  S.silver -= rentOf(S); S.leg++; S.shot = 0;
  S.cut++; if (!isoSum(S, 'noRedo')) S.redo++;
  S.wait = 1 + has(S, 'wait'); S.shots = shotsFor(S);
  if (isoSum(S, 'grainEvery') && S.leg % 3 === 0) give(S, 'grain');
  if (S.leg === lastLeg(S) && !S.won) { S.won = 1; S.phase = 'won'; return true; }
  arrive(S); return true;
}
function arrive(S) { S.todo = ['pick', ...(lensLegs(S).includes(S.leg) ? ['lens'] : []), 'item']; next(S); }
export function goOn(S) { if (S.phase === 'won') arrive(S); }
export function lensOffer(S) { step(S, 'lens' + S.offers++); const have = {}; S.deck.forEach((s) => SYM[s.id].tags.forEach((t) => { have[t] = (have[t] || 0) + 1; })); const w = (l) => (l.t.length ? 1 + l.t.reduce((a, t) => a + (have[t] || 0), 0) : 4); const left = LENSES.filter((l) => !S.lens.includes(l.id)), out = []; while (out.length < 3 && left.length) { let x = rng(S) * left.reduce((a, l) => a + w(l), 0), k = 0; while (k < left.length - 1 && (x -= w(left[k])) > 0) k++; out.push(left.splice(k, 1)[0].id); } return out; }
export function takeLens(S, id) { if (S.phase !== 'lens') return; if (id) S.lens.push(id); next(S); }
export const fuseHint = (S, id) => { const f = FUSE.find((x) => x.from.includes(id) && !S.items.includes(x.id)); if (!f) return null; const o = f.from.find((k) => k !== id); return { name: f.name, desc: f.desc, other: ITEM[o].name, ready: S.items.includes(o) }; };
export function itemOffer(S) {
  step(S, 'item' + S.offers++); const w = [0.42, 0.38, 0.2], out = [], left = ITEMS.filter((t) => !S.items.includes(t.id));
  const want = FUSE.flatMap((f) => (f.from.some((k) => S.items.includes(k)) ? f.from.filter((k) => !S.items.includes(k)) : [])), love = S.lens.flatMap((k) => ITEM[k].t);
  const near = left.filter((t) => want.includes(t.id) || (t.again && t.again.some((x) => love.includes(x))) || (t.tag && Object.keys(t.tag).some((x) => love.includes(x))));
  if (near.length && rng(S) < 0.6) out.push(near[(rng(S) * near.length) | 0].id);
  for (let t = 0; out.length < 3 && out.length < left.length && t < 300; t++) { let x = rng(S), r = 0; for (; r < 2; r++) { if (x < w[r]) break; x -= w[r]; } const p = left.filter((s) => s.r === r && !out.includes(s.id)); if (p.length) out.push(p[(rng(S) * p.length) | 0].id); }
  return out;
}
function learn(S, id) { S.items.push(id); const t = ITEM[id]; if (t.now) { S.cut += t.now.cut || 0; S.redo += t.now.redo || 0; } if (t.shots) S.shots += t.shots; if (t.wait) S.wait += t.wait; const f = FUSE.find((x) => !S.items.includes(x.id) && x.from.every((k) => S.items.includes(k))); if (f) { S.items.push(f.id); return f.id; } return null; }
// 返回合成出来的技法（没有就是 null）
export function takeItem(S, id) { if (S.phase !== 'item') return null; const f = id ? learn(S, id) : null; next(S); return f; }

// 旧版（v0.1）没拍完的那卷：车票涨了，手里的银按同样比例换算，路过的大站补上镜头
export function upgrade(S, ratio) {
  if (!S || S.v === 2) return S; const o = S.leg; Object.assign(S, { v: 2, mode: 'road', ci: S.light, lens: [], todo: S.phase === 'pick' && S.bonus ? ['item'] : [], bestChain: 0, offers: 0, extra: [] });
  S.silver = Math.round(S.silver * ratio(o)); if (Array.isArray(S.bestBoard)) S.bestBoard = S.bestBoard.map((x) => x || '').join(',');
  S.items = S.items.filter((k) => ITEM[k]); for (let k = 3; k <= Math.min(9, o); k += 3) S.lens.push(lensOffer(S)[0]);
  if (S.phase === 'over') return null; return S;
}

// 预估：这卷胶卷平均一张值多少（电脑玩家用）
export function estimate(S, deck = S.deck, items = S.items, lens = S.lens, n = 24) {
  let sum = 0; const T = { ...S, items, lens, deck: null, shots: 7 }, C = cycle(S);
  for (let k = 0; k < n; k++) { T.light = C[k % C.length]; T.shot = k % 7; const d = deck.map((s) => ({ ...s })); T.deck = d; const B = deal(d, Math.random); sum += score(T, B, { dry: 1, frost: frostOf(T, B, Math.random) }).sum; }
  return sum / n;
}
