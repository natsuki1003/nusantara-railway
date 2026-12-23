// ===== Map view: draws the board on a canvas (camera, sprites, moving trains) =====
// World units: board x*1.3, y*1.14 (slightly tilted). cam = centre of the view + zoom.
const WX = 1.3, WY = 1.14;
const cv = $('map'), cx2 = cv.getContext('2d');
const SQ = { plus: '#3f7fe0', minus: '#e2503f', event: '#2a9455', card: '#f0b52c', shop: '#8e5bd0' };
const PCOL = ['#e2503f', '#3f7fe0', '#2f9f5f', '#9a5bd0']; // train colours by seat
let cam = null, camTo = null, view = { w: 0, h: 0, dpr: 1, top: 120, bottom: 150 }, dirty = true, W3 = null, fxList = [], tokens = [], raf = 0;
const redraw = () => { dirty = true; if (!raf) raf = requestAnimationFrame(frame); };

// ---------- sprites: SVG art -> bitmap, made only when first seen ----------
const SPR = new Map();
function sprite(key, make) { // make() -> [svg, x, y, w, h]
  let s = SPR.get(key);
  if (!s) {
    const [svg, x, y, w, h] = make(), q = Math.min(3, view.dpr * 1.25); s = { x, y, w, h, c: null }; SPR.set(key, s);
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); s.c = c; redraw(); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.wrap(svg, x, y, w, h, Math.ceil(w * q)));
  }
  return s;
}
function put(g, s, x, y, k = 1) { if (s.c) g.drawImage(s.c, x + s.x * k, y + s.y * k, s.w * k, s.h * k); }

