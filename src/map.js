// ===== Map view: draws the board on a canvas (camera, sprites, moving trains) =====
// World units: board x*1.3, y*1.14 (slightly tilted). cam = centre of the view + zoom.
const WX = 1.3, WY = 1.14;
const cv = $('map'), cx2 = cv.getContext('2d');
const SQ_MARK = { event: '<path d="M-4 -5.500Q-4 -9 0 -9Q4.500 -9 4.500 -5.500Q4.500 -3 1 -2.300V-.8" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="1" cy="2.300" rx="1.700" ry="1.400" fill="#fff"/>', heli: '<ellipse cx="0" cy="-2.400" rx="15.500" ry="10" fill="#1f7a4a"/><path d="M-4.500 -7.500V3M4.500 -7.500V3M-4.500 -2.300H4.500" stroke="#ffe27a" stroke-width="3" fill="none" stroke-linecap="round"/>', prize: '<path d="M-6 -5H6V3H-6Z" fill="#fff"/><path d="M-7 -7.500H7V-4.500H-7Z" fill="#fff3c8"/><path d="M0 -7.500V3" stroke="#e2503f" stroke-width="2.200"/><path d="M0 -8Q-5 -12 -5 -9Q-4 -7.500 0 -7.500Q5 -7.500 5 -9.500Q4 -12 0 -8" fill="none" stroke="#e2503f" stroke-width="1.600"/>', redx: '<path d="M-6 -6L6 2.500M6 -6L-6 2.500" stroke="#ffd23f" stroke-width="3.400" stroke-linecap="round"/>', card: '<path d="M-5 -8L4 -9L6 2L-3 3Z" fill="#fff"/><path d="M-2 -5.500L2.500 -6" stroke="#c98d10" stroke-width="1.600"/>', shop: '<path d="M-6 -7h12l-2 4h-8zM-5 -2h10v5h-10z" fill="#fff"/>', airport: '<g transform="translate(0 -2.500) scale(1.150 .86)"><path d="M-8 1L-1.500 0L-4 -7H-1.500L3.500 -.8L7 -1.500Q9 -1.500 8.800 .2Q8.500 1.300 7 1.500L3.500 2L1 8H-1.500L-.8 2.600L-6.500 3.400Z" fill="#fff"/></g>' }; // the little picture on a square
const SQ = { plus: '#3f7fe0', minus: '#e2503f', event: '#1fb6dc', card: '#f0b52c', shop: '#8e5bd0', heli: '#f7f3e8', prize: '#f08ab0', airport: '#274a78', redx: '#b01f1f' };
const COLS = ['#e2503f', '#3f7fe0', '#2f9f5f', '#9a5bd0', '#f0862c', '#e0659a', '#1f9aa0', '#8a6a4c']; // colours players can pick
const pcol = (i) => COLS[S && S.players[i] ? S.players[i].c : i]; const pveh = (i) => (S && S.players[i] ? S.players[i].v : 'kereta');
let cam = null, camTo = null, view = { w: 0, h: 0, dpr: 1, top: 120, bottom: 150 }, dirty = true, W3 = null, fxList = [], tokens = [], raf = 0;
const redraw = () => { dirty = true; if (!raf) raf = requestAnimationFrame(frame); };

// ---------- sprites: SVG art -> bitmap, made only when first seen ----------
const SPR = new Map(); let spriteGen = 0;
const SPR_MAX = 72e6; let sprBytes = 0; // about 70 MB of pictures at most; the ones not seen for a while are dropped and drawn again when needed
const sprQ = (key) => (key.startsWith('fk_') ? 0.42 : key.startsWith('an_') ? 0.66 : key.startsWith('l_') ? 0.8 : 1);
function sprite(key, make) { // make() -> [svg, x, y, w, h]
  let s = SPR.get(key);
  if (!s) {
    const m = make(), q = Math.min(3.4, view.dpr * 1.35) * sprQ(key); s = { x: m[1], y: m[2], w: m[3], h: m[4], c: null, t: performance.now() }; SPR.set(key, s);
    PAINT.render(m, q, key === 'fest' || key === 'reef').then((c) => { s.c = c; s.b = c.width * c.height * 4; sprBytes += s.b; s.t = performance.now(); if (sprBytes > SPR_MAX) sprClean(); spriteGen++; redraw(); }).catch(() => {});
  }
  return s;
}
function sprClean() { const now = performance.now(), old = [...SPR].filter(([k, s]) => s.c && now - s.t > 12000 && !k.startsWith('vh_')).sort((a, b) => a[1].t - b[1].t); for (const [k, s] of old) { if (sprBytes < SPR_MAX * 0.7) break; sprBytes -= s.b; s.c.width = s.c.height = 0; s.c = null; SPR.delete(k); } }
function put(g, s, x, y, k = 1) { if (s.c) { s.t = performance.now(); g.drawImage(s.c, x + s.x * k, y + s.y * k, s.w * k, s.h * k); } }

