// 账号存档：data/users/<我>/save，只有本人能读。连不上就只存在这台设备，等连上再合并。
// 先读到账号里的存档才允许写，避免用空档盖掉别的设备。
const T = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
export function cloud({ data, apply, status }) {
  let ref = null, ready = false, dirty = false, timer = 0, writing = false, tries = 0, last = 0;
  async function pull() {
    const s = await T(ref.get(), 10000);
    if (s.exists) { const d = s.data(); apply({ meta: JSON.parse(d.meta), runs: JSON.parse(d.runs) }); } else if (s.metadata && s.metadata.fromCache) throw new Error('offline');
    last = Date.now();
  }
  async function start() {
    if (!window.claude || !window.claude.use) { status('local'); return; }
    status('wait');
    try {
      if (!ref) { const [db, user] = await T(Promise.all([window.claude.use('db'), window.claude.use('user')]), 15000); const id = db && user && await user.id(); if (!id) { status('local'); return; } ref = db.doc(`data/users/${id}/save`); }
      await pull(); ready = true; tries = 0; dirty = true; flush();
    } catch { status('off'); if (tries++ < 6) setTimeout(start, 4000 * tries); }
  }
  async function flush() {
    clearTimeout(timer); timer = 0; if (!ready || writing || !dirty) return; writing = true; dirty = false;
    try { if (Date.now() - last > 90000) await pull(); const d = data(); await T(ref.set({ v: 2, t: Date.now(), meta: JSON.stringify(d.meta), runs: JSON.stringify(d.runs) }), 12000); last = Date.now(); tries = 0; status('ok'); }
    catch { dirty = true; status('off'); if (tries++ < 6) timer = setTimeout(flush, 5000 * tries); }
    writing = false; if (dirty && !timer) timer = setTimeout(flush, 1500);
  }
  addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (ready && !writing && Date.now() - last > 20000) pull().catch(() => {}); });
  addEventListener('online', () => { tries = 0; if (ready) flush(); else start(); });
  start();
  return { push() { dirty = true; if (ready && !timer) timer = setTimeout(flush, 1200); } };
}

// 两份存档合一：收藏取并集，数字取大的，每卷胶卷取更晚动过的那份
export function merge(a, b) {
  const M = { ...a.meta }, B = b.meta || {}, newer = (B.t || 0) > (M.t || 0);
  ['seen', 'items'].forEach((k) => { M[k] = { ...B[k], ...M[k] }; });
  ['top', 'wins', 'runs', 'best', 'bestChain', 'far', 'help'].forEach((k) => { M[k] = Math.max(M[k] || 0, B[k] || 0); });
  M.seal = { ...M.seal }; Object.entries(B.seal || {}).forEach(([k, v]) => { M.seal[k] = Math.max(M.seal[k] || 0, v); });
  M.daily = { ...M.daily }; Object.entries(B.daily || {}).forEach(([k, v]) => { if (!M.daily[k] || v.score > M.daily[k].score) M.daily[k] = v; });
  if (newer) ['iso', 'snd', 'film', 'pencil', 't'].forEach((k) => { if (B[k] != null) M[k] = B[k]; });
  const R = { ...a.runs }; Object.entries(b.runs || {}).forEach(([k, v]) => { if (!R[k] || v.t > R[k].t) R[k] = v; });
  return { meta: M, runs: R };
}