// ---------- world: things that never change ----------
const rndAt = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function smoothPath(pts, k = 0.17) {
  const p = new Path2D(), n = pts.length; p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); }
  p.closePath(); return p;
}
function world() {
  if (W3) return W3;
  const B = E.BOARDS.nusantara, P = {}; for (const n of Object.values(B.nodes)) P[n.id] = [n.x * WX, n.y * WY];
  const isl = Object.entries(E.ISLANDS).map(([k, poly]) => {
    let pts = poly.map(([x, y]) => [x * WX, y * WY]);
    if (!k.startsWith('tiny')) { // wobble long straight coasts a little
      const o = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.floor(d / 95); o.push(p); for (let j = 1; j < m; j++) { const t = j / m, r = (rndAt(p[0] + j, p[1]) - 0.5) * 26; o.push([p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / d * r, p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / d * r]); } }); pts = o;
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { k, pts, path: smoothPath(pts), dry: /lombok|sumbawa|flores|komodo|padar|moyo/.test(k), lush: /kalimantan|sumatra|bangka|belitung/.test(k), box: [Math.min(...xs) - 60, Math.min(...ys) - 60, Math.max(...xs) + 60, Math.max(...ys) + 60] };
  });
  const seaN = new Set(Object.keys(P)); B.edges.forEach((e) => { if (e.mode !== 'sea') { seaN.delete(e.a); seaN.delete(e.b); } }); B.cities.forEach((c) => seaN.delete(c));
  const seg = B.edges.map((e) => ({ a: P[e.a], b: P[e.b], sea: e.mode === 'sea' }));
  const inside = (x, y, pts) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) r = !r; return r; };
  // scenery, kept away from tracks and stations
  const cell = 220, grid = {}; const put1 = (x, y, o) => { const g = (grid[Math.floor(x / cell) + ',' + Math.floor(y / cell)] = grid[Math.floor(x / cell) + ',' + Math.floor(y / cell)] || []); g.push(o); };
  seg.forEach((s) => { const n = Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 60); for (let i = 0; i <= n; i++) put1(s.a[0] + (s.b[0] - s.a[0]) * i / n, s.a[1] + (s.b[1] - s.a[1]) * i / n, s); });
  B.cities.forEach((c) => put1(P[c][0], P[c][1], { city: P[c] }));
  const free = (x, y, d) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid[(gx + i) + ',' + (gy + j)] || []) { if (s.city) { if (Math.hypot(x - s.city[0], (y + 26 - s.city[1])) < 46 + d) return false; continue; } const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * vx + (y - s.a[1]) * vy) / (vx * vx + vy * vy || 1))); if (Math.hypot(x - s.a[0] - vx * t, y - s.a[1] - vy * t) < d) return false; } return true; };
  const decor = [];
  for (const L of isl) {
    if (L.k.startsWith('tiny')) continue;
    for (let y = L.box[1]; y < L.box[3]; y += 46) for (let x = L.box[0]; x < L.box[2]; x += 52) {
      const a = rndAt(x, y), b = rndAt(y, x + 7), X = x + a * 44, Y = y + b * 38, r = rndAt(x + 3, y + 5);
      if (!inside(X, Y, L.pts) || !inside(X, Y + 14, L.pts) || !inside(X - 26, Y, L.pts) || !inside(X + 26, Y, L.pts)) continue;
      let k = r < 0.52 ? 'tree' : r < 0.8 ? 'tree2' : r < 0.86 ? 'pine' : r < 0.9 ? 'rock' : null;
      if (L.dry) k = r < 0.42 ? 'tree3' : r < 0.55 ? 'tree2' : r < 0.72 ? 'palm' : r < 0.8 ? 'rock' : null;
      if (L.lush) k = r < 0.6 ? 'tree' : r < 0.86 ? 'pine' : r < 0.96 ? 'tree2' : null;
      if (r > 0.93 && !L.lush && !L.dry && free(X, Y, 62)) k = 'paddy'; else if (r > 0.965 && free(X, Y, 66)) k = rndAt(x, 9) > 0.5 ? 'mt' : 'volcano';
      if (k && free(X, Y, k === 'paddy' || k === 'mt' || k === 'volcano' ? 60 : 24)) decor.push({ k, x: X, y: Y, z: k === 'paddy' ? -1 : 0, s: k === 'paddy' ? 1 : 0.8 + a * 0.35 });
    }
  }
  const b = Object.values(P), all = [Math.min(...b.map((p) => p[0])) - 160, Math.min(...b.map((p) => p[1])) - 160, Math.max(...b.map((p) => p[0])) + 160, Math.max(...b.map((p) => p[1])) + 200];
  return (W3 = { B, P, seaN, isl, seg, decor, all });
}
const wpos = (id) => world().P[id];

// ---------- camera ----------
const zMin = () => Math.min(view.w / (world().all[2] - world().all[0]), 0.3) * 0.98;
function clampCam(c) { const a = world().all; c.z = Math.min(2.2, Math.max(zMin(), c.z)); c.x = Math.min(a[2], Math.max(a[0], c.x)); c.y = Math.min(a[3], Math.max(a[1], c.y)); return c; }
const offY = () => (view.bottom - view.top) / 2; // the panels cover top and bottom: aim at the middle of what is left
function moveCam(to, ms = 420) { if (!cam || reduced() || !ms) { cam = clampCam({ ...to }); camTo = null; return redraw(); } camTo = { from: { ...cam }, to: clampCam({ ...to }), t0: performance.now(), ms }; redraw(); }
const zNormal = () => (view.w > 900 ? 1.15 : 1);
function follow(pos, soft) { if (!S) return; const p = wpos(pos); if (!p) return; const z = cam && cam.z > 0.62 ? cam.z : zNormal(); moveCam({ x: p[0], y: p[1] - 24 + offY() / z, z }, soft ? 260 : 420); }
function fitAll() { const a = world().all; moveCam({ x: (a[0] + a[2]) / 2, y: (a[1] + a[3]) / 2, z: zMin() }); }
function fitTwo(p, q, lo = 0) { const w = Math.abs(p[0] - q[0]) + 180, h = Math.abs(p[1] - q[1]) + 240, z = Math.max(lo, Math.min(1.1, view.w / w, (view.h - view.top - view.bottom) / h)); moveCam({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 + offY() / z, z }); }
const toWorld = (px, py) => [cam.x + (px - view.w / 2) / cam.z, cam.y + (py - view.h / 2) / cam.z];
const toScreen = (x, y) => [(x - cam.x) * cam.z + view.w / 2, (y - cam.y) * cam.z + view.h / 2];
function resize() { const r = cv.getBoundingClientRect(); view.w = r.width; view.h = r.height; view.dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(r.width * view.dpr); cv.height = Math.round(r.height * view.dpr); redraw(); }
new ResizeObserver(resize).observe(cv);