// ---------- world: things that never change ----------
const rndAt = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function smoothPath(pts, k = 0.17) {
  const p = new Path2D(), n = pts.length; p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); }
  p.closePath(); return p;
}
const inside = (x, y, pts) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) r = !r; return r; };
function world() {
  if (W3) return W3;
  const B = E.BOARDS.nusantara, P = {}; for (const n of Object.values(B.nodes)) P[n.id] = [n.x * WX, n.y * WY];
  const isl = Object.entries(E.ISLANDS).map(([k, poly]) => {
    let pts = poly.map(([x, y]) => [x * WX, y * WY]);
    if (!k.startsWith('tiny')) { // wobble long straight coasts a little
      const o = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.floor(d / 95); o.push(p); for (let j = 1; j < m; j++) { const t = j / m, r = (rndAt(p[0] + j, p[1]) - 0.5) * 26; o.push([p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / d * r, p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / d * r]); } }); pts = o;
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { k, pts, path: smoothPath(pts), dry: /lombok|sumbawa|flores|sumba|timor|komodo|padar|rinca|moyo|satonda|rote|sabu|alor|lembata|adonara|tanimbar/.test(k), lush: /kalimantan|sumatra|bangka|belitung|papua|sulawesi|halmahera|seram|buru|nias|mentawai|yapen/.test(k), box: [Math.min(...xs) - 60, Math.min(...ys) - 60, Math.max(...xs) + 60, Math.max(...ys) + 60] };
  });
  const seaN = new Set(Object.keys(P).filter((id) => !B.nodes[id].air)); B.edges.forEach((e) => { if (e.mode !== 'sea') { seaN.delete(e.a); seaN.delete(e.b); } }); B.cities.forEach((c) => seaN.delete(c));
  const seg = B.edges.map((e) => ({ a: P[e.a], b: P[e.b], sea: e.mode === 'sea', air: e.mode === 'air' }));
  const landSeg = seg.filter((s) => !s.air);
  // scenery, kept away from tracks and stations
  const cell = 220, grid = {}; const put1 = (x, y, o) => { const g = (grid[Math.floor(x / cell) + ',' + Math.floor(y / cell)] = grid[Math.floor(x / cell) + ',' + Math.floor(y / cell)] || []); g.push(o); };
  landSeg.forEach((s) => { const n = Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 60); for (let i = 0; i <= n; i++) put1(s.a[0] + (s.b[0] - s.a[0]) * i / n, s.a[1] + (s.b[1] - s.a[1]) * i / n, s); });
  B.cities.forEach((c) => put1(P[c][0], P[c][1], { city: P[c] }));
  const free = (x, y, d) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid[(gx + i) + ',' + (gy + j)] || []) { if (s.city) { if (Math.hypot(x - s.city[0], (y + 26 - s.city[1])) < 46 + d) return false; continue; } const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * vx + (y - s.a[1]) * vy) / (vx * vx + vy * vy || 1))); if (Math.hypot(x - s.a[0] - vx * t, y - s.a[1] - vy * t) < d) return false; } return true; };
  // the picture of a station stands beside its sign, in the diagonal that is farthest from the tracks
  const spot = {}; B.cities.forEach((c) => { const [x, y] = P[c], near = landSeg.filter((q) => Math.min(Math.hypot(q.a[0] - x, q.a[1] - y), Math.hypot(q.b[0] - x, q.b[1] - y)) < 210);
    const cand = [[44, -20, 0], [-44, -20, 0], [46, 26, 6], [-46, 26, 6], [0, -42, 14], [58, 0, 10], [-58, 0, 10]]; let best = null, bs = -1e9;
    for (const [dx, dy, pen] of cand) { let m = 70; for (const q of near) { const vx = q.b[0] - q.a[0], vy = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x + dx - q.a[0]) * vx + (y + dy - 12 - q.a[1]) * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(x + dx - q.a[0] - vx * t, (y + dy - 12 - q.a[1] - vy * t) * 1.2)); } if (m - pen > bs) { bs = m - pen; best = [dx, dy]; } } spot[c] = best; });
  // then the picture is moved and, if it must be, made a little smaller until its foot and its body keep off the rails, the squares and the sea
  const FOOT = [[-46, -2, 1], [46, -2, 1], [0, 19, 1], [-30, 15, 1], [30, 15, 1], [-38, -34, 0.6], [38, -34, 0.6], [0, -90, 0.5], [-26, -62, 0.5], [26, -62, 0.5]], placed = [], MOVES = []; for (const k of [0.86, 0.79, 0.72]) for (const mx of [0, 9, 18]) for (const my of [0, -7, 7, -14]) MOVES.push([k, mx, my, (0.86 - k) * 9 + mx * 0.018 + Math.abs(my) * 0.02]); MOVES.sort((a, b) => a[3] - b[3]);
  const cityN = B.cities.map((o) => P[o]), allN = Object.values(P);
  B.cities.forEach((c) => { const [x, y] = P[c], [bx0, by0] = spot[c], near = landSeg.filter((q) => Math.min(q.a[0], q.b[0]) < x + 130 && Math.max(q.a[0], q.b[0]) > x - 130 && Math.min(q.a[1], q.b[1]) < y + 90 && Math.max(q.a[1], q.b[1]) > y - 140).map((q) => { const vx = q.b[0] - q.a[0], vy = q.b[1] - q.a[1]; return [q.a[0], q.a[1], vx, vy, vx * vx + vy * vy || 1]; }), nd = allN.filter((q) => Math.abs(q[0] - x) < 150 && Math.abs(q[1] - y) < 150), L0 = isl.filter((L) => x > L.box[0] - 120 && x < L.box[2] + 120 && y > L.box[1] - 120 && y < L.box[3] + 120), lb = cityN.filter((q) => Math.abs(q[0] - x) < 150 && Math.abs(q[1] - y) < 170), old = placed.filter((q) => Math.abs(q[0] - x) < 200 && Math.abs(q[1] - y) < 180); let best = [bx0, by0, 0.86], bs = 1e9;
    for (const [bx, by, pen] of [[bx0, by0, -0.3], [44, -20, 0], [-44, -20, 0], [46, 30, 0.3], [-46, 30, 0.3], [0, -42, 0.6], [62, 0, 0.5], [-62, 0, 0.5]]) for (const [k, mx, my, mp] of MOVES) { if (pen + mp >= bs) break; const X = x + bx + (bx < 0 ? -mx : mx), Y = y + by + my; let bad = pen + mp; for (const q of old) { const dx = q[0] - X, dy = (q[1] - Y) * 1.15, d2 = dx * dx + dy * dy; if (d2 < 7700) bad += 2.2 * (1 - Math.sqrt(d2) / 88); } if (bad >= bs) continue;
      for (const [i, j, w] of FOOT) { const u = X + i * k, v = Y + j * k; let hit = 0; for (const q of near) { let t = ((u - q[0]) * q[2] + (v - q[1]) * q[3]) / q[4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = u - q[0] - q[2] * t, ey = v - q[1] - q[3] * t, d2 = ex * ex + ey * ey; if (d2 < 100) hit = Math.max(hit, 1.3 - Math.sqrt(d2) * 0.06); } for (const q of nd) { const ex = u - q[0], ey = (v - q[1]) * 1.3; if (ex * ex + ey * ey < 600) hit = Math.max(hit, 1.4); } for (const q of lb) if (Math.abs(u - q[0]) < 38 && v > q[1] + 20 && v < q[1] + 44) hit = Math.max(hit, 0.7); bad += hit * w; if (bad >= bs) break; if (j > -10 && hit < 0.45 && !L0.some((L) => inside(u, v, L.pts))) bad += (0.45 - hit) * w; }
      if (bad < bs) { bs = bad; best = [X - x, Y - y, k]; } }
    spot[c] = best; placed.push([x + best[0], y + best[1]]); });
  const taken = Object.entries(spot).flatMap(([c, o]) => [[P[c][0] + o[0], P[c][1] + o[1]], [P[c][0] + o[0], P[c][1] + o[1] - 46], [P[c][0] - 26, P[c][1] + 26], [P[c][0] + 26, P[c][1] + 26]]).concat(Object.values(P)); for (const id in B.nodes) if (B.nodes[id].type === 'airport') for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) taken.push([P[id][0] + i * 36, P[id][1] + j * 40]);
  const tg = {}, tk = (x, y) => Math.floor(x / 120) + ',' + Math.floor(y / 120), take = (q) => (tg[tk(q[0], q[1])] = tg[tk(q[0], q[1])] || []).push(q); taken.forEach(take);
  const clear = (x, y, d) => { const a = Math.floor(x / 120), b = Math.floor(y / 120); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of tg[(a + i) + ',' + (b + j)] || []) if (Math.hypot(q[0] - x, (q[1] - y) * 1.25) <= d) return false; return true; };
  const water = makeWater(P, isl, B.cities, Object.keys(P).filter((id) => !B.nodes[id].air).map((id) => [P[id][0], P[id][1], B.nodes[id].type === 'city' ? 46 : 30]).concat(Object.entries(spot).map(([c, o]) => [P[c][0] + o[0], P[c][1] + o[1] - 8, 44])), landSeg);
  const decor = [];
  // the rare peoples stand with their house in the country next to their station: part of the landscape
  for (const c in E.MEET_AT) { const L0 = isl.filter((L) => inside(P[c][0], P[c][1], L.pts)), tn = L0.length && L0[0].k.startsWith('tiny'); let best = null;
    for (let ring = tn ? 34 : 66; ring < 330 && !best; ring += 8) for (let a = 0; a < 16; a++) { const q = a * 0.3927 + ring, x = P[c][0] + Math.cos(q) * ring * 1.2, y = P[c][1] + Math.sin(q) * ring + 14; if (!L0.some((L) => [[-38, 0], [38, 0], [0, 14], [0, -40]].every(([i, j]) => inside(x + i * (tn ? 0.5 : 1), y + j * (tn ? 0.5 : 1), L.pts))) || !free(x, y - 14, tn ? 20 : 40) || !clear(x, y - 14, tn ? 34 : 66) || water.wet(x, y - 6, tn ? 10 : 34) || B.cities.some((o) => Math.abs(P[o][0] - x) < (tn ? 40 : 84) && y > P[o][1] && y - (tn ? 40 : 66) < P[o][1] + 40)) continue; best = [x, y]; break; }
    if (best) { decor.push({ k: 'fg_' + E.PEOPLE[E.MEET_AT[c]].id, x: best[0], y: best[1], z: 0, s: tn ? 0.62 : 1 }); for (const [i, j] of [[0, 0], [-34, 0], [34, 0], [0, -34]]) take([best[0] + i, best[1] + j]); } }
  // local goods around every station
  B.cities.forEach((c) => { const g = Art.goodsAt[c], L0 = isl.filter((L) => inside(P[c][0], P[c][1], L.pts)); if (!g || !L0.length) return; let k = 0, tries = 0;
    const want = L0[0].k.startsWith('tiny') ? 0 : 5;
    for (let ring = 62; ring < 210 && k < want; ring += 13) for (let a = 0; a < 9 && k < want; a++) { const q = rndAt(P[c][0] + ring, a + 1) * 6.283 + a * 0.7, x = P[c][0] + Math.cos(q) * ring * 1.15, y = P[c][1] + Math.sin(q) * ring; if (++tries > 90) break;
      if (!L0.some((L) => inside(x - 24, y + 4, L.pts) && inside(x + 24, y + 4, L.pts) && inside(x, y - 26, L.pts) && inside(x, y + 14, L.pts)) || water.wet(x, y - 4, 30) || !free(x, y - 8, 27) || !clear(x, y - 6, 50)) continue; decor.push({ k: 'g_' + g[k % g.length], x, y, z: 0, s: 0.86, good: true }); take([x, y]); k++; } });
  // villages in the house style of the nearest station's region
  const REG = Object.fromEntries(NUSA_MAP.stations.map((q) => [q.id, q.region])); let vs = 0;
  for (const L of isl) { if (L.k.startsWith('tiny')) continue; for (let y = L.box[1] + 60; y < L.box[3]; y += 96) for (let x = L.box[0] + 60; x < L.box[2]; x += 104) {
    const X = x + (rndAt(x, y + 71) - 0.5) * 70, Y = y + (rndAt(y + 5, x) - 0.5) * 60; if (rndAt(X, Y) > (/kalimantan|papua/.test(L.k) ? 0.34 : 0.5) || ![[0, 0], [-58, 0], [58, 0], [0, -48], [0, 26]].every(([a, b]) => inside(X + a, Y + b, L.pts)) || water.wet(X, Y, 50) || !free(X, Y - 10, 52) || !clear(X, Y - 10, 74)) continue;
    let c = null, d = 1e9; for (const q of B.cities) { const e = Math.hypot(P[q][0] - X, P[q][1] - Y); if (e < d) { d = e; c = q; } } const k = Art.VILLAGE_AT[c] || (/カリマンタン/.test(REG[c]) && rndAt(Y, X) > 0.62 ? 'vg_melayu' : Art.VILLAGE[REG[c]]) || 'vg_java'; decor.push({ k, x: X, y: Y + 6, z: 0, s: 0.92 }); for (const [a, b] of [[0, 0], [-34, 0], [34, 0], [0, -30], [0, 22]]) take([X + a, Y + b]); vs++; } }
  // wild animals of each island in the open country
  const WILD = [[/sumatra/, 'tiger elephant rhino deer'], [/kalimantan/, 'hornbill orang croc deer hornbill'], [/sulawesi/, 'maleo buffalo tarsier deer'], [/papua/, 'birdp cassowary wallaby cassowary'], [/halmahera|seram|buru/, 'birdp deer cassowary'], [/sumba|flores|sumbawa|timor|lombok|rote/, 'horse buffalo horse deer'], [/java|jawa/, 'cow goat deer cow']];
  for (const L of isl) { const wl = WILD.find(([r]) => r.test(L.k)); if (!wl) continue; const A = wl[1].split(' '); for (let y = L.box[1] + 40; y < L.box[3]; y += 150) for (let x = L.box[0] + 40; x < L.box[2]; x += 170) {
    const X = x + (rndAt(x + 9, y) - 0.5) * 110, Y = y + (rndAt(y, x + 13) - 0.5) * 100; if (rndAt(X + 2, Y) > 0.5 || ![[0, 0], [-34, 0], [34, 0], [0, -34], [0, 18]].every(([a, b]) => inside(X + a, Y + b, L.pts)) || water.wet(X, Y - 6, 26) || !free(X, Y - 8, 34) || !clear(X, Y - 8, 52)) continue;
    const an = A[Math.floor(rndAt(Y, X + 1) * A.length)]; if (!Art._.ANIMAL[an] && !Art.goods[an]) continue; decor.push({ k: (Art._.ANIMAL[an] ? 'an_' : 'g_') + an, x: X, y: Y, z: 0, s: Art._.ANIMAL[an] ? 0.58 : 0.86 }); take([X, Y]); } }
  for (const L of isl) {
    const tn = L.k.startsWith('tiny');
    for (let y = L.box[1]; y < L.box[3]; y += 46) for (let x = L.box[0]; x < L.box[2]; x += 52) {
      const a = rndAt(x, y), b = rndAt(y, x + 7), X = x + a * 44, Y = y + b * 38, r = rndAt(x + 3, y + 5);
      if (!inside(X, Y, L.pts) || !inside(X, Y + 14, L.pts) || !inside(X - 26, Y, L.pts) || !inside(X + 26, Y, L.pts)) continue;
      let k = r < 0.52 ? 'tree' : r < 0.8 ? 'tree2' : r < 0.86 ? 'pine' : r < 0.9 ? 'rock' : null;
      if (L.dry) k = r < 0.42 ? 'tree3' : r < 0.55 ? 'tree2' : r < 0.72 ? 'palm' : r < 0.8 ? 'rock' : null;
      if (L.lush) k = r < 0.6 ? 'tree' : r < 0.86 ? 'pine' : r < 0.96 ? 'tree2' : null;
      if (r > 0.93 && !L.lush && !L.dry && free(X, Y, 62)) k = 'paddy'; else if (r > 0.965 && free(X, Y, 66)) k = rndAt(x, 9) > 0.5 ? 'mt' : 'volcano';
      if (tn) k = k && !/paddy|mt|volcano|pine|rock/.test(k) ? (r < 0.4 ? 'palm' : 'tree2') : null;
      if (k && !water.wet(X, Y - 4, k === 'paddy' || k === 'mt' || k === 'volcano' ? 52 : 15) && free(X, Y, k === 'paddy' || k === 'mt' || k === 'volcano' ? 60 : 24) && clear(X, Y, k === 'paddy' || k === 'mt' || k === 'volcano' ? 78 : 36) && rndAt(X, 3) < 0.72) decor.push({ k, x: X, y: Y, z: k === 'paddy' ? -1 : 0, s: k === 'paddy' ? 1 : 0.8 + a * 0.35 });
    }
  }
  { // the open sea: islets and reefs, away from the lanes
    const bb = Object.values(P), X0 = Math.min(...bb.map((p) => p[0])), X1 = Math.max(...bb.map((p) => p[0])), Y0 = Math.min(...bb.map((p) => p[1])), Y1 = Math.max(...bb.map((p) => p[1]));
    for (let y = Y0 - 60; y < Y1 + 100; y += 290) for (let x = X0 - 60; x < X1 + 60; x += 330) { const r = rndAt(x, y + 2); if (r > 0.62) continue; const X = x + rndAt(y, x) * 260, Y = y + rndAt(x + 1, y) * 220; if (!free(X, Y, 74) || !clear(X, Y, 80) || isl.some((L) => X > L.box[0] - 70 && X < L.box[2] + 70 && Y > L.box[1] - 60 && Y < L.box[3] + 60 && [[-110, 0], [110, 0], [0, -90], [0, 90], [0, 0], [-80, 60], [80, -60], [80, 60], [-80, -60]].some(([a, b]) => inside(X + a, Y + b, L.pts)))) continue; decor.push({ k: r < 0.13 ? 'islet1' : r < 0.22 ? 'islet2' : r < 0.29 ? 'islet3' : 'reef', x: X, y: Y, z: -1, s: 0.85 + r * 0.7 }); }
  }
  const b = Object.values(P), all = [Math.min(...b.map((p) => p[0])) - 160, Math.min(...b.map((p) => p[1])) - 160, Math.max(...b.map((p) => p[0])) + 160, Math.max(...b.map((p) => p[1])) + 200];
  const ports = Object.keys(B.nodes).filter((id) => B.nodes[id].type === 'airport').map((id) => { const l = B.adj[id].find((x) => !B.nodes[x].air), dx = P[l][0] - P[id][0], dy = P[l][1] - P[id][1]; return { id, x: P[id][0], y: P[id][1], side: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd' }; });
  if (!window.__rawMap) { // nothing stands on a sign, a square, the rails or another picture
    for (const q of TIDY.s.split(';')) { const [c, x, y, k] = q.split(','); if (spot[c]) spot[c] = [+x, +y, +k]; }
    const T = {}; for (const q of TIDY.d.split(';')) { const [x, y, a, b] = q.split(','); T[x + ',' + y] = a ? [+a, +b] : 0; }
    for (let i = decor.length - 1; i >= 0; i--) { const d = decor[i], t = d.z < 0 ? undefined : T[Math.round(d.x) + ',' + Math.round(d.y)]; if (t === 0) decor.splice(i, 1); else if (t) { d.x = Math.round(d.x) + t[0]; d.y = Math.round(d.y) + t[1]; } }
  }
  return (W3 = { ports, B, P, seaN, spot, isl, seg, decor, all, water });
}
// a small group of a rare people with their house, drawn as one picture
const FG_HOUSE = { mentawai: 'uma', nias: 'nias', gayo: 'rumoh', sumba: 'sumba', iban: 'betang', kenyah: 'betang', meratus: 'betang', lundayeh: 'betang', toraja: 'tongkonan', halmahera: 'sasadu', arfak: 'arfak', dani: 'honai', mee: 'honai', ngalum: 'honai', atoni: 'ume', korowai: 'treehouse' };
function folkGroup(id) {
  const G0 = E.PEOPLE.find((g) => g.id === id), { G, E: El } = Art._, h = FG_HOUSE[id], f = (w, x, y, k) => El(x + 2, y + 1, 11 * k / 0.3, 3.6 * k / 0.3, '#1f4d3a', 0, 0.25) + G(x, y, k, Art.folk(G0.lk, w));
  return [(h && Art.houses[h] ? G(4, -10, h === 'honai' ? 0.72 : 0.62, Art.houses[h](1)) : G(6, -8, 0.92, Art.goods[id === 'manggarai' ? 'cone' : 'hut']())) + f(1, 22, 6, 0.29) + f(0, -14, 9, 0.31) + G(5, 12, 0.36, Art.propArt(G0.lk[7])), -62, -80, 124, 100];
}
// an airport on made ground in the sea: apron, runway, terminal, tower, parked planes. side = where the land is
function airportPic(side) {
  const { P, L, E, R1, box, cyl, G } = Art._, pl = (x, y, k, r) => Art._.plane(x, y, k, r || 0), rect = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const brg = { l: rect(-150, -22, 92, 44, 4, '#c9ced2'), r: rect(58, -22, 92, 44, 4, '#c9ced2'), u: rect(-26, -130, 52, 90, 4, '#c9ced2'), d: rect(-26, 40, 52, 90, 4, '#c9ced2') }[side];
  const run = side === 'd' ? -58 : 34; // the runway lies on the side of the sea
  return [`<g opacity=".25" transform="translate(6 12)">${rect(-106, -74, 212, 148, 16, '#0d4a5a')}</g>` + brg + rect(-104, -64, 208, 140, 14, '#8f9aa1') + rect(-104, -74, 208, 142, 14, '#d3d8db') + rect(-98, -69, 196, 131, 10, '#c3cacd')
    + rect(-96, run, 192, 25, 4, '#6b757c') + L(`M-88 ${run + 12.5}H88`, '#fff', 2.4).replace('/>', ' stroke-dasharray="13 9"/>') + [0, 1, 2, 3].map((i) => rect(-94, run + 3.5 + i * 5, 9, 2.6, 0, '#fff') + rect(85, run + 3.5 + i * 5, 9, 2.6, 0, '#fff')).join('')
    + [-90, -60, -30, 0, 30, 60, 90].map((x) => `<circle cx="${x}" cy="${run - 2}" r="1.700" fill="#ffe27a"/>`).join('')
    + G(-62, side === 'd' ? 38 : -28, 0.94, box(-24, -13, 0, 46, 24, 12, '#eef4f8', [6, 1, '#6f9ccc']) + P('M-32 -20Q0 -44 34 -14L30 -8Q0 -34 -30 -14Z', '#4a8fe0'))
    + G(-18, side === 'd' ? 44 : -40, 0.8, cyl(0, 0, 0, 5, 30, '#f5f1ea') + cyl(0, 0, 30, 8, 8, '#5b8fc7') + cyl(0, 0, 38, 8.500, 3, '#ef6a55'))
    + pl(56, side === 'd' ? 44 : -40, 0.62) + pl(74, side === 'd' ? 18 : -10, 0.5), -154, -134, 308, 268];
}
const wpos = (id) => world().P[id];

// ---------- camera ----------
const zMin = () => Math.min(view.w / (world().all[2] - world().all[0]), 0.3) * 0.98;
function clampCam(c) { const a = world().all; c.z = Math.min(2.2, Math.max(zMin(), c.z)); c.x = Math.min(a[2], Math.max(a[0], c.x)); c.y = Math.min(a[3], Math.max(a[1], c.y)); return c; }
const offY = () => (view.bottom - view.top) / 2; // the panels cover top and bottom: aim at the middle of what is left
function moveCam(to, ms = 420) { if (!cam || reduced() || !ms) { cam = clampCam({ ...to }); camTo = null; return redraw(); } camTo = { from: { ...cam }, to: clampCam({ ...to }), t0: performance.now(), ms }; redraw(); }
const zNormal = () => (view.w > 900 ? 1.15 : 1);
function follow(pos, soft, up) { if (!S) return; const p = wpos(pos); if (!p) return; const z = cam && cam.z > 0.62 ? cam.z : zNormal(); moveCam({ x: p[0], y: p[1] - 24 + (offY() + (up || 0)) / z, z }, soft ? 260 : 420); }
function fitAll() { const a = world().all; moveCam({ x: (a[0] + a[2]) / 2, y: (a[1] + a[3]) / 2, z: zMin() }); }
function fitTwo(p, q, lo = 0) { const w = Math.abs(p[0] - q[0]) + 180, h = Math.abs(p[1] - q[1]) + 240, z = Math.max(lo, Math.min(1.1, view.w / w, (view.h - view.top - view.bottom) / h)); moveCam({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 + offY() / z, z }); }
const toWorld = (px, py) => [cam.x + (px - view.w / 2) / cam.z, cam.y + (py - view.h / 2) / cam.z];
const toScreen = (x, y) => [(x - cam.x) * cam.z + view.w / 2, (y - cam.y) * cam.z + view.h / 2];
function resize() { const r = cv.getBoundingClientRect(); view.w = r.width; view.h = r.height; view.dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(r.width * view.dpr); cv.height = Math.round(r.height * view.dpr); redraw(); }
new ResizeObserver(resize).observe(cv);

// ---------- gestures: drag, pinch, wheel, tap ----------
const ptr = new Map(); let g0 = null, movedPx = 0, lastTouch = -1e9;
const noTouch = () => typeof watching === 'function' && watching();
cv.addEventListener('pointerdown', (e) => { if (noTouch()) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); movedPx = 0; camTo = null; lastTouch = performance.now(); startG(); });
function startG() { const v = [...ptr.values()]; g0 = cam && v.length ? { cam: { ...cam }, a: [...v[0]], b: v[1] && [...v[1]] } : null; }
cv.addEventListener('pointermove', (e) => { if (!ptr.has(e.pointerId) || !g0) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); const v = [...ptr.values()];
  if (v.length >= 2 && g0.b) { const d0 = Math.hypot(g0.a[0] - g0.b[0], g0.a[1] - g0.b[1]), d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), z = Math.min(2.2, Math.max(zMin(), g0.cam.z * d / Math.max(20, d0))), mx = (g0.a[0] + g0.b[0]) / 2, my = (g0.a[1] + g0.b[1]) / 2, wx = g0.cam.x + (mx - view.w / 2) / g0.cam.z, wy = g0.cam.y + (my - view.h / 2) / g0.cam.z, nx = (v[0][0] + v[1][0]) / 2, ny = (v[0][1] + v[1][1]) / 2; cam = clampCam({ x: wx - (nx - view.w / 2) / z, y: wy - (ny - view.h / 2) / z, z }); movedPx = 99; return redraw(); }
  const dx = v[0][0] - g0.a[0], dy = v[0][1] - g0.a[1]; movedPx = Math.max(movedPx, Math.hypot(dx, dy)); if (movedPx > 7) { cam = clampCam({ x: g0.cam.x - dx / g0.cam.z, y: g0.cam.y - dy / g0.cam.z, z: g0.cam.z }); redraw(); } });
