// 一卷好运 · 界面。规则在 engine.js，内容在 data.js 和 seasons.js，账号存档在 cloud.js。
import { LIGHTS, RARITY, SYMBOLS, SYM, ITEMS, ITEM, FUSE, LENSES, STOPS, ISO, CHEERS } from './data.js';
import * as G from './engine.js';
import { SEASONS, SEASON, FILMS, PENCILS, localDay, seasonNow, daysLeft } from './seasons.js';
import { PHOTOS } from './photos.js';
import { cloud, merge } from './cloud.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app'), layer = $('#layer');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TINT = { 水: '#cbe3ec', 船: '#c6dcea', 码头: '#cfe0d6', 车: '#f5dfb4', 花: '#f3d5d8', 树: '#dbe8c0', 动物: '#f4dcc4', 楼: '#e6dfea', 灯: '#f9eaa4', 人: '#f1cfc6', 座: '#ead9c4', 食: '#f3cdb2', 山: '#e4e2d3', 暖: '#f6d9c8' };
const tint = (id) => TINT[SYM[id].tags[0]] || '#d9d7d2';
const spr = (id) => `<img src="sprites/${id}.webp" alt="${SYM[id].name}" draggable="false">`;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const fmt = (n) => { const a = Math.abs(n); return a >= 1e8 ? (n / 1e8).toFixed(a >= 1e9 ? 1 : 2) + '亿' : a >= 1e5 ? (n / 1e4).toFixed(a >= 1e6 ? 0 : 1) + '万' : String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','); };
const xs = (x) => '×' + (Number.isInteger(x) ? x : x.toFixed(1));

// —— 存档：先写这台设备，再同步到账号 ——
const store = { get(k) { try { return JSON.parse(localStorage.getItem('yjhy.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('yjhy.' + k) : localStorage.setItem('yjhy.' + k, JSON.stringify(v)); } catch { /* 私密模式存不了，还有账号那份 */ } } };
const BLANK = { seen: {}, items: {}, iso: 0, top: 0, wins: 0, runs: 0, best: 0, bestChain: 0, far: 0, snd: 1, help: 0, daily: {}, seal: {}, film: 'black', pencil: 'red', t: 0 };
let meta = Object.assign({}, BLANK, store.get('meta')), runs = store.get('runs') || {}, slot = 'road', S = null, net = 'wait';
// v0.1 的那卷搬过来
{ const old = store.get('run'), OLD = [25, 70, 155, 280, 450, 690, 980, 1320, 1720, 2180, 2750, 3450]; if (old && old.v === 1) { try { const s = G.upgrade(old, (l) => (STOPS[Math.min(l, 11)].rent) / OLD[Math.min(l, 11)]); if (s && !runs.road) runs.road = { t: Date.now(), s }; } catch { /* 太旧就算了 */ } } store.set('run', null); }
const runOf = (k) => (runs[k] && runs[k].s && runs[k].s.v === 2 ? runs[k].s : null);
function save() {
  const now = Date.now();
  if (S) { Object.keys(S.seen).forEach((k) => { if (S.seen[k] === 1) meta.seen[k] = 1; }); [...S.items, ...S.lens].forEach((k) => { meta.items[k] = 1; }); runs[slot] = { t: now, s: S.phase === 'over' ? null : S }; }
  meta.t = now; store.set('meta', meta); store.set('runs', runs); acct.push();
}
const drop = () => { runs[slot] = { t: Date.now(), s: null }; S = null; save(); };
const acct = cloud({
  data: () => ({ meta, runs }),
  apply(remote) { const m = merge({ meta, runs }, remote); meta = Object.assign({}, BLANK, m.meta); const mine = $('.run') && runs[slot]; runs = m.runs; if (mine) runs[slot] = mine; store.set('meta', meta); store.set('runs', runs); dress(); if ($('.home') && !layer.children.length) home(); },
  status(k) { net = k; const e = $('#net'); if (e) e.textContent = netText(); },
});
const netText = () => ({ ok: '进度已存到你的账号', wait: '正在连接账号存档…', off: '暂时连不上账号，先存在这台设备', local: '进度存在这台设备' })[net];
const dress = () => { const r = document.documentElement.style, p = PENCILS[meta.pencil] || PENCILS.red; r.setProperty('--film', (FILMS[meta.film] || FILMS.black)[1]); r.setProperty('--mark', p[1]); r.setProperty('--halo', p[2]); };

// —— 赛季 ——
const sealOf = (s) => meta.seal[s.id] || 0;
const got = (s, kind) => s.road.filter((r) => r.kind === kind && r.at <= sealOf(s)).flatMap((r) => r.v);
const extraSyms = () => SEASONS.flatMap((s) => got(s, 'sym'));
const perks = () => { const s = seasonNow(), o = {}; if (s) got(s, 'perk').forEach((k) => { o[k] = (o[k] || 0) + 1; }); return o; };
const owned = (kind, base) => [base, ...SEASONS.flatMap((s) => got(s, kind))];
// 结算火漆：按这局新走过的站数发，返回 { n, tiers }
function seals() {
  const s = seasonNow(); if (!s || !S || S.practice) return null; const from = S.sealed || 0, legs = S.leg - from, rate = S.mode === s.id ? 12 : 8;
  let n = Math.max(0, legs) * rate; if (S.won && !S.wonSeal) { n += S.mode === 'daily' ? 20 : 30; S.wonSeal = 1; } S.sealed = S.leg; if (!n) return null;
  const a = sealOf(s), b = a + n; meta.seal[s.id] = b; return { s, n, tiers: s.road.filter((r) => r.at > a && r.at <= b) };
}
const sealLine = (r) => (r ? `<div class="sealrow"><i class="wax"></i><div><b>+${r.n} ${r.s.seal}</b><span>${r.tiers.length ? '解锁：' + r.tiers.map((t) => t.name).join('；') : `赛季之路 ${sealOf(r.s)}/1000`}</span></div></div>` : '');

// —— 声音：全部合成 ——
let ac = null;
const au = () => { if (!meta.snd) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch { return null; } };
function tone(f, t = 0.08, v = 0.12, type = 'triangle', at = 0, to = f) { const a = au(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), n = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); o.connect(g).connect(a.destination); o.start(n); o.stop(n + t); }
let nb = null;
function noise(t = 0.05, v = 0.2, f = 2500, at = 0) { const a = au(); if (!a) return; if (!nb) { nb = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), g = a.createGain(), b = a.createBiquadFilter(), n = a.currentTime + at; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); s.connect(b).connect(g).connect(a.destination); s.start(n, Math.random() * 0.3, t); }
const SND = {
  shutter() { noise(0.03, 0.5, 3200); noise(0.05, 0.4, 1400, 0.07); }, wind() { for (let i = 0; i < 14; i++) noise(0.018, 0.09, 1800 + i * 60, i * 0.055); },
  stop(i) { noise(0.04, 0.3, 700 + i * 90); tone(140 + i * 14, 0.06, 0.1, 'square'); }, mark(i) { tone(420 * 2 ** ((i % 15) / 12), 0.07, 0.07); },
  sum(n) { [0, 4, 7, 12].slice(0, n > 400 ? 4 : n > 50 ? 3 : 2).forEach((k, i) => tone(523 * 2 ** (k / 12), 0.22, 0.11, 'triangle', i * 0.07)); },
  level(l) { tone(330 * 2 ** (Math.min(l, 16) / 12), 0.16, 0.13, 'square'); tone(495 * 2 ** (Math.min(l, 16) / 12), 0.2, 0.09, 'triangle', 0.03); }, boom(c) { tone(110, 0.5, Math.min(0.4, 0.15 + c / 400), 'sine', 0, 38); noise(0.35, Math.min(0.35, 0.1 + c / 500), 500); },
  tap() { noise(0.02, 0.18, 2600); }, cut() { noise(0.05, 0.3, 5200); noise(0.05, 0.3, 4200, 0.09); }, punch() { noise(0.05, 0.6, 900); tone(90, 0.1, 0.25, 'sine'); }, lose() { [0, -3, -7].forEach((k, i) => tone(330 * 2 ** (k / 12), 0.35, 0.11, 'triangle', i * 0.2)); },
};

const lo = (l) => (l == null ? '' : `<span class="lo" style="--c:${LIGHTS[l].c}"><i></i>拿手${LIGHTS[l].full}</span>`);
const setLight = (l) => { document.body.dataset.light = l; };
const toast = (t) => { document.querySelectorAll('.toast').forEach((e) => e.remove()); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2200); };

// 弹层：open(html, {mid, wide, lock}) 返回根元素，点空白处关闭
function open(html, o = {}) { const e = document.createElement('div'); e.className = 'sheet' + (o.mid ? ' mid2' : ''); e.innerHTML = `<div class="pan ${o.wide ? 'w' : ''} ${o.cls || ''}" role="dialog" aria-modal="true">${html}</div>`; e.close = () => { e.remove(); o.after && o.after(); }; e.addEventListener('click', (v) => { if ((v.target === e && !o.lock) || v.target.closest('[data-x]')) e.close(); }); layer.append(e); return e; }
const shut = () => { layer.innerHTML = ''; };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { const t = layer.lastElementChild; if (t && t.querySelector('[data-x]')) t.close(); } if (e.key === ' ' && !layer.children.length && $('.shut')) { e.preventDefault(); if (!e.repeat) $('.shut').click(); } });

