// node tools/sim.js [rand|fast|good] [局数] [模式 road|daily|s1] [ISO 档] [1=看元素表现]
import * as E from '../js/engine.js'; import { SYM, ITEM } from '../js/data.js';
const [, , arg = 'good', nr = 60, mode = 'road', iso = 0, more] = process.argv, runs = +nr;
const grow = { cliff: 6, planetree: 2, sheep: 3, pot: 1.5, woodferry: 1.5, baretree: 3, crow: 2 };
const logs = [], pickN = {}, winN = {}; let win = 0, chains = [], tops = [];
function bot(S) {
  const K = arg === 'fast' ? 12 : 40; let mark = 0;
  while (true) {
    if (S.phase === 'shoot') { const o = E.shoot(S); chains.push([S.leg, o.chain, o.x]); }
    else if (S.phase === 'pay') { (logs[S.leg] = logs[S.leg] || []).push(S.total - mark); mark = S.total; E.pay(S); }
    else if (S.phase === 'pick') {
      if (arg === 'rand') { E.pick(S, S.offer[(Math.random() * S.offer.length) | 0]); continue; }
      const base = S.deck.length < 15 ? -1 : E.estimate(S, S.deck, S.items, S.lens, K), left = Math.max(0, 1 - S.leg / 12); let b = null, bv = base;
      for (const id of S.offer) { const v = E.estimate(S, [...S.deck, { u: -1, id }], S.items, S.lens, K) * (1 + (grow[id] || 0) * left * 0.02); if (v > bv) { bv = v; b = id; } } E.pick(S, b);
      if (S.cut > 0 && S.deck.length > 17 && arg === 'good') { const ids = [...new Set(S.deck.map((s) => s.id))].filter((i) => SYM[i].r <= 1); let w = null, wv = E.estimate(S, S.deck, S.items, S.lens, K) * 1.03; for (const id of ids) { const k = S.deck.findIndex((s) => s.id === id), v = E.estimate(S, S.deck.filter((_, j) => j !== k), S.items, S.lens, K >> 1); if (v > wv) { wv = v; w = S.deck[k].u; } } if (w) E.cut(S, w); }
    } else if (S.phase === 'item' || S.phase === 'lens') {
      const L = S.phase === 'lens', take = (id) => (L ? E.takeLens(S, id) : E.takeItem(S, id)); if (arg === 'rand') { take(S.offer[0]); continue; }
      let b = S.offer[0], bv = -1; for (const id of S.offer) { const h = !L && E.fuseHint(S, id), it = L ? S.items : [...S.items, id]; if (h && h.ready) { const f = Object.values(ITEM).find((x) => x.name === h.name); it.push(f.id); } const v = E.estimate(S, S.deck, it, L ? [...S.lens, id] : S.lens, K) * (id === 'film' ? 1.13 : id === 'map' ? 1.15 : 1) * (['palette', 'tripod', 'glass'].includes(id) ? 1.05 : 1); if (v > bv) { bv = v; b = id; } } take(b);
    } else return S;
  }
}
const died = {}; for (let r = 0; r < runs; r++) { const S = E.newRun({ mode, iso: +iso, seed: (r * 7919 + 13) | 0, day: `2027-0${1 + (r % 9)}-${10 + (r % 18)}` }); bot(S); const w = S.phase === 'won'; if (w) win++; else died[S.leg + 1] = (died[S.leg + 1] || 0) + 1; tops.push(S.best); [...new Set([...S.deck.map((s) => s.id), ...S.items, ...S.lens])].forEach((id) => { pickN[id] = (pickN[id] || 0) + 1; if (w) winN[id] = (winN[id] || 0) + 1; }); }
const q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[(a.length * p) | 0]; }, R = E.routeOf({ mode });
console.log(arg, mode, 'iso', iso, 'win', Math.round(100 * win / runs) + '%', 'died', JSON.stringify(died), 'best shot', q(tops, .1), q(tops, .5), q(tops, .9), q(tops, .99));
console.log(logs.map((a, i) => `${i + 1}:${R[i].rent}|${q(a, .1)}/${q(a, .5)}/${q(a, .9)}(${a.length})`).join('  '));
console.log('chain', R.map((_, l) => { const a = chains.filter((c) => c[0] === l).map((c) => c[1]); return a.length ? `${q(a, .5)}/${q(a, .9)}` : ''; }).join(' '));
if (more) console.log(Object.entries(pickN).filter((x) => x[1] >= runs / 14).map(([k, n]) => [(SYM[k] || ITEM[k]).name, Math.round(100 * (winN[k] || 0) / n), n]).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(' | '));