const ptrEnd = (e) => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && movedPx <= 7 && e.type === 'pointerup' && cam && (flying() || redRun)) skipFlight(); else if (had && !ptr.size && movedPx <= 7 && e.type === 'pointerup' && cam) onTap(e.clientX - cv.getBoundingClientRect().left, e.clientY - cv.getBoundingClientRect().top); startG(); if (movedPx > 7 && !ptr.size && cam && S && typeof uiSend === 'function' && ON && canAct()) uiSend({ k: 'cam', x: Math.round(cam.x), y: Math.round(cam.y), z: Math.round(cam.z * 1000) / 1000 }); };
cv.addEventListener('pointerup', ptrEnd); cv.addEventListener('pointercancel', ptrEnd);
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!cam || noTouch()) return; camTo = null; const [wx, wy] = toWorld(e.clientX, e.clientY), z = Math.min(2.2, Math.max(zMin(), cam.z * (e.deltaY > 0 ? 1 / 1.13 : 1.13))); cam = clampCam({ x: wx - (e.clientX - view.w / 2) / z, y: wy - (e.clientY - view.h / 2) / z, z }); redraw(); }, { passive: false });
function nodeAt(px, py) { const [x, y] = toWorld(px, py); let best = null, bd = 30 / Math.max(0.5, cam.z) + 12; for (const [id, p] of Object.entries(world().P)) { const city = E.CITY[id], d = Math.min(Math.hypot(p[0] - x, p[1] - y), city ? Math.hypot(p[0] - x, p[1] - 28 - y) : 1e9); if (d < bd) { bd = d; best = id; } } return best; }