// —— 元素、技法、镜头的详情 ——
const printOf = (ph) => { const p = PHOTOS[ph] || ['', '']; return ph ? `<div class="print"><img src="photos/${ph}.jpg" alt="原照片${p[0] ? '：' + p[0] : ''}"><p><span>${p[0] ? '《' + p[0] + '》' : '原照片'}</span><span>${p[1]}</span></p></div>` : ''; };
const closeRow = '<div class="two"><button class="btn gh" data-x>收起</button></div>';
function showSym(id, inst) {
  const d = SYM[id], R = RARITY[d.r]; SND.tap();
  open(`<div class="big"><div class="pic" style="--t:${tint(id)}">${spr(id)}</div><div><h2>${d.name}</h2><div class="tagr" style="--rc:${R ? R.c : '#555'}"><em>${R ? R.name : '杂质'}</em>${d.tags.map((t) => `<span>${t}</span>`).join('')}${lo(d.light)}</div><p>每次 ${d.v} 银${inst && inst.p ? `，已经永久 +${inst.p}` : ''}。${d.desc}</p>${inst && inst.st ? `<p>桶里存了 ${inst.st} 银。</p>` : ''}</div></div>${printOf(d.ph)}${closeRow}`, { mid: 1 });
}
const kindOf = (t) => (t.r === 4 ? ['镜头', '#1b1712'] : t.r === 3 ? ['合成技法', RARITY[3].c] : [RARITY[t.r].name + '技法', RARITY[t.r].c]);
function showItem(id) { const t = ITEM[id], k = kindOf(t), f = t.r < 3 && FUSE.find((x) => x.from.includes(id)); SND.tap(); open(`<h2>${t.name}</h2><div class="tagr" style="--rc:${k[1]}"><em>${k[0]}</em>${(t.t || []).map((x) => `<span>${x}</span>`).join('')}</div><p style="margin-bottom:14px">${t.desc}${t.from ? `由「${t.from.map((x) => ITEM[x].name).join('」和「')}」合成。` : ''}${f ? `<br>和「${ITEM[f.from.find((x) => x !== id)].name}」能合成「${f.name}」：${f.desc}` : ''}</p>${printOf(t.ph)}${closeRow}`, { mid: 1 }); }

// 新元素和胶卷里的谁会起反应：真的摆在一起算一次
function synergy(id) {
  const out = [[], []]; const T = { ...S, shots: 7, shot: 1, deck: [], items: [], lens: [] };
  for (const o of new Set(S.deck.map((s) => s.id))) {
    if (o === 'grain') continue; let hit = 0;
    for (const [a, b] of [[7, 8], [8, 7], [7, 12], [12, 7]]) { const B = Array(20).fill(null); B[a] = { id }; B[b] = { id: o }; T.deck = [B[a], B[b]]; const L = G.score(T, B, { dry: 1 }).g.log; if (L.some((x) => x.from != null && x.i !== x.from)) { hit = L.some((x) => x.t === 'kill') ? 2 : 1; break; } }
    if (hit) out[hit - 1].push(SYM[o].name);
  }
  return out;
}
const few = (a) => a.slice(0, 3).join('、') + (a.length > 3 ? `等 ${a.length} 种` : '');
const lensFit = (d) => S.lens.map((k) => ITEM[k]).filter((l) => l.t.some((t) => d.tags.includes(t)));
const optSym = (id) => { const d = SYM[id], R = RARITY[d.r], sy = synergy(id), have = S.deck.filter((s) => s.id === id).length, fit = lensFit(d); return `<button class="opt" data-id="${id}" style="--t:${tint(id)};--rc:${R.c}"><span class="pic">${spr(id)}</span><span><h3>${d.name}<em>${R.name}${d.s ? ' · ' + SEASON[d.s].name : ''}</em></h3><p>${d.desc}</p>${fit.length ? `<p class="fit">吃得到「${fit.map((l) => l.name).join('」「')}」</p>` : ''}${sy[0].length ? `<p class="syn">和你的${few(sy[0])}搭</p>` : ''}${sy[1].length ? `<p class="syn">会带走你的${few(sy[1])}</p>` : ''}</span><span class="v">${d.v}<small>银</small>${d.light == null ? '' : `<span class="lo" style="--c:${LIGHTS[d.light].c}"><i></i>${LIGHTS[d.light].name}</span>`}${have ? `<small>已有 ${have}</small>` : ''}</span></button>`; };

