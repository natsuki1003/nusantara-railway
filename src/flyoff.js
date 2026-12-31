// ===== Longer moves shown on the map: blown away, swapped, called together, jumped — and the red tuyul painting squares =====
// fxHold = something is happening on the map: messages and moves wait for it
let fxHold = false;
const THROWC = { pindah: ['#fff', '#d9e6ea'], angin: ['#d9e08a', '#bfc86a'], tukar: ['#ffe27a', '#fff'], kopdar: ['#ffe27a', '#ff9ab0'], warp: ['#8fdcee', '#fff'] };
function holdTokens(list) { list.forEach(([i]) => { const t = tokens[i]; if (t) { t.cine = { hold: 1 }; t.t0 = performance.now(); t.ms = 1e9; } }); }
// list: [[player, from, to], ...]; calls done() when everybody has landed
function throwOff(list, kind, done) {
  const now = performance.now(), one = list.length === 1, B = world().B, PRE = 620; let end = 0;
  list.forEach(([i, from, to], k) => {
    const t = tokens[i], a = wpos(from), q = wpos(to); if (!t || !a || !q) return; const d = Math.hypot(q[0] - a[0], q[1] - a[1]), n = S.players.filter((p, j) => j < i && p.pos === to).length, off = [[0, 0], [-30, 9], [30, 9], [0, 18]][n];
    const F = Math.round(Math.min(3600, Math.max(900, 720 + d * 0.8))) * (one ? 1 : 0.8), at = PRE + (one ? 0 : k * 170), z0 = Math.max(0.95, Math.min(1.3, cam.z > 0.62 ? cam.z : zNormal())), dx = q[0] - a[0];
    Object.assign(t, { x: a[0], y: a[1], fx: a[0], fy: a[1], tx: q[0] + off[0], ty: q[1] + off[1], from, at: to, far: 1, fly: null, t0: now, ms: at + F + 620, dir: dx < 0 ? 'l' : 'r',
      cine: { throw: kind, at, F, H: Math.min(250, 90 + d * 0.1), turns: (dx < 0 ? -1 : 1) * Math.max(1, Math.round(F / 620)), z0, zf: Math.min(z0, Math.max(0.52, Math.min(0.8, view.w * 1.3 / d))), lead: one, skip: 0, sq: E.distances(B, from)[to] } }); end = Math.max(end, at + F + 620);
  });
  if (one) follow(list[0][1]); else { const p = list.flatMap((l) => [wpos(l[1]), wpos(l[2])]), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z = Math.max(zMin(), Math.min(1, (view.w - 90) / Math.max(1, x1 - x0), (view.h - view.top - view.bottom - 150) / Math.max(1, y1 - y0))); moveCam({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + offY() / z, z }, 560); }
  SND.play('whoosh', { at: PRE / 1000 }); redraw(); const w = () => { if (flying()) return setTimeout(w, 50); done(); }; setTimeout(w, 80); return end;
}
function stepThrow(t, now) { // tremble, off into the air turning over and over, a hard landing with two hops
  const C = t.cine, e = now - t.t0 + C.skip, k = clamp01((e - C.at) / C.F), l = e - C.at - C.F, warp = C.throw === 'warp';
  if (e < C.at) { const s = e > C.at - 330 ? Math.sin(now / 14) * 3 : 0; t.x = t.fx + s; t.y = t.fy; t.alt = warp ? 14 * clamp01((e - C.at + 330) / 330) : 0; t.spin = s * 0.02; return false; }
  const p = k < 1 ? k * k * (3 - 2 * k) * 0.35 + k * 0.65 : 1; t.x = t.fx + (t.tx - t.fx) * p; t.y = t.fy + (t.ty - t.fy) * p; t.hop = 0;
  t.alt = k < 1 ? C.H * 4 * k * (1 - k) : l < 260 ? 34 * 4 * (l / 260) * (1 - l / 260) : l < 420 ? 10 * 4 * ((l - 260) / 160) * (1 - (l - 260) / 160) : 0; t.spin = k < 1 ? (warp ? 0.12 * Math.sin(now / 60) : C.turns * 6.2832 * k) : 0;
  if (k < 1) { if (!t.pf || now - t.pf > 34) { t.pf = now; const c = THROWC[C.throw] || THROWC.pindah; puffs.push({ x: t.x + Math.random() * 16 - 8, y: t.y - t.alt + Math.random() * 14 - 7, dx: (t.dir === 'l' ? 1 : -1) * 22, r: 6 + Math.random() * 7, t: now, c: c[Math.random() * 2 | 0] }); } }
  else if (!C.land) { C.land = 1; SND.play('knock', { v: 1 }); for (let i = 0; i < 12; i++) puffs.push({ x: t.x + (i - 5.5) * 7, y: t.y + 12 + Math.random() * 6, dx: (i - 5.5) * 7, r: 8 + Math.random() * 7, t: now, c: i % 3 ? '#fff' : '#e8dcb8' }); if (C.sq) fxList.push({ t: txt('squaresN', [C.sq]), c: '#cf4231', x: t.tx, y: t.ty - 20, t0: now, ms: 1500 }); }
  if (C.lead) { const zk = Math.min(ease(clamp01((e - C.at) / 700)), 1 - ease(clamp01((k - 0.62) / 0.38))), z = C.z0 * (C.zf / C.z0) ** zk; camTo = null; cam = clampCam({ x: t.x, y: t.y - 24 - t.alt * 0.55 + offY() / z, z }); }
  if (e >= t.ms) { t.spin = 0; return true; } return false;
}
// ---------- the red tuyul runs along the rails; every square it passes turns red ----------
let redRun = null;
function startRedRun(from, ids, done) {
  const adj = world().B.adj, left = new Set(ids), path = [from]; let here = from;
  while (left.size && path.length < 160) { const seen = { [here]: null }, q = [here]; let hit = null; while (q.length && !hit) { const n = q.shift(); if (left.has(n)) { hit = n; break; } for (const m of adj[n]) if (seen[m] === undefined) { seen[m] = n; q.push(m); } } if (!hit) break; const way = []; for (let n = hit; n !== here; n = seen[n]) way.unshift(n); way.forEach((n) => { path.push(n); left.delete(n); }); left.delete(hit); here = hit; }
  const PRE = 520, step = Math.max(60, Math.min(120, 3600 / path.length)), at = {}; path.forEach((n, i) => { if (ids.includes(n) && at[n] === undefined) at[n] = PRE + i * step; }); ids.forEach((n) => { if (at[n] === undefined) at[n] = PRE; });
  redRun = { path, at, step, PRE, ids: new Set(ids), t0: performance.now(), skip: 0, ms: PRE + (path.length - 1) * step + 700, n: 0, done }; follow(from); redraw();
}
function drawRedRun(g, now) {
  const R = redRun, e = now - R.t0 + R.skip, P = world().P; let n = 0;
  for (const id in R.at) { const k = (e - R.at[id]) / 260; if (k < 0) continue; n++; const s = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.5 : 1; put(g, sqSprite('redx'), P[id][0], P[id][1], s); if (k < 1) { g.strokeStyle = `rgba(255,90,60,${1 - k})`; g.lineWidth = 6 * (1 - k); g.beginPath(); g.ellipse(P[id][0], P[id][1], 20 + k * 34, 13 + k * 22, 0, 0, 7); g.stroke(); } }
  if (n > R.n) { R.n = n; SND.play('tick', { v: 0.8, r: 0.7 + n * 0.05, gap: 20 }); }
  const f = clamp01((e - R.PRE) / Math.max(1, (R.path.length - 1) * R.step)) * (R.path.length - 1), i = Math.min(R.path.length - 1, Math.floor(f)), a = P[R.path[i]], b = P[R.path[Math.min(R.path.length - 1, i + 1)]], u = f - i, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, run = f > 0 && f < R.path.length - 1, hop = run ? Math.abs(Math.sin(now / 55)) * 9 : e < R.PRE ? Math.abs(Math.sin(now / 90)) * 12 : 0;
  if (b[0] !== a[0]) R.fl = b[0] < a[0]; g.fillStyle = 'rgba(20,50,50,.25)'; g.beginPath(); g.ellipse(x, y + 12, 22, 8, 0, 0, 7); g.fill(); g.save(); g.translate(x, y + 14 - hop); if (R.fl) g.scale(-1, 1); if (run) g.rotate(0.1 + Math.sin(now / 55) * 0.05); put(g, sprite('tuyul_5', () => [Art.tuyul(5), ...Art.TU_BOX[5]]), 0, 0, 1); g.restore();
  if (run && now - (R.pf || 0) > 40) { R.pf = now; puffs.push({ x, y: y + 8, dx: R.fl ? 24 : -24, r: 5 + Math.random() * 5, t: now, c: Math.random() < 0.5 ? '#ff7a5a' : '#fff' }); }
  if (e > 420 && run) { const z = Math.max(0.72, Math.min(1, cam.z)), q = 0.09; camTo = null; cam = clampCam({ x: cam.x + (x - cam.x) * q, y: cam.y + (y - 24 + offY() / cam.z - cam.y) * q, z: cam.z + (0.78 - cam.z) * 0.05 }); }
  if (e > R.ms) { redRun = null; setTimeout(R.done, 0); }
}