// ---------- drawing ----------
const seaCol = () => (S && E.isRainy(S.month) ? ['#3a9aa8', '#6fc9cc', '#7cc3c8'] : ['#3fa9b8', '#79d3d3', '#8adada']);
function landCol(L) { const rainy = S && E.isRainy(S.month); return L.dry ? (rainy ? '#a9c96a' : '#cfc56e') : L.lush ? (rainy ? '#6fb863' : '#7cc168') : rainy ? '#7cc66a' : '#9bd070'; }
function label(g, x, y, t, bg, fg, k = 1, fs = 13) { g.font = `800 ${fs * k}px "M PLUS Rounded 1c",sans-serif`; const w = g.measureText(t).width + 14 * k, h = (fs + 7) * k; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 0.5 * k); return w; }
function frame() {
  const now = performance.now(); // not the frame's own time: after a hidden tab it can be older than the start of a movement
  raf = 0; let more = false;
  if (camTo) { const p = Math.max(0, Math.min(1, (now - camTo.t0) / camTo.ms)), e = 1 - (1 - p) ** 3, a = camTo.from, b = camTo.to; cam = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z * (b.z / a.z) ** e }; if (p < 1) more = true; else camTo = null; dirty = true; }
  for (const t of tokens) if (t.cine) { if (stepFlight(t, now)) { Object.assign(t, { x: t.tx, y: t.ty, alt: 0, tilt: 0, spin: 0, fly: null, cine: null, far: 0 }); delete t.t0; } else more = true; dirty = true; } else if (t.t0 !== undefined) { const p = Math.min(1, (now - t.t0) / t.ms); t.x = t.fx + (t.tx - t.fx) * p; t.y = t.fy + (t.ty - t.fy) * p; t.hop = Math.sin(p * Math.PI) * (t.fly ? 46 : t.far ? 26 : 3); if (p >= 1) t.fly = null; if (p < 1) more = true; else delete t.t0; dirty = true; }
  fxList = fxList.filter((f) => now - f.t0 < f.ms); if (fxList.length) { more = true; dirty = true; }
  if (S && !$('game').hidden && !reduced() && document.visibilityState === 'visible') { more = true; dirty = true; } // gentle idle motion (ring, tuyul, boats)
  if (dirty && cam && view.w) { dirty = false; const c0 = performance.now(); draw(now); cost = cost * 0.9 + (performance.now() - c0) * 0.1; }
  if (more && !raf) { if (camTo || redRun || fxList.length || (typeof bursts !== 'undefined' && bursts.length) || tokens.some((t) => t.t0 !== undefined) || ptr.size) raf = requestAnimationFrame(frame); else setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, !$('modal').hidden ? 160 : cost < 7 ? 34 : cost < 14 ? 50 : 80); }
}
let cost = 5; // how long one picture takes (ms): slow phones get fewer pictures while nothing moves
const PATS = {}; const pat = (k) => (PATS[k] = PATS[k] || cx2.createPattern(PAINT.tile(k), 'repeat'));
// everything that stands still is drawn once into a picture a little larger than the screen; moving the map only moves that picture
const sqSprite = (ty) => sprite('sq_' + ty, () => { const f = Art.sh, c = SQ[ty]; return [`<ellipse cx="5" cy="9" rx="19" ry="12" fill="#1f4d3a" opacity=".22"/><path d="M-18 -2v7a18 12 0 0 0 36 0v-7z" fill="${f(c, 0.68)}"/><ellipse cx="0" cy="-2" rx="18" ry="12" fill="${c}"/><ellipse cx="0" cy="-2.6" rx="13" ry="8" fill="none" stroke="${f(c, 1.45)}" stroke-width="2.4"/>` + (SQ_MARK[ty] || ''), -22, -18, 48, 42]; });
function paintStill(g, c, W, H, k, cut) { // cut = only this part of the picture (px)
  const w = world(), z = c.z, far = z < 0.5, sc = seaCol();
  const [ux, uy, uw, uh] = cut || [0, 0, W, H], x0 = c.x + (ux - W / 2) / z, y0 = c.y + (uy - H / 2) / z, x1 = x0 + uw / z, y1 = y0 + uh / z, see = (x, y, m = 90) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m + 60;
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = sc[0]; g.fillRect(0, 0, W, H);
  g.setTransform(k * z, 0, 0, k * z, (W / 2 - c.x * z) * k, (H / 2 - c.y * z) * k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (!far) { g.fillStyle = pat('sea'); g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  const isl = w.isl.filter((L) => L.box[2] > x0 && L.box[0] < x1 && L.box[3] > y0 && L.box[1] < y1), seg = w.seg.filter((s) => Math.max(s.a[0], s.b[0]) > x0 - 30 && Math.min(s.a[0], s.b[0]) < x1 + 30 && Math.max(s.a[1], s.b[1]) > y0 - 30 && Math.min(s.a[1], s.b[1]) < y1 + 30);
  const line = (list, dy = 0) => { g.beginPath(); for (const s of list) { g.moveTo(s.a[0], s.a[1] + dy); g.lineTo(s.b[0], s.b[1] + dy); } g.stroke(); };
  const sea = seg.filter((s) => s.sea), land = seg.filter((s) => !s.sea && !s.air), air = seg.filter((s) => s.air), dkey = (k) => () => (k.startsWith('fg_') ? folkGroup(k.slice(3)) : k.startsWith('an_') ? [Art._.ANIMAL[k.slice(3)](), -56, -78, 112, 92] : k.startsWith('g_') ? [Art.goodsNew.has(k.slice(2)) ? Art._.G(0, 0, 0.8, Art.goods[k.slice(2)]()) : Art.goods[k.slice(2)](), -40, -58, 80, 72] : Art.decor[k]);
  g.save(); g.translate(0, 8); if (!far) { g.strokeStyle = 'rgba(150,232,225,.22)'; g.lineWidth = 74; for (const L of isl) g.stroke(L.path); g.strokeStyle = 'rgba(150,232,225,.35)'; g.lineWidth = 48; for (const L of isl) g.stroke(L.path); } g.strokeStyle = sc[1]; g.lineWidth = 26; for (const L of isl) g.stroke(L.path);
  if (!far) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; g.setLineDash([26, 14, 8, 18]); g.lineDashOffset = 0; g.save(); g.translate(0, 9); for (const L of isl) { g.lineWidth = 25; g.strokeStyle = 'rgba(255,255,255,.16)'; g.stroke(L.path); } g.restore(); g.setLineDash([]); } g.restore();
  g.strokeStyle = '#eafcfb'; g.lineWidth = far ? Math.max(7, 0.7 / z) : 5; g.setLineDash([0.1, far ? Math.max(18, 2.2 / z) : 12]); line(sea); g.setLineDash([]);
  if (!far) for (const [dy, c] of [[13, '#a9774e'], [9, '#b98659'], [5, '#cd9b6d']]) { g.fillStyle = c; g.save(); g.translate(0, dy); for (const L of isl) g.fill(L.path); g.restore(); }
  for (const L of isl) { g.fillStyle = landCol(L); g.fill(L.path); if (!far) { g.fillStyle = pat('grass'); g.fill(L.path); } }
  if (!far) { g.save(); for (const [lw, c] of [[34, 'rgba(255,240,170,.16)'], [20, 'rgba(255,236,170,.35)']]) { g.strokeStyle = c; g.lineWidth = lw; for (const L of isl) { g.save(); g.clip(L.path); g.stroke(L.path); g.restore(); } } g.restore(); }
  g.strokeStyle = '#d9b87a'; g.lineWidth = 11; for (const L of isl) g.stroke(L.path); g.strokeStyle = '#f6e2b0'; g.lineWidth = 8; for (const L of isl) g.stroke(L.path);
  paintWater(g, w.water, [x0, y0, x1, y1], z, sc);
  if (!far) for (const a of w.ports) if (see(a.x, a.y, 170)) put(g, sprite('airport_' + a.side, () => airportPic(a.side)), a.x, a.y);
  // piers: the sea route crossing the beach
  if (!far) { g.strokeStyle = '#f3dca6'; g.lineWidth = 8; for (const L of isl) { g.save(); g.clip(L.path); line(sea); g.restore(); } }
  if (!far) for (const d of w.decor) if (d.z < 0 && see(d.x, d.y)) put(g, sprite(d.k, dkey(d.k)), d.x, d.y, d.s);
  if (far) { const w2 = z < 0.1 ? Math.max(24, 1.6 / z) : 14; for (const L of isl) { g.save(); g.clip(L.path); g.strokeStyle = '#c79a55'; g.lineWidth = w2 + Math.max(5, 0.5 / z); line(sea); g.strokeStyle = '#ffeec2'; g.lineWidth = w2; line(sea); g.restore(); } } // the same piers on the small map: the routes stay joined
  if (far) { g.strokeStyle = '#fff6e2'; g.lineWidth = z < 0.1 ? Math.max(26, 1.7 / z) : 15; line(land); g.strokeStyle = '#a5764e'; g.lineWidth = z < 0.1 ? Math.max(10, 0.6 / z) : 6; line(land); }
  else {
    paintBridges(g, w.water, [x0, y0, x1, y1]);
    g.strokeStyle = 'rgba(31,77,58,.2)'; g.lineWidth = 17; line(land, 7); g.strokeStyle = '#a58d73'; g.lineWidth = 16; line(land, 4); g.strokeStyle = '#e4d5bf'; line(land);
    g.lineCap = 'butt'; g.strokeStyle = '#a5764e'; g.lineWidth = 11; g.setLineDash([3.5, 5.5]); line(land); g.setLineDash([]);
    g.strokeStyle = '#66747c'; g.lineWidth = 1.9; g.beginPath(); for (const s of land) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = Math.hypot(dx, dy), nx = -dy / l * 3.3, ny = dx / l * 3.3; for (const q of [1, -1]) { g.moveTo(s.a[0] + nx * q, s.a[1] + ny * q - 1); g.lineTo(s.b[0] + nx * q, s.b[1] + ny * q - 1); } } g.stroke(); g.lineCap = 'round';
  }
  const drawAir = () => { if (!air.length) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; if (!far) { g.strokeStyle = 'rgba(10,60,80,.14)'; g.lineWidth = 9; line(air, 22); } g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = far ? 22 : 24; line(air); g.strokeStyle = '#fff6d2'; g.lineWidth = far ? Math.max(8, 1.1 / z) : 7; g.setLineDash([0.1, far ? Math.max(22, 3 / z) : 17]); line(air); if (!far) { g.strokeStyle = '#e2862c'; g.lineWidth = 3.4; line(air); } g.setLineDash([]); g.restore(); };
  // squares
  const nodes = w.B.nodes, vfar = z < 0.1;
  drawAir();
  if (z > 0.045) for (const id in nodes) { const n = nodes[id]; if (n.type === 'city' || (vfar && n.type !== 'heli' && n.type !== 'airport')) continue; const p = w.P[id]; if (!see(p[0], p[1], 30)) continue; const rx = S && E.isRedX(S, id) && !(redRun && redRun.ids.has(id)), ty = rx ? 'redx' : n.type, c = SQ[ty], [x, y] = p, big = ty === 'shop' ? 1.2 : ty === 'heli' ? 1.6 : ty === 'prize' ? 1.3 : ty === 'airport' ? 1.35 : 1;
    if (n.air) { g.fillStyle = 'rgba(255,255,255,.95)'; const q = far ? 1.3 : 1; for (const [a, b, e] of [[-22, 6, 13], [-8, -4, 16], [10, -3, 15], [23, 6, 12], [0, 9, 18]]) { g.beginPath(); g.ellipse(x + a * q, y + b * q, e * q, e * 0.72 * q, 0, 0, 7); g.fill(); } }
    if (far) { const k2 = ty === 'heli' || ty === 'airport' ? Math.max(1.3, 0.5 / z) : 1; put(g, sprite('sf_' + ty, () => [`<ellipse rx="25" ry="21" fill="#fff"/><ellipse rx="${ty === 'heli' ? 22 : 19}" ry="${ty === 'heli' ? 18 : 15.5}" fill="${ty === 'heli' ? '#1f7a4a' : c}"/>` + (ty === 'heli' ? '<path d="M-7 -9V9M7 -9V9M-7 0H7" stroke="#ffe27a" stroke-width="5" fill="none" stroke-linecap="round"/>' : ['event', 'shop', 'prize', 'airport', 'redx'].includes(ty) ? `<g transform="translate(0 3.4) scale(1.5)">${SQ_MARK[ty]}</g>` : ''), -26, -22, 52, 44]), x, y, k2); continue; }
    put(g, sqSprite(ty), x, y, big);
  }
  // standing things, back to front
  const items = [];
  if (!far) for (const d of w.decor) if (d.z === 0 && see(d.x, d.y) && !FESTBOX.hides(d.x, d.y)) items.push([d.y, 0, d]);
  for (const id of w.B.cities) { const p = w.P[id]; if (see(p[0], p[1])) items.push([p[1], 1, id]); }
  if (S) for (const id in E.goats(S)) items.push([w.P[id][1] + 10, 3, id]);
  items.sort((a, b) => a[0] - b[0]);
  for (const [, kind, o] of items) {
    if (kind === 0) { put(g, sprite(o.k, dkey(o.k)), o.x, o.y, o.s); continue; }
    if (kind === 1) {
      const [x, y] = w.P[o], dest = S && o === S.dest, own = S && E.isMonopoly(S, o) ? S.players[E.owner(S, o + ':0')] : null, col = own ? pcol(S.players.indexOf(own)) : null;
      if (far) { const r = dest ? Math.max(34, 4 / z) : Math.max(24, 1.35 / z); g.fillStyle = dest ? '#e2503f' : '#22413c'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = col || (dest ? '#ffe27a' : '#fffdf8'); g.beginPath(); g.ellipse(x, y, r * 0.7, r * 0.55, 0, 0, 7); g.fill(); if (z > 0.3) put(g, sprite('st_' + o, () => [Art.station(o), -60, -100, 122, 124]), x, y - 6, 0.8); }
      else {
        const sp = w.spot[o], town = () => { if (FESTBOX.on(o) && FESTBOX.at(o).own) return; FESTA.back(g, o, x + sp[0], y + sp[1]); put(g, sprite('st_' + o, () => [Art.station(o), -60, -100, 122, 124]), x + sp[0], y + sp[1], sp[2] || 0.86); FESTA.front(g, o, x + sp[0], y + sp[1]); }; if (sp[1] < 10) town();
        g.fillStyle = 'rgba(31,77,58,.2)'; g.beginPath(); g.ellipse(x + 4, y + 9, 27, 15, 0, 0, 7); g.fill();
        g.fillStyle = col ? Art.sh(col, 0.7) : dest ? '#8f2417' : '#0f3f66'; g.beginPath(); g.roundRect(x - 25, y - 13, 50, 31, 12); g.fill();
        g.fillStyle = col || (dest ? '#e2503f' : '#1f6fa8'); g.beginPath(); g.roundRect(x - 25, y - 16, 50, 28, 12); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.roundRect(x - 21, y - 12.5, 42, 21, 8.5); g.stroke();
        put(g, sprite('sign', () => ['<path d="M-11 6V-3L0 -10L11 -3V6Z" fill="#fff"/><path d="M-3.500 6V0H3.500V6Z" fill="#1f6fa8"/><path d="M-13 -2.500L0 -11L13 -2.500" fill="none" stroke="#ffe27a" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>', -16, -14, 32, 24]), x, y - 1.5, 0.92);
        if (sp[1] >= 10) town();
      }
      continue;
    }
    if (kind === 3) { put(g, sprite('goat', () => [Art.goat(), -26, -42, 72, 50]), w.P[o][0], w.P[o][1] + 2, far ? 2 : 1); continue; }
  }
  if (z < 0.24) ISL_NAMES.forEach(([k, ja, id, dy, lv]) => { if (z < 0.035 ? !lv : lv === 2) return; const L = w.isl.find((q) => q.k === k); if (L) label(g, (L.box[0] + L.box[2]) / 2, dy < 0 ? L.box[1] + 60 - 10 / z : L.box[3] - 60 + 10 / z, lang === 'id' ? id : ja, 'rgba(255,253,248,.92)', '#22413c', 0.82 / z); });
}
const still = { c: null, z: 0, x: 0, y: 0, W: 0, H: 0, k: 1, key: '', gen: -1, t: 0 };
function stillKey() { if (!S) return ''; let o = ''; for (const id in S.owners) o += id + S.owners[id]; return [lang, E.isRainy(S.month), [1, 2, 8, 12].includes(S.month) ? S.month : 0, (S.festNow || []).join(), S.dest, o, redRun ? 'run' : Object.keys((E.r2(S) ? (S.redP || [])[S.cur] : S.redSq) || {}).filter((id) => E.isRedX(S, id)).join(), Object.keys(E.goats(S)).join(), S.players.map((p) => p.c).join()].join('|'); }
function ensureStill(now) {
  const s = still, vw = view.w / cam.z, vh = view.h / cam.z, key = stillKey(), aim = camTo ? camTo.to : cam;
  const covers = s.c && s.k0 === view.dpr && s.x - s.W / 2 / s.z <= cam.x - vw / 2 + 0.5 && s.x + s.W / 2 / s.z >= cam.x + vw / 2 - 0.5 && s.y - s.H / 2 / s.z <= cam.y - vh / 2 + 0.5 && s.y + s.H / 2 / s.z >= cam.y + vh / 2 - 0.5;
  const busyCam = camTo || ptr.size > 1, sharp = s.z === cam.z, since = now - s.t;
  if (covers && s.key === key && (sharp || busyCam) && (s.gen === spriteGen || since < 260 || (busyCam && since < 700))) return;
  if (!covers && s.c && s.key === key && camTo && camTo.from.z !== camTo.to.z && since < 110) return; // zooming: a few pictures are enough
  let m = 0.3; const k = Math.min(2.25, view.dpr), same = !camTo || Math.abs(camTo.to.z - cam.z) < 1e-6, area = (q) => view.w * view.h * (1 + 2 * q) ** 2 * k * k; while (m > 0.08 && area(m) > 9e6) m -= 0.05;
  const W = Math.ceil(view.w * (1 + 2 * m)), H = Math.ceil(view.h * (1 + 2 * m)), cw = Math.round(W * k), ch = Math.round(H * k);
  const lim = (v, a, r) => Math.min(a + r, Math.max(a - r, v)), rx = view.w * m / cam.z * 0.96, ry = view.h * m / cam.z * 0.96; // look ahead in the direction of travel
  let nx = same ? lim(aim.x, cam.x, rx) : cam.x, ny = same ? lim(aim.y, cam.y, ry) : cam.y;
  const back = s.b || (s.b = document.createElement('canvas')); if (back.width !== cw || back.height !== ch) { back.width = cw; back.height = ch; }
  const g = back.getContext('2d', { alpha: false }), u = cam.z * k; let done = false;
  if (s.c && s.key === key && s.z === cam.z && s.gen === spriteGen && s.W === W && s.H === H && s.k0 === view.dpr) { // same picture, moved: keep what is still visible, draw only the new edge
    const px = Math.round((nx - s.x) * u), py = Math.round((ny - s.y) * u); nx = s.x + px / u; ny = s.y + py / u;
    if (Math.abs(px) < cw && Math.abs(py) < ch) {
      const c = { x: nx, y: ny, z: cam.z }, strip = (x, y, w, h) => { if (w < 1 || h < 1) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(x, y, w, h); g.clip(); paintStill(g, c, W, H, k, [x / k, y / k, w / k, h / k]); g.restore(); };
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s.c, -px, -py); if (px) strip(px > 0 ? cw - px : 0, 0, Math.abs(px), ch); if (py) strip(px < 0 ? -px : 0, py > 0 ? ch - py : 0, cw - Math.abs(px), Math.abs(py)); done = true;
    }
  }
  const front = s.c; Object.assign(s, { b: front || null, c: back, x: nx, y: ny, z: cam.z, W, H, k: k, k0: view.dpr, key, gen: spriteGen, t: now });
  if (!done) paintStill(g, s, W, H, k);
}
const seaAt = new Map(); // little waves, only where there is water
function waveAt(x, y, s) { const id = x * 1e5 + y; let v = seaAt.get(id); if (v === undefined) { const r = rndAt(x, y); v = null; if (r < 0.45) { const X = x + r * 90, Y = y + rndAt(y, x) * 50; if (!world().isl.some((L) => X > L.box[0] - 20 && X < L.box[2] + 20 && Y > L.box[1] - 20 && Y < L.box[3] + 20 && [[-34, 0], [40, 0], [0, -34], [0, 34], [0, 0]].some(([a, b]) => inside(X + a, Y + b, L.pts)))) v = [X, Y, 10 + r * 26]; } seaAt.set(id, v); } return v; }
function draw(now) {
  ensureStill(now);
  const g = cx2, w = world(), z = cam.z, k = view.dpr, far = z < 0.5, sc = seaCol(), nodes = w.B.nodes, hot = mapHints();
  const x0 = cam.x - view.w / 2 / z, y0 = cam.y - view.h / 2 / z, x1 = x0 + view.w / z, y1 = y0 + view.h / z, see = (x, y, m = 90) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m + 60;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = sc[0]; const q = z / still.z, dx = (view.w / 2 - (cam.x - still.x) * z - still.W * q / 2) * k, dy0 = (view.h / 2 - (cam.y - still.y) * z - still.H * q / 2) * k; if (q !== 1) g.fillRect(0, 0, cv.width, cv.height);
  const sk = k / still.k; if (q * sk === 1) g.drawImage(still.c, Math.round(dx), Math.round(dy0)); else g.drawImage(still.c, dx, dy0, still.c.width * q * sk, still.c.height * q * sk);
  g.setTransform(k * z, 0, 0, k * z, (view.w / 2 - cam.x * z) * k, (view.h / 2 - cam.y * z) * k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (!far) { g.strokeStyle = sc[2]; g.lineWidth = 2.2; g.beginPath(); const s = 64, sh = reduced() ? 0 : Math.sin(now / 1600) * 5; for (let y = Math.floor(y0 / s) * s; y < y1; y += s) for (let x = Math.floor(x0 / s) * s; x < x1; x += s) { const v = waveAt(x, y, s); if (v) { g.moveTo(v[0] + sh, v[1]); g.lineTo(v[0] + v[2] + sh, v[1]); } } g.stroke(); }
  if (hot.path && hot.path.length > 1) { g.strokeStyle = 'rgba(255,226,122,.9)'; g.lineWidth = Math.max(8, 5 / z); g.beginPath(); hot.path.forEach((id, i) => { const p = w.P[id]; i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke(); }
  const V = [x0, y0, x1, y1]; if (!far) { lifeUnder(g, now, V); lifeSeason(g, now, V); FESTBOX.draw(g, now, see); }
  const pulse = reduced() ? 0.5 : (Math.sin(now / 190) + 1) / 2;
  const rk = Math.max(1, 0.5 / z); // rings keep their size on the screen
  for (const id of hot.ring || []) { const p = w.P[id], c = nodes[id].type === 'city', q = far ? rk : 1, rx = (c ? 40 : 24) * (far ? 0.86 : 1) * q, ry = (c ? 24 : 16) * (far ? 1.16 : 1) * q; if (z < 0.2) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(p[0], p[1], 15 * q, 12.5 * q, 0, 0, 7); g.fill(); g.fillStyle = c ? (id === S.dest ? '#e2503f' : '#1f6fa8') : SQ[E.isRedX(S, id) ? 'redx' : nodes[id].type]; if (nodes[id].type === 'heli') g.fillStyle = '#1f7a4a'; g.beginPath(); g.ellipse(p[0], p[1], 11.5 * q, 9.4 * q, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(90,50,0,.45)'; g.lineWidth = (far ? 7.5 : 7) * q; g.beginPath(); g.ellipse(p[0], p[1], rx + pulse * 4 * q, ry + pulse * 3 * q, 0, 0, 7); g.stroke(); g.strokeStyle = `rgba(255,${206 + pulse * 40 | 0},50,${0.8 + pulse * 0.2})`; g.lineWidth = (far ? 5 : 5) * q; g.stroke(); }
  if (hot.pick) { const p = w.P[hot.pick], b = reduced() ? 0 : Math.abs(Math.sin(now / 260)) * 9, u = far ? Math.max(1.8, 0.9 / z) : 1; g.save(); g.translate(p[0], p[1] - (nodes[hot.pick].type === 'city' ? 34 : 24) * u - b); g.scale(u, u); g.fillStyle = 'rgba(20,50,50,.25)'; g.beginPath(); g.moveTo(-13, -21); g.lineTo(17, -21); g.lineTo(2, 3); g.fill(); g.fillStyle = '#e2503f'; g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-15, -24); g.lineTo(15, -24); g.lineTo(0, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  tokens.map((_, i) => i).sort((a, b) => tokens[a].y - tokens[b].y).forEach((o) => {
    const t = tokens[o], cur = S && o === S.cur, s = far ? Math.max(2.1, 0.62 / z) : 1;
    if (cur && S.phase !== 'over') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3 * s; g.beginPath(); g.ellipse(t.x, t.y + 14, (30 + pulse * 4) * s, (13 + pulse * 2) * s, 0, 0, 7); g.stroke(); }
    drawVeh(g, t, o, now, s, cur, far);
    if (S && S.players[o] && S.players[o].slow) put(g, sprite('snail', () => [Art.prop.snail(), -36, -62, 72, 78]), t.x - 36 * s, t.y + 18, 0.62 * s);
    if (S && S.tuyul.holder === o && !redRun) { const lv = S.tuyul.level; TUY.mini(g, lv, t.x + (lv === 4 ? 62 : lv === 2 ? 58 : 50) * s, t.y + 18, s, reduced() ? 0.4 : now / 1000); }
    });
  if (redRun) drawRedRun(g, now);
  if (!far) lifeOver(g, now, V);
  // names on top
  if (!far || z > 0.24) for (const id of w.B.cities) { const [x, y] = w.P[id], dest = S && id === S.dest; if (!see(x, y)) continue;
    const small = far && !dest && !BIG.has(id); if (small) continue; const occ = tokens.some((t) => t.at === id), nk = far ? 0.62 / z : 1, dy = far ? 30 + 12 * nk : occ ? 36 : 29;
    label(g, x, y + dy, cityName(id), dest ? '#cf4231' : 'rgba(255,253,248,.95)', dest ? '#fff' : '#22413c', nk);
    if (S && !far) { const pr = E.PROPS[id], n = pr.length; pr.forEach((_, i) => { const ow = E.owner(S, id + ':' + i); if (ow >= 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x - (n - 1) * 5 + i * 10, y + dy + 15, 4.6, 0, 7); g.fill(); g.fillStyle = pcol(ow); g.beginPath(); g.arc(x - (n - 1) * 5 + i * 10, y + dy + 15, 3.4, 0, 7); g.fill(); } }); }
  }
  if (S && S.dest) { const p = w.P[S.dest], bob = reduced() ? 0 : Math.sin(now / 300) * 4, s = far ? 0.8 / z * 0.9 : 1.15; put(g, sprite('pin', () => ['<path d="M0 22C-6 12 -15 8 -15 -3A15 15 0 0 1 15 -3C15 8 6 12 0 22Z" fill="#e2503f" stroke="#fff" stroke-width="2.500"/><path d="M0 -13L3 -6L10.500 -5.400L4.800 -.5L6.600 7L0 3L-6.600 7L-4.800 -.5L-10.500 -5.400L-3 -6Z" fill="#fff"/>', -18, -21, 36, 46]), p[0] + (far ? 0 : 36), p[1] - (far ? 24 * s : 58) + bob, s); }
  // rising numbers (+150)
  for (const f of fxList) { const p = (now - f.t0) / f.ms; g.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; g.font = '800 26px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.fillStyle = f.c; g.strokeText(f.t, f.x, f.y - 40 - p * 50); g.fillText(f.t, f.x, f.y - 40 - p * 50); g.globalAlpha = 1; }
  if (!far) { g.setTransform(k, 0, 0, k, 0, 0); skyLight(g, now); }
  // rain in the wet season
  if (S && E.isRainy(S.month) && !reduced() && !far) { g.setTransform(k, 0, 0, k, 0, 0); g.strokeStyle = 'rgba(235,250,255,.4)'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 46; i++) { const r = rndAt(i, 3), x = (rndAt(i, 1) * (view.w + 60) + now * 0.02 * (1 + r)) % (view.w + 60) - 30, y = (rndAt(i, 2) * view.h + now * 0.42 * (0.8 + r * 0.5)) % view.h; g.moveTo(x, y); g.lineTo(x - 3, y + 13); } g.stroke(); }
  drawArrow(g, k); drawMini(now);
}
// edge arrow pointing to the destination when it is off the screen
function drawArrow(g, k) {
  if (!S || !S.dest || S.phase === 'over') return; const p = wpos(S.dest), [x, y] = toScreen(p[0], p[1]), t = view.top + 26, b = view.h - view.bottom - 26, l = 30, r = view.w - 30; if (x > 0 && x < view.w && y > view.top && y < view.h - view.bottom) return;
  const cx = view.w / 2, cy = (t + b) / 2, a = Math.atan2(y - cy, x - cx), s = Math.min(Math.abs((x > cx ? r - cx : l - cx) / (Math.cos(a) || 1e-6)), Math.abs((y > cy ? b - cy : t - cy) / (Math.sin(a) || 1e-6))), X = cx + Math.cos(a) * s, Y = cy + Math.sin(a) * s;
  g.setTransform(k, 0, 0, k, X * k, Y * k); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(27, 0); g.lineTo(8, -15); g.lineTo(8, 15); g.fill(); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.fillStyle = '#cf4231'; g.beginPath(); g.moveTo(22, 0); g.lineTo(8, -10); g.lineTo(8, 10); g.fill(); g.beginPath(); g.arc(0, 0, 14.5, 0, 7); g.fill(); g.rotate(-a); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 4 : 9; g.lineTo(Math.cos(q) * R, Math.sin(q) * R); } g.fill();
}
const BIG = new Set(['jakarta', 'bandung', 'semarang', 'yogya', 'surabaya', 'malang', 'bali', 'mataram', 'labuanbajo', 'maumere', 'palembang', 'lampung', 'pontianak', 'banjarmasin', 'belitung', 'bima', 'banyuwangi', 'cirebon', 'aceh', 'medan', 'padang', 'pekanbaru', 'batam', 'balikpapan', 'samarinda', 'tarakan', 'makassar', 'palu', 'manado', 'kendari', 'gorontalo', 'ternate', 'ambon', 'sorong', 'jayapura', 'merauke', 'kupang', 'waingapu', 'wamena', 'timika', 'kei']);
function floatText(pi, t, c) { const k = tokens[pi]; if (k) { fxList.push({ t, c, x: k.x, y: k.y, t0: performance.now(), ms: 1500 }); redraw(); } }
// ---------- vehicles on the map: which one (rails, sea, sky) and which way it faces ----------
const onLand = (x, y) => world().isl.some((L) => x > L.box[0] && x < L.box[2] && y > L.box[1] && y < L.box[3] && inside(x, y, L.pts));
const vehKind = (t) => { const w = world(), N = w.B.nodes; if (t.fly) return t.fly; if (t.cine && !t.cine.hold) return ''; if ((N[t.at] && N[t.at].air)) return 'plane'; if (t.t0 !== undefined && t.from && !t.far) { if (N[t.from] && N[t.from].air && !onLand(t.x, t.y)) return 'plane'; if ((w.seaN.has(t.at) || w.seaN.has(t.from) || t.seaway) && !onLand(t.x, t.y)) return 'ship'; return ''; } return w.seaN.has(t.at) ? 'ship' : ''; };
function vehSprite(kind, v, c, dir) { const k = kind || v, d = dir === 'l' && kind ? 'r' : dir; return sprite('vh_' + k + '_' + d + c, () => Art.view(k, d, c)); }
// the pictures of ferry, helicopter and all directions are made at the start of the game, one after the other: no gap when they are first needed
let warmT = 0;
function warmVehicles() {
  clearTimeout(warmT); const list = []; for (const k of ['ship', '']) for (const d of 'rdul') S.players.forEach((p, i) => list.push([k, d, i])); for (const k of ['heli', 'plane']) for (const d of 'rdu') S.players.forEach((p, i) => list.push([k, d, i]));
  const next = () => { if (!S || !list.length) return; const [k, d, i] = list.shift(); if (S.players[i]) vehSprite(k, pveh(i), pcol(i), d); warmT = setTimeout(next, 45); }; warmT = setTimeout(next, 250);
}
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2), clamp01 = (v) => Math.max(0, Math.min(1, v));
function drawVeh(g, t, o, now, s, cur, far) {
  const c = pcol(o), v = pveh(o), kind = vehKind(t), dir = t.dir || 'r', moving = t.t0 !== undefined, still = reduced();
  let sp = vehSprite(kind, v, c, dir); if (!sp.c) sp = t.sp && t.sp.c ? t.sp : sp; else t.sp = sp; // until a new picture is ready the old one stays
  const alt = t.alt || 0, bob = still ? 0 : kind === 'ship' ? Math.sin(now / 500 + o) * 1.5 : kind ? Math.sin(now / 420 + o) * 2.5 : moving ? Math.sin(now / 40) : 0, dy = kind === 'ship' ? 4 : kind ? -6 : 9, k = s * (kind === 'plane' || kind === 'heli' ? 1.05 : 1) * (1 + alt / 420) * (!kind && cur && !far && !moving && !still ? 1 + Math.sin(now / 340) * 0.018 : 1);
  if (kind === 'heli' || alt) { g.fillStyle = `rgba(16,50,60,${0.26 - Math.min(0.12, alt / 900)})`; g.beginPath(); g.ellipse(t.x + alt * 0.12 * s, t.y + 12 * s, (26 - Math.min(10, alt / 12)) * s, (9 - Math.min(3, alt / 40)) * s, 0, 0, 7); g.fill(); } // the shadow stays on the ground
  const x = t.x, y = t.y + dy - alt * s - (t.hop || 0) + bob, tilt = t.tilt || 0;
  g.save(); g.translate(x, y); if (dir === 'l') g.scale(-1, 1); if (tilt) g.rotate(tilt); if (kind === 'ship' && !still) g.rotate(Math.sin(now / 700 + o) * 0.03);
  if (t.spin) { g.translate(0, -20 * k); g.rotate(dir === 'l' ? -t.spin : t.spin); g.translate(0, 20 * k); }
  put(g, sp, 0, 0, k);
  if (kind === 'heli') { const side = dir === 'l' || dir === 'r', px = side ? 4 : 0, a = still ? 0.6 : now / 38; g.translate(px * k, -30 * k); const r = 40 * k, w = Math.abs(Math.cos(a)); g.fillStyle = 'rgba(60,74,84,.16)'; g.beginPath(); g.ellipse(0, 0, r, 5.5 * k, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(42,52,60,.85)'; g.lineWidth = 2.6 * k; g.beginPath(); g.moveTo(-r * w, Math.sin(a) * 4 * k); g.lineTo(r * w, -Math.sin(a) * 4 * k); g.stroke(); g.fillStyle = '#33404a'; g.beginPath(); g.arc(0, 0, 3 * k, 0, 7); g.fill(); }
  g.restore();
  if (moving && !t.cine && !far && !still && (!t.pf || now - t.pf > (kind === 'ship' ? 38 : 55))) { t.pf = now; const bx = dir === 'l' ? 1 : dir === 'r' ? -1 : 0, by = dir === 'u' ? 1 : dir === 'd' ? -1 : 0;
    if (kind === 'ship') for (const q of [-1, 1]) puffs.push({ x: x + bx * 30 + (by ? q * 13 : 0), y: t.y + 12 + by * 12 + (bx ? q * 4 : 0), dx: bx * 14 + (by ? q * 12 : 0), r: 4 + Math.random() * 3, t: now, c: '#f2feff' });
    else if (!kind) puffs.push({ x: x + bx * 34 + Math.random() * 8 - 4, y: t.y + 4 + by * 14, dx: bx * 16, r: 6 + Math.random() * 4, t: now, c: v === 'uap' ? '#cfd2d6' : '#fff' }); }
}
// a flight over the map: lift off, travel with the camera, land. Returns its length in ms (0 = nothing to show)
function flight(i, to) {
  const t = tokens[i], q = wpos(to); if (reduced() || !t || !q || !cam) return 0; const d = Math.hypot(q[0] - t.x, q[1] - t.y); if (d < 60) return 0;
  const ms = Math.round(Math.min(4200, 2100 + d * 0.42)), z0 = Math.max(0.95, Math.min(1.3, cam.z > 0.62 ? cam.z : zNormal())), zf = Math.min(z0, Math.max(0.3, Math.min(0.78, view.w * 1.1 / d))), n = S.players.filter((p, j) => j < i && p.pos === to).length, off = [[0, 0], [-30, 9], [30, 9], [0, 18]][n];
  const dx = q[0] - t.x, dy = q[1] - t.y; Object.assign(t, { fly: 'heli', dir: Math.abs(dx) > Math.abs(dy) * 0.6 ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd', fx: t.x, fy: t.y, tx: q[0] + off[0], ty: q[1] + off[1], from: t.at, at: to, far: 1, cine: { z0, zf, up: 620, dn: 760, skip: 0 }, t0: performance.now(), ms }); camTo = null; SND.play('heli', { r: 3.4 / Math.max(2, ms / 1000) }); redraw(); return ms;
}
function stepFlight(t, now) { // position, height, tilt and camera for this moment
  if (t.cine.hold) return false; if (t.cine.throw) return stepThrow(t, now);
  const C = t.cine, e = now - t.t0 + C.skip, up = clamp01(e / C.up), dn = clamp01((e - (t.ms - C.dn)) / C.dn), p = ease(clamp01((e - C.up * 0.7) / (t.ms - C.up * 0.7 - C.dn * 0.75)));
  t.x = t.fx + (t.tx - t.fx) * p; t.y = t.fy + (t.ty - t.fy) * p; t.hop = 0; const H = 92; t.alt = H * (1 - (1 - up) ** 3) * (1 - dn * dn * (3 - 2 * dn)); const sp = Math.sin(Math.PI * clamp01(p)); t.tilt = (t.dir === 'l' || t.dir === 'r' ? 0.16 : 0) * sp;
  const zk = Math.min(ease(clamp01(e / 900)), 1 - ease(clamp01((e - (t.ms - 950)) / 950))), z = C.z0 * (C.zf / C.z0) ** zk, look = t.y - 24 - t.alt * 0.5; cam = clampCam({ x: t.x, y: look + offY() / z, z });
  if (e < 420 || (e > t.ms - 420 && e < t.ms - 40)) { if (!t.pf || now - t.pf > 40) { t.pf = now; for (const q of [-1, 1]) puffs.push({ x: t.x + q * (16 + Math.random() * 20), y: t.y + 12 + Math.random() * 6, dx: q * 34, r: 7 + Math.random() * 6, t: now, c: '#fff' }); } }
  return e >= t.ms;
}
const flying = () => tokens.some((t) => t.cine);
const skipFlight = () => { if (redRun) redRun.skip = Math.max(redRun.skip, redRun.ms - 500 - (performance.now() - redRun.t0)); tokens.forEach((t) => { if (t.cine && !t.cine.hold) t.cine.skip = Math.max(t.cine.skip, t.ms - 760 - (performance.now() - t.t0)); }); };
const stepMs = (x, y, X, Y) => Math.round(Math.max(180, Math.min(460, Math.hypot(X - x, Y - y) * 1.25))); // long sea routes take a little longer
const NEXT_FLY = []; // 'heli' = the next long jump of that player is by helicopter
function renderMap() { // trains glide to where the rules say they are
  const same = {}; S.players.forEach((pl, i) => {
    const pos = anim && anim.pi === i ? anim.pos : pl.pos, p = wpos(pos), n = same[pos] = (same[pos] || 0) + 1, off = [[0, 0], [-30, 9], [30, 9], [0, 18]][n - 1], tx1 = p[0] + off[0], ty1 = p[1] + off[1]; let t = tokens[i];
    if (!t || reduced()) { tokens[i] = { x: tx1, y: ty1, tx: tx1, ty: ty1, at: pos }; return; }
    if (t.cine) return; // it is in the air: the flight brings it there
    if (t.tx !== tx1 || t.ty !== ty1) { const dx = tx1 - t.x, dy = ty1 - t.y, d = Math.hypot(dx, dy), nx = NEXT_FLY[i]; NEXT_FLY[i] = null; if (d > 40) t.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd';
      const E0 = world().B, nb = !!E0.adj[t.at] && E0.adj[t.at].includes(pos), sw = nb && E0.edges.some((e) => e.mode === 'sea' && ((e.a === t.at && e.b === pos) || (e.b === t.at && e.a === pos)));
      Object.assign(t, { from: t.at, seaway: sw, fx: t.x, fy: t.y, tx: tx1, ty: ty1, at: pos, far: !nb && d > 330, fly: nx || (!nb && d > 330 ? 'heli' : null), t0: performance.now(), ms: nx ? 1500 : !nb && d > 330 ? 900 : stepMs(t.x, t.y, tx1, ty1) }); if (nb) stepSound(t); else if (d > 60) SND.play('whoosh', { v: 0.6 }); }
  }); tokens.length = S.players.length; redraw();
}
const ISL_NAMES = [['sumatra', 'スマトラ', 'Sumatra', -1, 1], ['kalimantan', 'カリマンタン', 'Kalimantan', -1, 1], ['java', 'ジャワ', 'Jawa', 1, 1], ['sulawesi', 'スラウェシ', 'Sulawesi', -1, 1], ['papua', 'パプア', 'Papua', -1, 1], ['seram', 'マルク', 'Maluku', 1, 1], ['sumba', 'ヌサトゥンガラ', 'Nusa Tenggara', 1, 2], ['bali', 'バリ', 'Bali', -1], ['lombok', 'ロンボク', 'Lombok', 1], ['sumbawa', 'スンバワ', 'Sumbawa', -1], ['flores', 'フローレス', 'Flores', -1], ['sumba', 'スンバ', 'Sumba', 1], ['timor', 'ティモール', 'Timor', 1], ['halmahera', 'ハルマヘラ', 'Halmahera', -1], ['bangka', 'バンカ', 'Bangka', -1], ['belitung', 'ブリトゥン', 'Belitung', 1], ['madura', 'マドゥラ', 'Madura', -1]];