// —— 首页 ——
const mapBtn = (id, img, h, p, r) => `<button class="mode" id="${id}">${img}<span><b>${h}</b><span>${p}</span></span><em>${r}</em></button>`;
const dayNo = (d) => d.slice(5).split('-').map(Number).join('.');
function streak() { let n = 0; const d = new Date(); if (!meta.daily[localDay(d)]) d.setDate(d.getDate() - 1); while (meta.daily[localDay(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function home() {
  shut(); S = null; document.querySelectorAll('.toast').forEach((e) => e.remove()); setLight(2); dress();
  const ids = SYMBOLS.filter((s) => s.r >= 0), strip = (a, c) => `<div class="roll ${c}">${[...a, ...a].map((id) => `<div class="fr"><i style="background:${tint(id)}">${spr(id)}</i></div>`).join('')}</div>`;
  const r1 = ['lighthouse', 'dog', 'phone', 'loco', 'hotpot', 'blossom', 'bus', 'pagoda', 'gull', 'carousel', 'tent', 'sunflower'], r2 = ['lantern', 'sailboat', 'collie', 'mill', 'taxi', 'buoy', 'cathedral', 'umbrella', 'catsign', 'greenlight', 'redcar', 'monorail'];
  const day = localDay(), D = G.dailyOf(day), dr = meta.daily[day], dRun = runOf('daily'), road = runOf('road'), se = seasonNow(), sRun = se && runOf(se.id), st = streak();
  const pic = (id) => `<i class="mp" style="background:${tint(id)}">${spr(id)}</i>`;
  app.innerHTML = `<section class="home"><header><h1>一卷好运</h1><p class="lead">按下快门，让照片里的东西自己碰出运气。</p></header>
  <div class="hero" aria-hidden="true">${strip(r1, '')}${strip(r2, 'b')}</div>
  <div class="modes">
  ${mapBtn('m1', pic('towerbridge'), '十二站', road ? `停在第 ${road.leg + 1} 站，手里 ${fmt(road.silver)} 银` : '从利物浦码头到圆楼山村', road ? '接着拍' : '出发')}
  ${mapBtn('m2', pic(D.hero.id), `每日一卷 ${dayNo(day)}`, dr ? `今天 ${fmt(dr.score)} 银${st > 1 ? `，连着 ${st} 天` : ''}` : `${D.twist.name}${st ? `，已连着 ${st} 天` : ''}`, dRun && dRun.day === day && !dRun.practice ? '接着拍' : dr ? '看看' : '今天的')}
  ${se ? mapBtn('m3', pic(SYMBOLS.find((x) => x.s === se.id && x.r === 3).id), `S${se.no} ${se.name}`, `${se.seal} ${sealOf(se)}/1000，还剩 ${daysLeft(se)} 天`, sRun ? '接着拍' : '赛季') : mapBtn('m3', pic('stall'), '赛季', '上一季收好了，下一季还在冲洗', '看看')}
  </div>
  <footer><button class="btn line" id="book">图鉴 ${ids.filter((s) => meta.seen[s.id]).length}/${ids.length}</button><button class="btn line" id="help">怎么玩</button><p id="net" role="status">${netText()}</p></footer></section>`;
  $('#m1').onclick = roadView; $('#m2').onclick = dailyView; $('#m3').onclick = () => seasonView(se || SEASONS[SEASONS.length - 1]); $('#book').onclick = () => book(); $('#help').onclick = () => help();
}
const go = (k) => { slot = k; S = runOf(k); SND.tap(); play(); };
function begin(k, o) { slot = k; S = G.newRun(k === 'daily' ? o : { extra: extraSyms(), perk: perks(), ...o }); if (o.practice) S.practice = 1; meta.runs++; save(); SND.punch(); play(); if (meta.help < 2) { meta.help = 2; save(); help(); } }
const isoRow = () => `<div><p style="font:400 20px var(--hd);margin-bottom:6px">感光度</p><div class="iso" role="group" aria-label="感光度">${ISO.map((x, i) => `<button data-i="${i}" class="${i === meta.iso ? 'on' : ''}" ${i > meta.top ? 'disabled' : ''} aria-pressed="${i === meta.iso}">${x.n}</button>`).join('')}</div><p class="isod">${isoText()}</p></div>`;
const isoText = () => ISO.slice(0, meta.iso + 1).filter((x, i) => i || !meta.iso).map((x) => x.desc).join('') + (meta.top < 5 ? ' 走完十二站，解锁更高一档。' : '');
function bindIso(r) { r.querySelectorAll('.iso button').forEach((b) => { b.onclick = () => { meta.iso = +b.dataset.i; SND.tap(); r.querySelectorAll('.iso button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); r.querySelector('.isod').textContent = isoText(); save(); }; }); }
function roadView() {
  SND.tap(); const r = runOf('road'), ph = r ? G.stopOf(r).ph : 'chimney';
  const e = open(`<img class="cover" src="photos/${ph}.jpg" alt=""><div class="in"><div><h2>十二站</h2><p>${r ? `停在${G.stopOf(r).name}，第 ${r.leg + 1} 站。` : '按你照片的拍摄顺序，一站一站买票往前走。'}</p></div>${r ? dots(r.leg) : ''}${r ? `<button class="btn red" id="go">接着拍</button>` : ''}${isoRow()}<div class="two"><button class="btn gh" data-x>回去</button><button class="btn ${r ? 'gh' : 'red'}" id="nw">${r ? '作废，换一卷新的' : '装上胶卷'}</button></div></div>`, { mid: 1, cls: 'go' });
  bindIso(e); if (r) $('#go', e).onclick = () => go('road'); $('#nw', e).onclick = () => begin('road', { iso: meta.iso });
}
const minis = (a) => `<div class="minis">${a.map((id) => `<button data-s="${id}" style="background:${tint(id)}" aria-label="${SYM[id].name}">${spr(id)}</button>`).join('')}</div>`;
const lineItem = (k) => `<button class="gi" data-k="${k}"><img src="photos/${ITEM[k].ph}.jpg" alt=""><span><b>${ITEM[k].name}</b>${ITEM[k].desc}</span></button>`;
const tapInfo = (e) => e.addEventListener('click', (v) => { const s = v.target.closest('[data-s]'), k = v.target.closest('[data-k]'); if (s) showSym(s.dataset.s); else if (k) showItem(k.dataset.k); });
function dailyView() {
  SND.tap(); const day = localDay(), D = G.dailyOf(day), dr = meta.daily[day], r = runOf('daily'), live = r && r.day === day, days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return localDay(d); });
  const e = open(`<img class="cover" src="photos/${D.hero.ph}.jpg" alt=""><div class="in"><div><h2>每日一卷 ${dayNo(day)}</h2><p>六站，同一天谁来拍都是同一卷。正式的只有一次，之后可以练手。</p></div>
  <div class="tw"><span>今天的条件</span><b>${D.twist.name}</b></div>${D.lens.map(lineItem).join('')}${D.items.map(lineItem).join('')}${minis(D.deck)}
  <div class="week">${days.map((d) => `<div class="${meta.daily[d] ? 'y' : ''}"><b>${meta.daily[d] ? fmt(meta.daily[d].score) : '–'}</b><span>${dayNo(d)}</span></div>`).join('')}</div>
  <div class="two"><button class="btn gh" data-x>回去</button><button class="btn red" id="go">${live ? (r.practice ? '接着练手' : '接着拍') : dr ? '练手一局' : '开拍'}</button></div></div>`, { mid: 1, cls: 'go' });
  tapInfo(e); $('#go', e).onclick = () => (live ? go('daily') : begin('daily', { mode: 'daily', day, practice: !!dr }));
}
function seasonView(s) {
  SND.tap(); const e = open('', { mid: 1, wide: 1, cls: 'go' }), p = $('.pan', e), live = seasonNow() === s;
  const draw = () => { const n = sealOf(s), r = runOf(s.id), syms = SYMBOLS.filter((x) => x.s === s.id), wear = (kind, all, base) => `<div class="wear">${owned(kind, base).map((k) => `<button data-${kind}="${k}" class="${meta[kind] === k ? 'on' : ''}"><i style="background:${all[k][1]}"></i>${all[k][0]}</button>`).join('')}</div>`;
    p.innerHTML = `<img class="cover" src="photos/${s.ph}.jpg" alt=""><div class="in"><div><h2>S${s.no} ${s.name}</h2><p>${s.blurb}${dayNo(s.start)} 到 ${dayNo(s.end)}${live ? `，还剩 ${daysLeft(s)} 天` : '，已经结束'}。</p></div>
    <div><h3>赛季玩法：${s.mode.name}</h3><ul>${s.mode.rules.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    ${live ? `<button class="btn red" id="go">${r ? `接着拍，第 ${r.leg + 1} 站` : '开一卷，走八个冬夜'}</button>${r ? '<button class="btn gh" id="nw">作废，换一卷新的</button>' : ''}` : ''}
    <div><h3>赛季之路</h3><p>走站点得${s.seal}，赛季玩法给得更多，每日一卷也算。现在 ${n} 枚${n >= 1000 ? `，你是「${s.title}」` : ''}。</p><ol class="road">${s.road.map((t) => `<li class="${t.at <= n ? 'y' : ''}"><i class="wax"></i><b>${t.at}</b><span>${t.name}</span></li>`).join('')}</ol></div>
    <div><h3>冬夜元素 ${syms.filter((x) => meta.seen[x.id]).length}/${syms.length}</h3><p>赛季玩法里全程可用；在赛季之路上解锁后，也会出现在十二站里。</p>${minis(syms.map((x) => x.id))}</div>
    <div><h3>胶片和铅笔</h3>${wear('film', FILMS, 'black')}${wear('pencil', PENCILS, 'red')}</div><div class="two"><button class="btn gh" data-x>回去</button></div></div>`;
    const g = $('#go', p), nw = $('#nw', p), fresh = () => begin(s.id, { mode: s.id }); if (g) g.onclick = () => (r ? go(s.id) : fresh()); if (nw) nw.onclick = fresh; };
  draw(); tapInfo(p); p.addEventListener('click', (v) => { const b = v.target.closest('[data-film],[data-pencil]'); if (!b) return; if (b.dataset.film) meta.film = b.dataset.film; else meta.pencil = b.dataset.pencil; SND.tap(); dress(); save(); const y = p.scrollTop; draw(); p.scrollTop = y; });
}

function help() {
  open(`<div class="hd2"><h2>怎么玩</h2></div><div class="txt"><p>按快门，胶卷里的元素随机落进 20 个格子，每格给你银。拍完三选一，往胶卷里加一个新的。每一站拍够张数，要付得起车票。</p><h3>连锁</h3><p>元素之间每起一次反应，连锁 +1。每 8 次，整张照片多 0.5 倍。「再触发」会让元素把自己的效果重做一遍，连锁也跟着涨。</p><h3>镜头和合成</h3><p>大站送一支镜头，它决定你往哪一类元素上堆。两条合适的技法凑齐，会自动合成更强的一条，选的时候有提示。</p><h3>光线</h3><p>底色就是此刻的光线。元素右上角的圆点是它拿手的光线，对上了 ×2。「等光」能跳过一格，不费胶卷。</p><h3>剪刀</h3><p>在「胶卷」里把拖后腿的剪掉。超过 20 个元素，每张只会出现其中 20 个。</p></div><div class="two" style="margin-top:14px"><button class="btn" data-x>知道了</button></div>`, { mid: 1 });
}
function book(tab = 0) {
  const e = open('', { mid: 1, wide: 1 }), p = $('.pan', e), all = [...LENSES, ...FUSE, ...ITEMS];
  const grid = (L) => `<div class="gridp">${L.map((s) => (meta.seen[s.id] ? `<button class="cell" data-s="${s.id}" style="--t:${tint(s.id)}"><span class="pic">${spr(s.id)}</span>${s.name}</button>` : `<div class="cell no"><span class="pic">${spr(s.id)}</span>未拍到</div>`)).join('')}</div>`, h = (t, c, L) => `<h3 style="font-size:22px;margin:14px 0 8px;color:${c}">${t} ${L.filter((s) => meta.seen[s.id]).length}/${L.length}</h3>`;
  const draw = () => { p.innerHTML = `<div class="hd2"><h2>图鉴</h2><button class="btn gh" data-x>收起</button></div><div class="tabs"><button class="${tab ? '' : 'on'}" data-t="0">元素</button><button class="${tab ? 'on' : ''}" data-t="1">镜头和技法</button></div>${tab ? all.map((t) => (meta.items[t.id] ? lineItem(t.id) : `<div class="gi" style="opacity:.5"><span style="width:52px;height:52px;background:#ddd4bf"></span><span><b>${t.r === 4 ? '没用过的镜头' : t.r === 3 ? '没合成过' : '还没学过'}</b>${t.r === 4 ? '大站会遇到' : t.r === 3 ? `线索：${ITEM[t.from[0]].name}` : '到站时会遇到'}</span></div>`)).join('') : RARITY.map((R, r) => { const L = SYMBOLS.filter((s) => s.r === r && !s.s); return h(R.name, R.c, L) + grid(L); }).join('') + SEASONS.map((se) => { const L = SYMBOLS.filter((s) => s.s === se.id); return h(`S${se.no} ${se.name}`, '#12362a', L) + grid(L); }).join('')}`; };
  draw(); tapInfo(p); p.addEventListener('click', (v) => { const t = v.target.closest('[data-t]'); if (t) { tab = +t.dataset.t; draw(); } });
}

// —— 拍摄 ——
let busy = false, skip = false;
const frame = (s) => { if (!s) return '<div class="f"></div>'; const d = SYM[s.id]; return `<div class="f on" data-id="${s.id}" data-u="${s.u || ''}" style="--t:${tint(s.id)};--c:${d.light == null ? 'transparent' : LIGHTS[d.light].c}">${spr(s.id)}${d.light == null ? '' : '<span class="lt"></span>'}${s.p ? `<span class="p">+${s.p}</span>` : ''}</div>`; };
function size() { const r = $('.run'); if (!r) return; const H = r.clientHeight || innerHeight, W = Math.min(r.clientWidth, innerWidth) - 20; const rest = innerWidth >= 1060 ? 330 : 392; const byW = (Math.min(W, innerWidth >= 1060 ? W - 600 : 620) - 16) / 5; const byH = (H - rest) / 4; const cw = Math.max(54, Math.min(byW, byH * 1.12, 124)); const fh = Math.max(cw * 0.86, Math.min(cw * 1.08, byH)); document.documentElement.style.setProperty('--cw', cw + 'px'); document.documentElement.style.setProperty('--fh', fh + 'px'); }
addEventListener('resize', size);

function play() {
  shut(); busy = false; app.style.height = '100%'; dress();
  app.innerHTML = `<section class="run"><aside class="wing" id="route"></aside><div class="mid">
  <div class="top"><h2 id="nm"></h2><button class="ic" id="snd" aria-label="声音"></button><button class="ic" id="hlp" aria-label="怎么玩">${svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.6M12 16.6v.1"/>')}</button><button class="ic" id="hm" aria-label="回首页">${svg('<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/>')}</button></div>
  <div class="tick"><div><span>手里的银</span><b id="sv">0</b></div><div><span id="need"></span><div class="bar"><i></i></div></div><div><span>还能拍</span><b id="sh">0</b></div></div>
  <div class="sky" id="sky"></div>
  <div class="board" id="bd">${[0, 1, 2, 3, 4].map(() => '<div class="strip"><div class="reel"></div></div>').join('')}<svg class="pen"></svg><div class="vals"></div><div class="combo" id="cb" hidden></div></div>
  <div class="gear" id="gear"></div>
  <div class="ctl"><button class="side" id="dk"></button><button class="shut" id="sb">快门</button><button class="side" id="wt"></button></div></div><aside class="wing" id="tech"></aside></section>`;
  size(); paint(); still(S.board);
  $('#sb').onclick = () => { if (busy) { skip = true; return; } fire(); };
  $('#dk').onclick = () => !busy && deckView(); $('#hm').onclick = () => { if (busy) return; save(); home(); }; $('#hlp').onclick = () => !busy && help();
  $('#wt').onclick = () => { if (busy) return; if (G.waitLight(S)) { SND.wind(); save(); paint(); toast(`光线换到了${LIGHTS[S.light].full}`); } };
  $('#snd').onclick = () => { meta.snd = meta.snd ? 0 : 1; save(); paint(); SND.tap(); };
  $('#bd').onclick = (v) => { if (busy) { skip = true; return; } const f = v.target.closest('.f.on'); if (f) showSym(f.dataset.id, S.deck.find((s) => s.u === +f.dataset.u)); };
  $('.run').addEventListener('click', (v) => { const k = v.target.closest('[data-k]'); if (k && !busy) showItem(k.dataset.k); });
  resume();
}
const VIEW = { pick: () => pickView(), item: () => itemView(), lens: () => itemView(1), pay: () => payView(), won: () => wonView(), over: () => overView() };
const resume = () => VIEW[S.phase] && VIEW[S.phase]();
const legName = () => (S.leg >= G.lastLeg(S) ? `加场 ${S.leg - G.lastLeg(S) + 1}` : `第 ${S.leg + 1} 站`) + (S.mode === 'daily' ? (S.practice ? ' · 练手' : ' · 每日') : SEASON[S.mode] ? ' · ' + SEASON[S.mode].mode.name : '');
function paint(sv = S.silver) {
  const st = G.stopOf(S), rent = G.rentOf(S), kit = [...S.lens, ...S.items.slice().reverse()]; setLight(S.light);
  $('#nm').innerHTML = `${st.name}<small>${legName()}</small>`;
  $('#sv').textContent = fmt(sv); $('#sh').textContent = Math.max(0, S.shots - S.shot); $('#need').textContent = sv >= rent ? `车票 ${fmt(rent)}，够了` : `车票 ${fmt(rent)}，还差 ${fmt(rent - sv)}`;
  $('.bar i').style.width = Math.min(100, sv / rent * 100) + '%'; $('.bar').classList.toggle('ok', sv >= rent);
  $('#sky').innerHTML = G.forecast(S, 7).map((l, i) => `<span class="d ${i ? '' : 'now'}" style="--c:${LIGHTS[l].c}${i >= S.shots - S.shot && i ? ';opacity:.28' : ''}"><i></i>${i ? LIGHTS[l].name : LIGHTS[l].full}</span>`).join('');
  $('#dk').innerHTML = `胶卷<span>${S.deck.length} 个 · 剪刀 ${S.cut}</span>`; $('#wt').innerHTML = `等光<span>剩 ${S.wait} 次</span>`; $('#wt').disabled = S.wait < 1 || S.phase !== 'shoot';
  $('#sb').disabled = S.phase !== 'shoot';
  $('#gear').innerHTML = kit.length ? kit.map((k) => `<button data-k="${k}" class="r${ITEM[k].r}" aria-label="${ITEM[k].name}" style="background-image:url(photos/${ITEM[k].ph}.jpg)"></button>`).join('') : '<p>到站后会得到技法和镜头，放在这里。</p>';
  $('#snd').innerHTML = svg(meta.snd ? '<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="M4 10v4h3.5L12 18V6L7.5 10zM16 9.5l5 5M21 9.5l-5 5"/>');
  $('#route').innerHTML = '<h3>路线</h3>' + G.routeOf(S).map((s, i) => `<div class="stop ${i < S.leg ? 'done' : i === S.leg ? 'cur' : ''}"><img src="photos/${s.ph}.jpg" alt=""><span>${s.name}</span><b>${fmt(i === S.leg ? rent : s.rent)}</b></div>`).join('');
  $('#tech').innerHTML = '<h3>镜头和技法</h3>' + (kit.length ? kit.map((k) => lineItem(k).replace('class="gi"', `class="gi r${ITEM[k].r}"`)).join('') : '<p style="font-size:15px">每到一站学一条技法，大站再配一支镜头。</p>');
}
const reels = () => [...document.querySelectorAll('.reel')];
function still(B) { reels().forEach((r, c) => { r.innerHTML = [0, 1, 2, 3].map((y) => frame(B[y * 5 + c])).join(''); r.style.transform = ''; }); $('.pen').innerHTML = ''; $('.vals').innerHTML = ''; $('#cb').hidden = true; }
const cellEl = (i) => reels()[i % 5].children[reels()[i % 5].children.length - 4 + ((i / 5) | 0)];
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

async function fire() {
  if (S.phase !== 'shoot') return; busy = true; skip = false; const before = S.silver, old = S.board.slice(), per = G.chainStep(S);
  const R = G.shoot(S); meta.best = Math.max(meta.best, R.sum); meta.bestChain = Math.max(meta.bestChain, R.chain); if (S.phase === 'over') settle(); save();
  const run = $('.run'), nap = (ms) => (skip || calm ? Promise.resolve() : wait(ms)), gone = () => !run.isConnected;
  $('#sb').classList.add('dn'); SND.shutter(); setTimeout(() => $('#sb') && $('#sb').classList.remove('dn'), 130);
  $('.pen').innerHTML = ''; $('.vals').innerHTML = ''; $('#cb').hidden = true; $('#sh').textContent = S.shots - S.shot; $('#wt').disabled = true;
  // 过片：五条胶片依次停下
  const pool = S.deck.slice(), rs = reels(), h = $('.f').getBoundingClientRect().height + 4, k = 9;
  rs.forEach((r, c) => { const fill = Array.from({ length: k }, () => (Math.random() < Math.min(0.9, pool.length / 20) ? pool[(Math.random() * pool.length) | 0] : null)); r.innerHTML = [0, 1, 2, 3].map((y) => frame(R.board[y * 5 + c])).join('') + fill.map((s) => frame(s)).join('') + [0, 1, 2, 3].map((y) => frame(old[y * 5 + c])).join(''); });
  if (!calm) {
    run.classList.add('spin'); SND.wind(); const D = (k + 4) * h;
    const an = rs.map((r, c) => { const a = r.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${D + h * 0.12}px)`, offset: 0.9, easing: 'ease-out' }, { transform: `translateY(${D}px)` }], { duration: 560 + c * 110, easing: 'cubic-bezier(.35,.1,.45,1)', fill: 'forwards' }); a.finished.then(() => SND.stop(c)).catch(() => {}); return a; });
    const all = Promise.all(an.map((a) => a.finished)).catch(() => {}); while (!(await Promise.race([all.then(() => 1), wait(60).then(() => 0)]))) if (skip) an.forEach((a) => a.finish());
    run.classList.remove('spin'); an.forEach((a) => a.cancel());
  }
  if (gone()) return; still(R.board);
  if (R.ice.length || R.thaw.length) { [...R.ice, ...R.thaw].forEach((i) => cellEl(i).classList.add('ice')); SND.cut(); await nap(420); R.thaw.forEach((i) => { cellEl(i).classList.replace('ice', 'thaw'); }); if (R.thaw.length) SND.sum(20); await nap(260); }
  R.lit.forEach((i) => cellEl(i).classList.add('lit'));
  await nap(R.lit.length ? 200 : 90); if (gone()) return;
  // 铅笔把起反应的格子连起来，连锁一路往上数；反应越多，走得越快
  const bd = $('#bd').getBoundingClientRect(), at = Array.from({ length: 20 }, (_, i) => { const b = cellEl(i).getBoundingClientRect(); return [b.x - bd.x + b.width / 2, b.y - bd.y + b.height / 2, b.width / 2]; }), P = (i) => at[i];
  const pen = $('.pen'), wob = () => (Math.random() - 0.5) * 9, cb = $('#cb'), NS = 'http://www.w3.org/2000/svg';
  const evs = R.log.filter((x) => x.c || x.t === 'kill'), beats = Math.min(evs.length, 14 + Math.round(Math.sqrt(evs.length) * 2.4)); let drawn = 0, q = 0, lv = 0;
  const meter = (c) => { if (c < 3) return; const x = 1 + Math.floor(c / per) * 0.5; cb.hidden = false; cb.innerHTML = `<span>连锁</span><b>${c}</b><em>${xs(x)}</em>`; const l = Math.floor(c / per); if (l > lv) { lv = l; if (!skip && !calm) { again(cb, 'up'); SND.level(l); } } };
  for (let b = 0; b < beats && !skip; b++) {
    const from = Math.floor(evs.length * (b / beats) ** 1.35), to = b === beats - 1 ? evs.length : Math.max(from + 1, Math.floor(evs.length * ((b + 1) / beats) ** 1.35));
    for (let j = Math.max(q, from); j < to; j++, q++) {
      const x = evs[j], el = cellEl(x.i); if (!el) continue; if (x.t === 'kill') el.classList.add('dead');
      if (x.from != null && x.from !== x.i && drawn < 130) { const [ax, ay, ar] = P(x.from), [bx, by] = P(x.i), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, s = ar * 0.55, p = document.createElementNS(NS, 'path'), big = x.t === 'mul' || x.t === 'again'; p.setAttribute('d', `M${ax + ux * s + wob()} ${ay + uy * s + wob()}Q${(ax + bx) / 2 + wob() * 1.6} ${(ay + by) / 2 + wob() * 1.6} ${bx - ux * s + wob()} ${by - uy * s + wob()}`); p.setAttribute('stroke-width', big ? 4.5 : 2.6); p.setAttribute('opacity', big ? 0.8 : 0.55); if (x.t === 'again') p.setAttribute('stroke-dasharray', '9 7'); pen.append(p); drawn++; }
      if (!calm) again(el, x.t === 'again' ? 'twice' : 'hit');
    }
    const last = evs[Math.min(q, evs.length) - 1]; if (last && last.c) meter(last.c); SND.mark(b); await nap(Math.max(26, 92 - b * 3)); if (gone()) return;
  }
  evs.forEach((x) => { if (x.t === 'kill') cellEl(x.i).classList.add('dead'); }); meter(R.chain); if (!cb.hidden) $('em', cb).textContent = xs(R.x);
  // 每一格的得数
  const V = $('.vals'); let m = 0; const mx = Math.max(...R.T), cells = R.T.map((v, i) => [v, i]).filter((c) => c[0]).sort((a, b) => a[0] - b[0]), g2 = Math.min(50, 620 / Math.max(1, cells.length)); let run2 = before;
  pen.style.opacity = 0.32;
  for (const [v, i] of cells) { const [x, y, r] = P(i), b = document.createElement('b'), t = fmt(v); b.textContent = t; b.style.left = x + (t.length > 3 ? 0 : r * 0.28) + 'px'; b.style.top = y + r * 0.48 + 'px'; b.style.fontSize = `calc(var(--cw)*${(v === mx && v > 9 ? 1.3 : 1) * (t.length > 5 ? 0.28 : t.length > 3 ? 0.33 : 0.4)})`; if (v < 0) b.className = 'neg'; V.append(b); run2 += v; $('#sv').textContent = fmt(Math.max(0, run2)); if (!skip) SND.mark(m++); await nap(g2); if (gone()) return; }
  if (mx > 9) { const i = R.T.indexOf(mx), [x, y, r] = P(i), a = r * 1.06, c = document.createElementNS(NS, 'path'); c.setAttribute('d', `M${x - a} ${y + 4}C${x - a} ${y - a * 1.4} ${x + a * 1.08} ${y - a * 1.35} ${x + a} ${y + 2}S${x - a * 0.9} ${y + a * 1.5} ${x - a * 0.97} ${y - 7}`); c.setAttribute('stroke-width', 6); pen.append(c); pen.style.opacity = 0.6; }
  // 冲印：原始得数 × 倍率
  const cheer = CHEERS.find((c) => R.chain >= c[0])[1], s = document.createElement('div'); s.className = 'sum'; $('#bd').append(s);
  const stamp = (n, sub) => { s.innerHTML = `<b>+${fmt(n)}<small>银</small>${sub ? `<i>${sub}</i>` : ''}</b>`; };
  if (R.x > 1 && !skip && !calm) { stamp(R.raw, `连锁 ${R.chain}`); SND.sum(20); await nap(380); if (gone()) return; }
  stamp(R.sum, R.x > 1 ? `${cheer ? cheer + ' ' : ''}${fmt(R.raw)} ${xs(R.x)}` : ''); $('#sv').textContent = fmt(S.silver); SND.sum(R.sum); if (R.chain >= 20 && !calm) { SND.boom(R.chain); run.style.setProperty('--q', Math.min(9, 2 + R.chain / 14) + 'px'); again(run, 'quake'); if (R.chain >= 40) { const f = document.createElement('div'); f.className = 'flash'; run.append(f); setTimeout(() => f.remove(), 520); } }
  const ev = []; R.notes.forEach(([k2, n]) => ev.push(`${ITEM[k2].name} +${fmt(n)}`)); R.log.forEach((x) => { if (x.t === 'spawn') ev.push(`多了一个${SYM[x.id].name}`); if (x.t === 'turn') ev.push(`${SYM[R.board[x.i].id].name}变成了${SYM[x.id].name}`); }); if (ev.length) toast([...new Set(ev)].slice(0, 3).join('，'));
  await wait(skip ? 480 : R.x > 1 ? 1150 : 850); if (gone()) return; s.remove(); busy = false; paint(); resume();
}

// —— 三选一：元素、技法、镜头 ——
function peekable(e) { const b = document.createElement('button'); b.className = 'btn peek'; b.textContent = '回到选择'; b.hidden = true; const p = $('.pan', e); $('#peek', e).onclick = () => { p.style.display = 'none'; e.style.background = 'none'; e.style.pointerEvents = 'none'; b.style.pointerEvents = 'auto'; b.hidden = false; }; b.onclick = () => { p.style.display = ''; e.style.background = ''; e.style.pointerEvents = ''; b.hidden = true; }; e.append(b); }
function pickView() {
  shut(); const bonus = S.bonus, sk = G.has(S, 'skip');
  const e = open(`<div class="hd2"><h2>${bonus ? '到站礼物，挑一个' : '往胶卷里加一个'}</h2><button class="btn gh" id="peek">看照片</button></div>${S.offer.map(optSym).join('')}<div class="two"><button class="btn gh" id="redo" ${S.redo ? '' : 'disabled'}>换一批（${S.redo}）</button><button class="btn gh" id="none">都不要${sk ? ` +${sk} 银` : ''}</button></div>`, { lock: 1 });
  peekable(e); const done = (id) => { SND.tap(); G.pick(S, id); save(); shut(); paint(); if (id) toast(`${SYM[id].name}装进了胶卷`); resume(); };
  e.querySelectorAll('.opt').forEach((b) => { b.onclick = () => done(b.dataset.id); }); $('#none', e).onclick = () => done(null); $('#redo', e).onclick = () => { if (G.reroll(S)) { SND.wind(); save(); pickView(); } };
}
function itemView(lens) {
  shut(); const n = (t) => S.deck.filter((s) => SYM[s.id].tags.some((x) => t.includes(x))).length;
  const e = open(`<div class="hd2"><h2>${lens ? '大站：挑一支镜头' : '学一条技法'}</h2><button class="btn gh" id="peek">看照片</button></div>${lens ? '<p style="font-size:15px;margin:-4px 0 10px">镜头定打法。之后的元素会更常往它喜欢的类别上来。</p>' : ''}${S.offer.map((k) => { const t = ITEM[k], c = kindOf(t), h = lens ? null : G.fuseHint(S, k); return `<button class="opt ${h && h.ready ? 'hot' : ''}" data-id="${k}" style="--rc:${c[1]}"><span class="pic ph"><img src="photos/${t.ph}.jpg" alt=""></span><span><h3>${t.name}<em>${lens ? t.t.join(' ') || '什么都行' : RARITY[t.r].name}</em></h3><p>${t.desc}</p>${lens && t.t.length ? `<p class="fit">胶卷里有 ${n(t.t)} 个吃得到</p>` : ''}${h ? `<p class="${h.ready ? 'fit' : 'syn2'}">${h.ready ? `马上合成「${h.name}」：${h.desc}` : `再学「${h.other}」能合成「${h.name}」`}</p>` : ''}</span><span></span></button>`; }).join('')}<div class="two"><button class="btn gh" id="redo" ${S.redo ? '' : 'disabled'}>换一批（${S.redo}）</button></div>`, { lock: 1 });
  peekable(e);
  e.querySelectorAll('.opt').forEach((b) => { b.onclick = () => { const id = b.dataset.id; SND.sum(60); const f = lens ? G.takeLens(S, id) : G.takeItem(S, id); save(); shut(); paint(); if (f) fuseView(f); else { toast(`${lens ? '装上' : '学会'}了「${ITEM[id].name}」`); resume(); } }; });
  $('#redo', e).onclick = () => { if (G.reroll(S)) { SND.wind(); save(); itemView(lens); } };
}
function fuseView(id) { const t = ITEM[id]; SND.level(8); SND.sum(400); open(`<img class="cover" src="photos/${t.ph}.jpg" alt=""><div class="in"><div><p>${t.from.map((k) => `「${ITEM[k].name}」`).join(' + ')}</p><h2>合成：${t.name}</h2><p>${t.desc}</p></div><button class="btn red" data-x>带上它</button></div>`, { mid: 1, cls: 'go', after: resume }); }
function deckView() {
  SND.tap(); let mode = 0; const e = open('', { mid: 1, wide: 1 }), p = $('.pan', e);
  const draw = () => { const by = {}; S.deck.forEach((s) => { const k = s.id + '|' + (s.p || 0); (by[k] = by[k] || []).push(s); }); const L = Object.values(by).sort((a, b) => SYM[b[0].id].r - SYM[a[0].id].r || b.length - a.length);
    p.innerHTML = `<div class="hd2"><h2>${mode ? '剪掉哪一个？' : `胶卷里有 ${S.deck.length} 个`}</h2><button class="btn ${mode ? 'red' : ''}" id="cm" ${S.cut ? '' : 'disabled'}>${mode ? '不剪了' : `剪刀 ${S.cut}`}</button><button class="btn gh" data-x>收起</button></div><p style="font-size:15px;margin-bottom:12px">${mode ? '点一个元素，把它从胶卷里剪走，用掉一把剪刀。' : S.deck.length < 20 ? `每张照片 20 格，还空着 ${20 - S.deck.length} 格。` : S.deck.length > 20 ? '超过 20 个以后，每张只会随机出现其中 20 个。' : '正好填满 20 格。'}</p><div class="gridp">${L.map((a) => { const s = a[0], d = SYM[s.id]; return `<button class="cell" data-u="${s.u}" style="--t:${tint(s.id)};--rc:${d.r > 0 ? RARITY[d.r].c : 'transparent'}"><span class="pic">${spr(s.id)}</span>${d.name}${a.length > 1 ? `<b>${a.length}</b>` : ''}${s.p ? `<b class="l">+${s.p}</b>` : ''}</button>`; }).join('')}</div>`; $('#cm', p).onclick = () => { mode = 1 - mode; draw(); }; };
  draw(); p.addEventListener('click', (v) => { const c = v.target.closest('[data-u]'); if (!c) return; const s = S.deck.find((x) => x.u === +c.dataset.u); if (!mode) return showSym(s.id, s); if (G.cut(S, s.u)) { SND.cut(); toast(`剪掉了${SYM[s.id].name}`); save(); mode = 0; paint(); draw(); } });
}

// —— 到站、赶不上车、走完 ——
const dots = (n, all = 12) => `<div class="dots" aria-label="第 ${Math.min(all, n + 1)} 站，共 ${all} 站">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'd' : i === n ? 'c' : ''}"></i>`).join('')}</div>`;
function payView() {
  shut(); const rent = G.rentOf(S), Q = G.routeOf(S), z = Q.length, nx = Q[S.leg + 1], ph = nx ? nx.ph : Q[S.leg % z].ph;
  const e = open(`<img class="cover" src="photos/${ph}.jpg" alt=""><div class="in"><div>${nx ? `<p>下一站${nx.date ? ' · ' + nx.date : ''}</p><h2>${nx.name}</h2>` : `<h2>${S.leg === z - 1 ? '最后一张车票' : '继续往前走'}</h2>`}</div>${S.leg < z ? dots(S.leg + 1, z) : ''}<div class="fare"><span>手里<b>${fmt(S.silver)}</b></span><span>车票<b style="color:var(--pencil)">−${fmt(rent)}</b></span><span>剩下<b>${fmt(S.silver - rent)}</b></span></div><button class="btn red" id="pay">检票上车</button></div>`, { mid: 1, lock: 1, cls: 'go' });
  $('#pay', e).onclick = () => { SND.punch(); G.pay(S); if (S.mode === 'road') meta.far = Math.max(meta.far, S.leg); if (S.phase === 'won') settle(); save(); shut(); if (S.phase !== 'won') { S.board = Array(20).fill(null); still(S.board); paint(); toast('多了一把剪刀' + (ISO.slice(0, S.iso + 1).some((x) => x.noRedo) ? '' : '、一次换一批')); } resume(); };
}
// 一局结束时记一次账：每日成绩、难度解锁、火漆
function settle() {
  const won = S.phase === 'won';
  if (S.mode === 'daily' && !S.practice && !S.noted) { S.noted = 1; if (!meta.daily[S.day]) meta.daily[S.day] = { score: S.total, legs: S.leg, chain: S.bestChain }; }
  if (won && !S.told) { S.told = 1; meta.wins++; if (S.mode === 'road' && S.iso === meta.top && meta.top < 5) { meta.top++; S.up = 1; } }
  const r = seals(); S.gain = r ? { id: r.s.id, n: r.n, tiers: r.tiers.map((t) => t.at) } : null;
}
const gainLine = () => { if (!S.gain) return ''; const s = SEASON[S.gain.id]; return sealLine({ s, n: S.gain.n, tiers: s.road.filter((t) => S.gain.tiers.includes(t.at)) }); };
const bestPrint = () => (S.bestBoard ? `<div><p style="font-size:15px;margin-bottom:6px">这卷最好的一张：第 ${S.bestAt.leg + 1} 站，${LIGHTS[S.bestAt.light].full}${S.bestAt.chain ? `，连锁 ${S.bestAt.chain}` : ''}，${fmt(S.best)} 银</p><div class="sheetp">${S.bestBoard.split(',').map((id) => frame(id && SYM[id] && { id })).join('')}</div></div>` : '');
const stats = () => `<div class="stats"><div><b>${fmt(S.total)}</b><span>一共得银</span></div><div><b>${S.bestChain}</b><span>最长连锁</span></div><div><b>${S.shotsTaken}</b><span>拍了几张</span></div></div>`;
const restart = () => { const k = slot; if (k === 'road') { S = null; begin('road', { iso: meta.iso }); } else if (k === 'daily') { S = null; home(); dailyView(); } else if (seasonNow() === SEASON[k]) { S = null; begin(k, { mode: k }); } else { S = null; home(); } };
function overView() {
  shut(); SND.lose(); const rent = G.rentOf(S), st = G.stopOf(S), z = G.lastLeg(S);
  const e = open(`<img class="cover" src="photos/${st.ph}.jpg" alt=""><div class="in"><div><h2>没赶上车</h2><p>停在了${st.name}，车票 ${fmt(rent)}，还差 ${fmt(rent - S.silver)} 银。</p></div>${S.leg < z ? dots(S.leg, z) : ''}${gainLine()}${stats()}${bestPrint()}<div class="two"><button class="btn gh" id="h">回首页</button><button class="btn red" id="a">${slot === 'daily' ? '看今天的成绩' : '再装一卷'}</button></div></div>`, { mid: 1, lock: 1, cls: 'go' });
  $('#h', e).onclick = home; $('#a', e).onclick = restart;
}
function wonView() {
  shut(); [0, 4, 7, 12, 16].forEach((k, i) => tone(392 * 2 ** (k / 12), 0.4, 0.12, 'triangle', i * 0.12)); const Q = G.routeOf(S), z = Q[Q.length - 1];
  const e = open(`<img class="cover" src="photos/${z.ph}.jpg" alt=""><div class="in"><div><h2>${S.mode === 'daily' ? '今天这卷拍完了' : S.mode === 'road' ? '十二站走完了' : '八个冬夜走完了'}</h2><p>从${Q[0].name}到${z.name}，用掉 ${S.shotsTaken} 张胶片。${S.up ? `感光度 ${ISO[Math.min(5, S.iso + 1)].n} 解锁了。` : ''}</p></div>${gainLine()}${stats()}${bestPrint()}<div class="two"><button class="btn gh" id="h">收好这卷</button>${S.mode === 'daily' ? '' : '<button class="btn red" id="a">继续往前走</button>'}</div></div>`, { mid: 1, lock: 1, cls: 'go' });
  $('#h', e).onclick = () => { drop(); home(); }; if ($('#a', e)) $('#a', e).onclick = () => { S.gain = null; G.goOn(S); save(); shut(); S.board = Array(20).fill(null); still(S.board); paint(); resume(); };
}

// 页面换新版本时，正在拍的人留在原地
dress();
const boot = (d) => { if (d && d.on && runOf(d.slot)) go(d.slot); else home(); };
window.claude?.hot?.snapshot(() => ({ on: !!$('.run'), slot }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
if (/[?&]t=/.test(location.search)) window.__g = { get S() { return S; }, set S(v) { S = v; }, set slot(v) { slot = v; }, get meta() { return meta; }, get runs() { return runs; }, G, play, home, resume, paint, save, begin, seasonView, dailyView };