// ---------- gestures: drag, pinch, wheel, tap ----------
const ptr = new Map(); let g0 = null, movedPx = 0;
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); movedPx = 0; camTo = null; startG(); });
function startG() { const v = [...ptr.values()]; g0 = cam && v.length ? { cam: { ...cam }, a: [...v[0]], b: v[1] && [...v[1]] } : null; }
cv.addEventListener('pointermove', (e) => { if (!ptr.has(e.pointerId) || !g0) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); const v = [...ptr.values()];
  if (v.length >= 2 && g0.b) { const d0 = Math.hypot(g0.a[0] - g0.b[0], g0.a[1] - g0.b[1]), d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), z = Math.min(2.2, Math.max(zMin(), g0.cam.z * d / Math.max(20, d0))), mx = (g0.a[0] + g0.b[0]) / 2, my = (g0.a[1] + g0.b[1]) / 2, wx = g0.cam.x + (mx - view.w / 2) / g0.cam.z, wy = g0.cam.y + (my - view.h / 2) / g0.cam.z, nx = (v[0][0] + v[1][0]) / 2, ny = (v[0][1] + v[1][1]) / 2; cam = clampCam({ x: wx - (nx - view.w / 2) / z, y: wy - (ny - view.h / 2) / z, z }); movedPx = 99; return redraw(); }
  const dx = v[0][0] - g0.a[0], dy = v[0][1] - g0.a[1]; movedPx = Math.max(movedPx, Math.hypot(dx, dy)); if (movedPx > 7) { cam = clampCam({ x: g0.cam.x - dx / g0.cam.z, y: g0.cam.y - dy / g0.cam.z, z: g0.cam.z }); redraw(); } });
const ptrEnd = (e) => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && movedPx <= 7 && e.type === 'pointerup' && cam) onTap(e.clientX - cv.getBoundingClientRect().left, e.clientY - cv.getBoundingClientRect().top); startG(); };
cv.addEventListener('pointerup', ptrEnd); cv.addEventListener('pointercancel', ptrEnd);
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!cam) return; camTo = null; const [wx, wy] = toWorld(e.clientX, e.clientY), z = Math.min(2.2, Math.max(zMin(), cam.z * (e.deltaY > 0 ? 1 / 1.13 : 1.13))); cam = clampCam({ x: wx - (e.clientX - view.w / 2) / z, y: wy - (e.clientY - view.h / 2) / z, z }); redraw(); }, { passive: false });
function nodeAt(px, py) { const [x, y] = toWorld(px, py); let best = null, bd = 30 / Math.max(0.5, cam.z) + 12; for (const [id, p] of Object.entries(world().P)) { const city = E.CITY[id], d = Math.min(Math.hypot(p[0] - x, p[1] - y), city ? Math.hypot(p[0] - x, p[1] - 28 - y) : 1e9); if (d < bd) { bd = d; best = id; } } return best; }

// ---------- drawing ----------
const seaCol = () => (S && E.isRainy(S.month) ? ['#3a9aa8', '#6fc9cc', '#7cc3c8'] : ['#3fa9b8', '#79d3d3', '#8adada']);
function landCol(L) { const rainy = S && E.isRainy(S.month); return L.dry ? (rainy ? '#a9c96a' : '#cfc56e') : L.lush ? (rainy ? '#6fb863' : '#7cc168') : rainy ? '#7cc66a' : '#9bd070'; }
function label(g, x, y, t, bg, fg, k = 1, fs = 13) { g.font = `800 ${fs * k}px "M PLUS Rounded 1c",sans-serif`; const w = g.measureText(t).width + 14 * k, h = (fs + 7) * k; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 0.5 * k); return w; }
function frame(now) {
  raf = 0; let more = false;
  if (camTo) { const p = Math.min(1, (now - camTo.t0) / camTo.ms), e = 1 - (1 - p) ** 3, a = camTo.from, b = camTo.to; cam = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z * (b.z / a.z) ** e }; if (p < 1) more = true; else camTo = null; dirty = true; }
  for (const t of tokens) if (t.t0 !== undefined) { const p = Math.min(1, (now - t.t0) / t.ms); t.x = t.fx + (t.tx - t.fx) * p; t.y = t.fy + (t.ty - t.fy) * p; t.hop = Math.sin(p * Math.PI) * (t.far ? 26 : 3); if (p < 1) more = true; else delete t.t0; dirty = true; }
  fxList = fxList.filter((f) => now - f.t0 < f.ms); if (fxList.length) { more = true; dirty = true; }
  if (S && !$('game').hidden && !reduced() && document.visibilityState === 'visible') { more = true; dirty = true; } // gentle idle motion (ring, tuyul, boats)
  if (dirty && cam && view.w) { dirty = false; draw(now); }
  if (more && !raf) { if (camTo || fxList.length || tokens.some((t) => t.t0 !== undefined) || ptr.size) raf = requestAnimationFrame(frame); else setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, 70); }
}
function draw(now) {
  const g = cx2, w = world(), z = cam.z, k = view.dpr, far = z < 0.5, sc = seaCol();
  const x0 = cam.x - view.w / 2 / z, y0 = cam.y - view.h / 2 / z, x1 = x0 + view.w / z, y1 = y0 + view.h / z, see = (x, y, m = 90) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m + 60;
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = sc[0]; g.fillRect(0, 0, view.w, view.h);
  g.setTransform(k * z, 0, 0, k * z, (view.w / 2 - cam.x * z) * k, (view.h / 2 - cam.y * z) * k); g.lineCap = 'round'; g.lineJoin = 'round';
  if (!far) { // sea ripples
    g.strokeStyle = sc[2]; g.lineWidth = 2.2; g.beginPath(); const s = 64, sh = reduced() ? 0 : Math.sin(now / 1600) * 5;
    for (let y = Math.floor(y0 / s) * s; y < y1; y += s) for (let x = Math.floor(x0 / s) * s; x < x1; x += s) { const r = rndAt(x, y); if (r < 0.45) { const X = x + r * 90 + sh, Y = y + rndAt(y, x) * 50; g.moveTo(X, Y); g.lineTo(X + 10 + r * 26, Y); } }
    g.stroke();
  }
  const isl = w.isl.filter((L) => L.box[2] > x0 && L.box[0] < x1 && L.box[3] > y0 && L.box[1] < y1), seg = w.seg.filter((s) => Math.max(s.a[0], s.b[0]) > x0 - 30 && Math.min(s.a[0], s.b[0]) < x1 + 30 && Math.max(s.a[1], s.b[1]) > y0 - 30 && Math.min(s.a[1], s.b[1]) < y1 + 30);
  const line = (list, dy = 0) => { g.beginPath(); for (const s of list) { g.moveTo(s.a[0], s.a[1] + dy); g.lineTo(s.b[0], s.b[1] + dy); } g.stroke(); };
  const sea = seg.filter((s) => s.sea), land = seg.filter((s) => !s.sea);
  g.strokeStyle = sc[1]; g.lineWidth = 26; g.save(); g.translate(0, 8); for (const L of isl) g.stroke(L.path); g.restore();
  g.strokeStyle = '#eafcfb'; g.lineWidth = far ? 7 : 5; g.setLineDash([0.1, far ? 18 : 12]); line(sea); g.setLineDash([]);
  if (!far) for (const [dy, c] of [[13, '#a9774e'], [9, '#b98659'], [5, '#cd9b6d']]) { g.fillStyle = c; g.save(); g.translate(0, dy); for (const L of isl) g.fill(L.path); g.restore(); }
  for (const L of isl) { g.fillStyle = landCol(L); g.fill(L.path); } g.strokeStyle = '#f3dca6'; g.lineWidth = 9; for (const L of isl) g.stroke(L.path);
  // piers: the sea route crossing the beach
  if (!far) { g.strokeStyle = '#f3dca6'; g.lineWidth = 8; for (const L of isl) { g.save(); g.clip(L.path); line(sea); g.restore(); } }
  if (!far) for (const d of w.decor) if (d.z < 0 && see(d.x, d.y)) put(g, sprite(d.k, () => Art.decor[d.k]), d.x, d.y, d.s);
  if (far) { g.strokeStyle = '#fff6e2'; g.lineWidth = z < 0.1 ? 26 : 15; line(land); g.strokeStyle = '#a5764e'; g.lineWidth = z < 0.1 ? 10 : 6; line(land); }
  else {
    g.strokeStyle = 'rgba(31,77,58,.2)'; g.lineWidth = 17; line(land, 7); g.strokeStyle = '#a58d73'; g.lineWidth = 16; line(land, 4); g.strokeStyle = '#e4d5bf'; line(land);
    g.lineCap = 'butt'; g.strokeStyle = '#a5764e'; g.lineWidth = 11; g.setLineDash([3.5, 5.5]); line(land); g.setLineDash([]);
    g.strokeStyle = '#66747c'; g.lineWidth = 1.9; g.beginPath(); for (const s of land) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = Math.hypot(dx, dy), nx = -dy / l * 3.3, ny = dx / l * 3.3; for (const q of [1, -1]) { g.moveTo(s.a[0] + nx * q, s.a[1] + ny * q - 1); g.lineTo(s.b[0] + nx * q, s.b[1] + ny * q - 1); } } g.stroke(); g.lineCap = 'round';
  }
  // squares
  const nodes = w.B.nodes, hot = mapHints(), vfar = z < 0.1;
  if (!vfar) for (const id in nodes) { const n = nodes[id]; if (n.type === 'city') continue; const p = w.P[id]; if (!see(p[0], p[1], 30)) continue; const c = SQ[n.type], [x, y] = p, big = n.type === 'shop' ? 1.2 : 1;
    if (far) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 25, 21, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 19, 15.5, 0, 0, 7); g.fill(); continue; }
    put(g, sprite('sq_' + n.type, () => { const f = Art.sh; return [`<ellipse cx="5" cy="9" rx="19" ry="12" fill="#1f4d3a" opacity=".22"/><path d="M-18 -2v7a18 12 0 0 0 36 0v-7z" fill="${f(c, 0.68)}"/><ellipse cx="0" cy="-2" rx="18" ry="12" fill="${c}"/><ellipse cx="0" cy="-2.6" rx="13" ry="8" fill="none" stroke="${f(c, 1.45)}" stroke-width="2.4"/>` + ({ event: '<path d="M-4 -5.500Q-4 -9 0 -9Q4.500 -9 4.500 -5.500Q4.500 -3 1 -2.300V-.8" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="1" cy="2.300" rx="1.700" ry="1.400" fill="#fff"/>', card: '<path d="M-5 -8L4 -9L6 2L-3 3Z" fill="#fff"/><path d="M-2 -5.500L2.500 -6" stroke="#c98d10" stroke-width="1.600"/>', shop: '<path d="M-6 -7h12l-2 4h-8zM-5 -2h10v5h-10z" fill="#fff"/>' }[n.type] || ''), -22, -18, 48, 42]; }), x, y, big);
  }
  if (hot.path && hot.path.length > 1) { g.strokeStyle = 'rgba(255,226,122,.9)'; g.lineWidth = 8; g.beginPath(); hot.path.forEach((id, i) => { const p = w.P[id]; i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke(); }
  const pulse = reduced() ? 0.5 : (Math.sin(now / 190) + 1) / 2;
  for (const id of hot.ring || []) { const p = w.P[id], c = nodes[id].type === 'city'; g.strokeStyle = `rgba(255,${200 + pulse * 40 | 0},60,${0.65 + pulse * 0.35})`; g.lineWidth = far ? 9 : 5; g.beginPath(); g.ellipse(p[0], p[1], (c ? 40 : far ? 32 : 24) + pulse * 4, (c ? (far ? 32 : 22) : far ? 27 : 16) + pulse * 3, 0, 0, 7); g.stroke(); }
  // standing things, back to front
  const items = [];
  if (!far) for (const d of w.decor) if (d.z === 0 && see(d.x, d.y)) items.push([d.y, 0, d]);
  for (const id of w.B.cities) { const p = w.P[id]; if (see(p[0], p[1])) items.push([p[1], 1, id]); }
  tokens.forEach((t, i) => items.push([t.y + 14, 2, i])); items.sort((a, b) => a[0] - b[0]);
  const names = [];
  for (const [, kind, o] of items) {
    if (kind === 0) { put(g, sprite(o.k, () => Art.decor[o.k]), o.x, o.y, o.s); continue; }
    if (kind === 1) {
      const [x, y] = w.P[o], dest = S && o === S.dest, own = S && E.isMonopoly(S, o) ? S.players[E.owner(S, o + ':0')] : null, col = own ? PCOL[S.players.indexOf(own)] : null;
      if (far) { const r = dest ? 34 : 24; g.fillStyle = dest ? '#e2503f' : '#22413c'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = col || (dest ? '#ffe27a' : '#fffdf8'); g.beginPath(); g.ellipse(x, y, r - 7, r * 0.8 - 6, 0, 0, 7); g.fill(); if (z > 0.3) put(g, sprite('st_' + o, () => [Art.station(o), -60, -100, 122, 124]), x, y - 6, 0.8); }
      else {
        g.fillStyle = 'rgba(31,77,58,.2)'; g.beginPath(); g.ellipse(x + 5, y + 10, 36, 17, 0, 0, 7); g.fill();
        g.fillStyle = col ? Art.sh(col, 0.72) : '#b7a78f'; g.beginPath(); g.moveTo(x - 34, y); g.lineTo(x - 34, y + 6); g.ellipse(x, y + 6, 34, 16.5, 0, Math.PI, 0, true); g.lineTo(x + 34, y); g.fill();
        g.fillStyle = col || (dest ? '#ffe27a' : '#fbf4e6'); g.beginPath(); g.ellipse(x, y, 34, 16.5, 0, 0, 7); g.fill(); if (col) { g.fillStyle = '#fbf4e6'; g.beginPath(); g.ellipse(x, y, 27, 12, 0, 0, 7); g.fill(); }
        put(g, sprite('st_' + o, () => [Art.station(o), -60, -100, 122, 124]), x, y - 3, 0.92);
      }
      names.push([o, x, y, dest]); continue;
    }
    const t = tokens[o], cur = S && o === S.cur, s = far ? Math.max(2.1, 0.62 / z) : 1;
    if (cur && S.phase !== 'over') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3 * s; g.beginPath(); g.ellipse(t.x, t.y + 14, (30 + pulse * 4) * s, (13 + pulse * 2) * s, 0, 0, 7); g.stroke(); }
    if (w.seaN.has(t.at)) put(g, sprite('ship_' + o, () => [Art.boat(PCOL[o], 1.25), -36, -32, 76, 58]), t.x, t.y + 4 - (t.hop || 0) + (reduced() ? 0 : Math.sin(now / 500 + o) * 1.5), s); // on the sea the train becomes a ferry
    else put(g, sprite('train_' + o, () => [Art.train(PCOL[o]), -36, -34, 74, 50]), t.x, t.y + 13 - (t.hop || 0), s);
    if (S && S.tuyul.holder === o) { const bob = reduced() ? 0 : Math.abs(Math.sin(now / 260)) * 4; put(g, sprite('tuyul_' + S.tuyul.level, () => [Art.tuyul(S.tuyul.level), -32, -66, 66, 74]), t.x + 34 * s, t.y + 16 - bob, 0.95 * s); }
  }
  // names on top
  if (!far || z > 0.24) for (const [id, x, y, dest] of names) {
    const small = far && !dest && !BIG.has(id); if (small) continue; const occ = tokens.some((t) => t.at === id), nk = far ? 0.62 / z : 1, dy = far ? 30 + 12 * nk : occ ? 42 : 33;
    label(g, x, y + dy, cityName(id), dest ? '#cf4231' : 'rgba(255,253,248,.95)', dest ? '#fff' : '#22413c', nk);
    if (S && !far) { const pr = E.PROPS[id], n = pr.length; pr.forEach((_, i) => { const ow = E.owner(S, id + ':' + i); if (ow >= 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x - (n - 1) * 5 + i * 10, y + dy + 15, 4.6, 0, 7); g.fill(); g.fillStyle = PCOL[ow]; g.beginPath(); g.arc(x - (n - 1) * 5 + i * 10, y + dy + 15, 3.4, 0, 7); g.fill(); } }); }
    if (S && !far && S.festNow && S.festNow.includes(id)) put(g, sprite('fest', () => ['<path d="M-8 6L-3 -10L8 1Z" fill="#f0b52c"/><path d="M-8 6L-5 -3L1 3.500Z" fill="#e2503f"/><path d="M2 -9l3 -5M7 -6l6 -3M8 -1l6 2" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/><circle cx="9" cy="-12" r="2" fill="#3f7fe0"/><circle cx="0" cy="-15" r="1.800" fill="#e2503f"/>', -10, -18, 26, 26]), x - 34, y - 30, 1.2);
  }
  if (S && S.dest) { const p = w.P[S.dest], bob = reduced() ? 0 : Math.sin(now / 300) * 4, s = far ? 0.8 / z * 0.9 : 1.15; put(g, sprite('pin', () => ['<path d="M0 22C-6 12 -15 8 -15 -3A15 15 0 0 1 15 -3C15 8 6 12 0 22Z" fill="#e2503f" stroke="#fff" stroke-width="2.500"/><path d="M0 -13L3 -6L10.500 -5.400L4.800 -.5L6.600 7L0 3L-6.600 7L-4.800 -.5L-10.500 -5.400L-3 -6Z" fill="#fff"/>', -18, -21, 36, 46]), p[0] + (far ? 0 : 36), p[1] - (far ? 24 * s : 58) + bob, s); }
  if (z < 0.24) ISL_NAMES.forEach(([k, ja, id, dy]) => { const L = w.isl.find((q) => q.k === k); if (L) label(g, (L.box[0] + L.box[2]) / 2, dy < 0 ? L.box[1] + 60 - 10 / z : L.box[3] - 60 + 10 / z, lang === 'id' ? id : ja, 'rgba(255,253,248,.92)', '#22413c', 0.82 / z); });
  // rising numbers (+150)
  for (const f of fxList) { const p = (now - f.t0) / f.ms; g.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; g.font = '800 26px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.fillStyle = f.c; g.strokeText(f.t, f.x, f.y - 40 - p * 50); g.fillText(f.t, f.x, f.y - 40 - p * 50); g.globalAlpha = 1; }
  // rain in the wet season
  if (S && E.isRainy(S.month) && !reduced() && !far) { g.setTransform(k, 0, 0, k, 0, 0); g.strokeStyle = 'rgba(235,250,255,.4)'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 46; i++) { const r = rndAt(i, 3), x = (rndAt(i, 1) * (view.w + 60) + now * 0.02 * (1 + r)) % (view.w + 60) - 30, y = (rndAt(i, 2) * view.h + now * 0.42 * (0.8 + r * 0.5)) % view.h; g.moveTo(x, y); g.lineTo(x - 3, y + 13); } g.stroke(); }
  drawArrow(g, k);
}
// edge arrow pointing to the destination when it is off the screen
function drawArrow(g, k) {
  if (!S || !S.dest || S.phase === 'over') return; const p = wpos(S.dest), [x, y] = toScreen(p[0], p[1]), t = view.top + 26, b = view.h - view.bottom - 26, l = 30, r = view.w - 30; if (x > 0 && x < view.w && y > view.top && y < view.h - view.bottom) return;
  const cx = view.w / 2, cy = (t + b) / 2, a = Math.atan2(y - cy, x - cx), s = Math.min(Math.abs((x > cx ? r - cx : l - cx) / (Math.cos(a) || 1e-6)), Math.abs((y > cy ? b - cy : t - cy) / (Math.sin(a) || 1e-6))), X = cx + Math.cos(a) * s, Y = cy + Math.sin(a) * s;
  g.setTransform(k, 0, 0, k, X * k, Y * k); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(27, 0); g.lineTo(8, -15); g.lineTo(8, 15); g.fill(); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.fillStyle = '#cf4231'; g.beginPath(); g.moveTo(22, 0); g.lineTo(8, -10); g.lineTo(8, 10); g.fill(); g.beginPath(); g.arc(0, 0, 14.5, 0, 7); g.fill(); g.rotate(-a); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 4 : 9; g.lineTo(Math.cos(q) * R, Math.sin(q) * R); } g.fill();
}
const BIG = new Set(['jakarta', 'bandung', 'semarang', 'yogya', 'surabaya', 'malang', 'bali', 'mataram', 'labuanbajo', 'maumere', 'palembang', 'lampung', 'pontianak', 'banjarmasin', 'belitung', 'bima', 'banyuwangi', 'cirebon']);
function floatText(pi, t, c) { const k = tokens[pi]; if (k) { fxList.push({ t, c, x: k.x, y: k.y, t0: performance.now(), ms: 1500 }); redraw(); } }
function renderMap() { // trains glide to where the rules say they are
  const same = {}; S.players.forEach((pl, i) => {
    const pos = anim && anim.pi === i ? anim.pos : pl.pos, p = wpos(pos), n = same[pos] = (same[pos] || 0) + 1, off = [[0, 0], [-30, 9], [30, 9], [0, 18]][n - 1], tx1 = p[0] + off[0], ty1 = p[1] + off[1]; let t = tokens[i];
    if (!t || reduced()) { tokens[i] = { x: tx1, y: ty1, tx: tx1, ty: ty1, at: pos }; return; }
    if (t.tx !== tx1 || t.ty !== ty1) { const d = Math.hypot(tx1 - t.x, ty1 - t.y); Object.assign(t, { fx: t.x, fy: t.y, tx: tx1, ty: ty1, at: pos, far: d > 330, t0: performance.now(), ms: d > 330 ? 900 : 190 }); }
  }); tokens.length = S.players.length; redraw();
}
const ISL_NAMES = [['sumatra', 'スマトラ', 'Sumatra', -1], ['kalimantan', 'カリマンタン', 'Kalimantan', -1], ['java', 'ジャワ', 'Jawa', 1], ['bali', 'バリ', 'Bali', -1], ['lombok', 'ロンボク', 'Lombok', 1], ['sumbawa', 'スンバワ', 'Sumbawa', -1], ['flores', 'フローレス', 'Flores', 1]];
