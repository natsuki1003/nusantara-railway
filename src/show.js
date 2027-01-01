// ===== SHOW: a whole scene drawn on one canvas (festivals, peoples, events) =====
// Every scene has its own backdrop, its own characters, its own clothes and its own movement.
// Space: 250 units high, x = 0 in the middle (a phone shows about -182..182, a wide window -275..275).
// A picture is a nested list of shapes (P path, L line, E ellipse, R box, G group, C clip); bake() paints it once
// (light from the upper left, rim, thin outline) and the scene then only moves the painted pieces.
const SHOW = (() => {
  const { sin, cos, abs, min, max, PI, hypot, atan2, floor, sqrt } = Math, TAU = PI * 2, D = PI / 180, DK = '#2a1c22', sh = (c, k) => Art.sh(c, k);
  // ---------- shapes ----------
  const P = (d, f, o) => ({ k: 'p', d, f, o: o || {} }), L = (d, c, w = 2, o) => ({ k: 'l', d, c, w, o: o || {} }), E = (x, y, rx, ry, f, r = 0, a = 1) => ({ k: 'e', x, y, rx, ry, f, r, a }), R = (x, y, w, h, f, r = 0, o) => ({ k: 'r', x, y, w, h, f, r, o: o || {} }), G = (x, y, s, c, r = 0) => ({ k: 'g', x, y, s, c, r }), C = (d, c) => ({ k: 'c', d, c }), B = (x, y, r, f) => [E(x, y, r, r, f), E(x - r * 0.3, y - r * 0.36, r * 0.34, r * 0.24, '#fff', -0.6, 0.45)];
  const T = (x, y, s, size, f, o) => ({ k: 't', x, y, s, size, f, o: o || {} });
  const N = (n, f) => Array.from({ length: n }, (_, i) => f(i, rnd(i * 3 + n), rnd(i * 7 + n * 5 + 1), rnd(i * 11 + n * 3 + 2)));
  const rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const exts = new Map();
  function ext(d) { // the box around a path (control points count)
    let b = exts.get(d); if (b) return b; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, x = 0, y = 0, sx = 0, sy = 0; const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || []; let i = 0, c = 'M'; const n = () => +tk[i++], put = (a, e) => { if (a < x0) x0 = a; if (a > x1) x1 = a; if (e < y0) y0 = e; if (e > y1) y1 = e; };
    while (i < tk.length) { if (/[a-zA-Z]/.test(tk[i])) c = tk[i++]; const rel = c >= 'a', u = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (u === 'Z') { x = sx; y = sy; continue; } if (u === 'H') { x = ox + n(); put(x, y); continue; } if (u === 'V') { y = oy + n(); put(x, y); continue; }
      if (u === 'A') { const r = n(); n(); n(); n(); n(); const a = ox + n(), e = oy + n(); put(min(x, a), min(y, e) - r * 0.5); put(max(x, a), max(y, e)); x = a; y = e; continue; }
      const k = { M: 1, L: 1, T: 1, Q: 2, S: 2, C: 3 }[u] || 1; for (let j = 0; j < k; j++) { const a = ox + n(), e = oy + n(); put(a, e); if (j === k - 1) { x = a; y = e; } } if (u === 'M') { sx = x; sy = y; c = rel ? 'l' : 'L'; } }
    b = [x0, y0, x1, y1]; exts.set(d, b); return b;
  }
  const paths = new Map(), pa = (d) => { let p = paths.get(d); if (!p) { p = new Path2D(d); paths.set(d, p); if (paths.size > 6000) paths.clear(); } return p; };
  // colour of a shape: '#rrggbb' gets light and shade by itself; [a, b, ...] = from top to bottom; {c} = flat
  function ink(g, f, b, flat) {
    if (typeof f === 'object' && !Array.isArray(f)) { if (f.c) return f.c; if (f.r) { const k = g.createRadialGradient(f.r[0], f.r[1], 0, f.r[0], f.r[1], f.r[2]); f.s.forEach((c, i) => k.addColorStop(i / (f.s.length - 1), c)); return k; } if (f.h) { const k = g.createLinearGradient(b[0], 0, b[2], 0); f.h.forEach((c, i) => k.addColorStop(i / (f.h.length - 1), c)); return k; } }
    if (Array.isArray(f)) { const k = g.createLinearGradient(0, b[1], 0, b[3]); f.forEach((c, i) => k.addColorStop(i / (f.length - 1), c)); return k; }
    if (flat || f[0] !== '#' || f.length > 7) return f; const w = b[2] - b[0], h = b[3] - b[1]; if (w + h < 5) return f; const k = g.createLinearGradient(b[0] + w * 0.12, b[1], b[0] + w * 0.8, b[3]); k.addColorStop(0, sh(f, 1.24)); k.addColorStop(0.45, f); k.addColorStop(1, sh(f, 0.8)); return k;
  }
  function paint(g, n, flat) {
    if (!n) return; if (Array.isArray(n)) { for (const c of n) paint(g, c, flat); return; } const o = n.o || {};
    if (n.k === 'g') { g.save(); g.translate(n.x, n.y); if (n.r) g.rotate(n.r * D); if (Array.isArray(n.s)) g.scale(n.s[0], n.s[1]); else if (n.s !== 1) g.scale(n.s, n.s); paint(g, n.c, flat); g.restore(); return; }
    if (n.k === 'c') { g.save(); g.clip(pa(n.d)); paint(g, n.c, flat); g.restore(); return; }
    if (n.k === 'svg') { paint(g, fromSvg(n.s), flat); return; }
    const a0 = g.globalAlpha; if (o.a !== undefined) g.globalAlpha = a0 * o.a; if (n.a !== undefined && n.a !== 1) g.globalAlpha = a0 * n.a;
    if (n.k === 'p') { const p = pa(n.d); g.fillStyle = ink(g, n.f, ext(n.d), flat || o.flat); g.fill(p, o.eo ? 'evenodd' : 'nonzero'); if (o.s) { g.lineWidth = o.w || 1; g.strokeStyle = o.s; g.lineJoin = 'round'; g.stroke(p); } else if (!flat && !o.ne && typeof n.f === 'string' && n.f[0] === '#') { g.globalAlpha *= 0.5; g.lineWidth = 0.8; g.strokeStyle = sh(n.f.slice(0, 7), 0.46); g.lineJoin = 'round'; g.stroke(p); } }
    else if (n.k === 'l') { g.lineWidth = n.w; g.strokeStyle = n.c; g.lineCap = o.cap || 'round'; g.lineJoin = 'round'; if (o.dash) g.setLineDash(o.dash); g.stroke(pa(n.d)); if (o.dash) g.setLineDash([]); }
    else if (n.k === 'e') { g.beginPath(); g.ellipse(n.x, n.y, max(0.01, n.rx), max(0.01, n.ry), n.r, 0, TAU); g.fillStyle = ink(g, n.f, [n.x - n.rx, n.y - n.ry, n.x + n.rx, n.y + n.ry], flat); g.fill(); }
    else if (n.k === 'r') { g.beginPath(); if (n.r) g.roundRect(n.x, n.y, n.w, n.h, n.r); else g.rect(n.x, n.y, n.w, n.h); g.fillStyle = ink(g, n.f, [n.x, n.y, n.x + n.w, n.y + n.h], flat); g.fill(); if (o.s) { g.lineWidth = o.w || 1; g.strokeStyle = o.s; g.stroke(); } }
    else if (n.k === 't') { g.font = `${o.b || 900} ${n.size}px ${o.ff || '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c",system-ui,sans-serif'}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.s) { g.lineWidth = o.w || 3; g.strokeStyle = o.s; g.lineJoin = 'round'; g.strokeText(n.s, n.x, n.y); } g.fillStyle = n.f; g.fillText(n.s, n.x, n.y); }
    g.globalAlpha = a0;
  }
  // the older art is written as SVG text: read it into the same list
  const svgs = new Map();
  function fromSvg(s) {
    let r = svgs.get(s); if (r) return r; const root = [], st = [root], at = (t) => { const m = {}; t.replace(/([\w-]+)="([^"]*)"/g, (q, k, v) => { m[k] = v; }); return m; };
    const wrapT = (t, c) => { if (!t) return c; let out = c; [...t.matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)].reverse().forEach(([, k, v]) => { const n = v.trim().split(/[\s,]+/).map(Number); if (k === 'translate') out = G(n[0], n[1] || 0, 1, out); else if (k === 'scale') out = G(0, 0, n.length > 1 ? n : n[0], out); else out = n.length > 2 ? G(n[1], n[2], 1, G(-n[1], -n[2], 1, out), 0) && { k: 'g', x: n[1], y: n[2], s: 1, r: n[0], c: G(-n[1], -n[2], 1, out) } : G(0, 0, 1, out, n[0]); }); return out; };
    const re = /<(\/?)(\w+)([^>]*?)(\/?)>/g; let m; while ((m = re.exec(s))) { const [, close, tag, rest, self] = m; if (close) { if (tag === 'g') st.pop(); continue; } const a = at(rest), top = st[st.length - 1], op = a.opacity !== undefined ? +a.opacity : a['fill-opacity'] !== undefined ? +a['fill-opacity'] : 1; let n = null;
      if (tag === 'g') { const c = []; top.push(wrapT(a.transform, c)); if (!self) st.push(c); continue; }
      const sw = +(a['stroke-width'] || 1), fill = a.fill === undefined ? '#000000' : a.fill;
      if (tag === 'path') { n = []; if (fill !== 'none') n.push(P(a.d, fill.length === 4 ? '#' + [...fill.slice(1)].map((c) => c + c).join('') : fill, { a: op, ...(a.stroke ? { s: a.stroke, w: sw } : {}), eo: a['fill-rule'] === 'evenodd' })); else if (a.stroke) n.push(L(a.d, a.stroke, sw, { a: op, cap: a['stroke-linecap'] || 'round', dash: a['stroke-dasharray'] ? a['stroke-dasharray'].split(/[\s,]+/).map(Number) : undefined })); }
      else if (tag === 'ellipse' || tag === 'circle') { const rx = +(a.rx || a.r), ry = +(a.ry || a.r), x = +(a.cx || 0), y = +(a.cy || 0); n = fill === 'none' ? L(`M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}`, a.stroke || '#000', sw, { a: op, dash: a['stroke-dasharray'] ? a['stroke-dasharray'].split(/[\s,]+/).map(Number) : undefined }) : E(x, y, rx, ry, fill.length === 4 ? '#' + [...fill.slice(1)].map((c) => c + c).join('') : fill, 0, op); }
      else if (tag === 'rect') n = R(+(a.x || 0), +(a.y || 0), +a.width, +a.height, fill, +(a.rx || 0), { a: op });
      if (n) top.push(wrapT(a.transform, n)); }
    svgs.set(s, root); if (svgs.size > 400) svgs.clear(); return root;
  }
  const V = (s) => ({ k: 'svg', s });
  // ---------- painting a piece once ----------
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, Math.ceil(w)); c.height = max(1, Math.ceil(h)); return c; };
  function bake(list, [x, y, w, h], q, how = 1) { // how: 1 = with outline and rim, 0 = plain, 2 = soft (no outline)
    const W = Math.ceil(w * q), H = Math.ceil(h * q), c = cvs(W, H), g = c.getContext('2d'); g.setTransform(q, 0, 0, q, -x * q, -y * q); paint(g, list, how === 0); g.setTransform(1, 0, 0, 1, 0, 0); if (!how) return c;
    const tint = (col) => { const t = cvs(W, H), k = t.getContext('2d'); k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, W, H); return t; }, dark = tint(DK);
    const rim = (dx, dy, col, a) => { const t = tint(col), k = t.getContext('2d'); k.globalCompositeOperation = 'destination-out'; k.drawImage(dark, dx * q, dy * q); g.globalAlpha = a; g.globalCompositeOperation = 'source-atop'; g.drawImage(t, 0, 0); g.globalAlpha = 1; t.width = 0; };
    rim(-2, -2, '#241433', 0.2); rim(1.3, 1.5, '#fffbe0', 0.4);
    const lg = g.createLinearGradient(0, 0, W * 0.5, H); lg.addColorStop(0, 'rgba(255,250,215,.16)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(30,20,70,.13)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lg; g.fillRect(0, 0, W, H);
    if (how === 1) { g.globalCompositeOperation = 'destination-over'; const r = max(1, 1.05 * q); g.globalAlpha = 0.9; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.drawImage(dark, cos(a) * r, sin(a) * r); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; dark.width = 0; return c;
  }
  // ---------- drawing straight onto the scene ----------
  const line = (g, pts, w, c) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const curve = (g, pts, w, c) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const e = pts[pts.length - 1]; g.lineTo(e[0], e[1]); if (w) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); } };
  const limb = (g, pts, w, c, dk = 0.76) => { g.lineCap = g.lineJoin = 'round'; line(g, pts, w + 2.3, DK); line(g, pts, w, sh(c, dk)); g.save(); g.translate(-w * 0.09, -w * 0.07); line(g, pts, w * 0.74, c); g.translate(-w * 0.14, -w * 0.1); line(g, pts, w * 0.2, sh(c, 1.18)); g.restore(); };
  const ell = (g, x, y, rx, ry, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0.01, rx), max(0.01, ry), r, 0, TAU); g.fillStyle = c; g.fill(); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  // ---------- faces ----------
  const EY = {
    open: (g, s, F, k) => { const r = F.er || 1; if (k) return EY.shut(g, s, F); ell(g, 0, 0, 2.9 * r, 3.9 * r, '#2a1a16'); ell(g, 0.9, -1.4 * r, 1.15 * r, 1.3 * r, '#fff'); ell(g, -0.9, 1.5 * r, 0.7 * r, 0.7 * r, 'rgba(255,255,255,.5)'); if (F.w) { g.lineWidth = 1.5; g.strokeStyle = '#2a1a16'; g.stroke(pa(s < 0 ? 'M-2 -3.400L-5 -5.200M-2.800 -1.600L-5.800 -2.400' : 'M2 -3.400L5 -5.200M2.800 -1.600L5.800 -2.400')); } },
    wide: (g, s, F) => { ell(g, 0, 0, 5.4, 6.2, '#fff'); g.lineWidth = 1.2; g.strokeStyle = '#2a1a16'; g.stroke(); ell(g, 0, 0, 2, 2.4, '#2a1a16'); ell(g, 0.7, -0.9, 0.8, 0.8, '#fff'); },
    happy: (g) => { g.lineWidth = 2.4; g.strokeStyle = '#2a1a16'; g.lineCap = 'round'; g.stroke(pa('M-4.300 1.900Q0 -5.200 4.300 1.900')); }, shut: (g) => { g.lineWidth = 2.1; g.strokeStyle = '#2a1a16'; g.lineCap = 'round'; g.stroke(pa('M-4 -.6Q0 3 4 -.6')); },
    x: (g, s) => { g.lineWidth = 2.4; g.strokeStyle = '#2a1a16'; g.lineCap = g.lineJoin = 'round'; g.stroke(pa(s < 0 ? 'M-4 -3L3 0L-4 3' : 'M4 -3L-3 0L4 3')); },
    fierce: (g, s) => { ell(g, 0, 0, 4.6, 4.6, '#fff'); ell(g, 0, 0.4, 2.2, 2.6, '#2a1a16'); g.lineWidth = 2.6; g.strokeStyle = '#2a1a16'; g.lineCap = 'round'; g.stroke(pa(s < 0 ? 'M-5.500 -5L4.500 -2.200' : 'M5.500 -5L-4.500 -2.200')); },
    calm: (g, s, F) => { g.lineWidth = 2; g.strokeStyle = '#2a1a16'; g.lineCap = 'round'; g.stroke(pa('M-4.200 -.8Q0 -2.600 4.200 -.8')); ell(g, 0, 0.4, 2.2, 1.9, '#2a1a16'); },
  };
  const MTH = {
    smile: [['l', 'M-5 -1.500Q0 3.600 5 -1.500', 2]], grin: [['f', 'M-7.600 -3.800Q0 -2 7.600 -3.800Q6.800 6 0 6Q-6.800 6 -7.600 -3.800Z', '#7a2420'], ['f', 'M-6.900 -3.500Q0 -1.800 6.900 -3.500L6.400 -.9Q0 .8 -6.400 -.9Z', '#fff'], ['f', 'M-3.900 3.500Q0 1.500 3.900 3.500Q2 5.700 0 5.700Q-2 5.700 -3.900 3.500Z', '#e8566a']],
    yell: [['f', 'M-6.600 -4.600Q0 -7.600 6.600 -4.600Q8.400 8 0 8.400Q-8.400 8 -6.600 -4.600Z', '#6a1f1c'], ['f', 'M-5.600 -4.600Q0 -6.600 5.600 -4.600L5.200 -2.300H-5.200Z', '#fff'], ['f', 'M-4 5Q0 1.800 4 5Q3 7.900 0 7.900Q-3 7.900 -4 5Z', '#e8566a']],
    o: [['f', 'M0 -3.600A3.400 4.300 0 1 0 .01 -3.600Z', '#6a1f1c']], sad: [['l', 'M-4.600 2Q0 -3 4.600 2', 2]], flat: [['l', 'M-4 0H4', 2]], sing: [['f', 'M0 -4.600A4.600 5.400 0 1 0 .01 -4.600Z', '#6a1f1c'], ['f', 'M-3 4Q0 1.600 3 4Q1.600 5.900 0 5.900Q-1.600 5.900 -3 4Z', '#e8566a']],
    grit: [['f', 'M-6.800 -3.600H6.800V4H-6.800Z', '#4a1512'], ['f', 'M-5.900 -2.700H5.900V3.100H-5.900Z', '#fff'], ['l', 'M-3 -2.700V3.100M0 -2.700V3.100M3 -2.700V3.100M-5.900 .2H5.900', 0.7, '#a89a92']], lip: [['f', 'M-4.600 -.4Q-2 -2.600 0 -1.400Q2 -2.600 4.600 -.4Q2 2.600 0 2.600Q-2 2.600 -4.600 -.4Z', '#c8323f'], ['l', 'M-4 -.2Q0 1 4 -.2', 0.9, '#7a1a22']],
    blow: [['f', 'M0 -2.400A2.300 2.600 0 1 0 .01 -2.400Z', '#6a1f1c']],
  };
  function face(g, F, p, t, sd) { // around the middle of the head; p.turn -1..1 looks left / right
    const tn = p.turn || 0, e = p.e || 'open', m = p.m || 'smile', ex = F.ex || 8.2, ey = F.ey || 0, dx = tn * 6, bl = e === 'open' && ((t * 0.31 + sd * 3.7) % 1) > 0.965 ? 1 : 0, br = F.brow === undefined ? 2.2 : F.brow;
    g.lineCap = g.lineJoin = 'round';
    if (!F.nb) for (const s of [-1, 1]) { g.globalAlpha = (e === 'happy' ? 0.42 : 0.26) * (F.blush || 1); ell(g, s * (ex + 5.2) + dx * 0.8, ey + 6.6, 3.9, 2.4, '#f0604f'); } g.globalAlpha = 1;
    for (const s of [-1, 1]) { const k = 1 - max(0, tn * s) * 0.24, x = s * ex + dx; g.save(); g.translate(x, ey); g.scale(k * (F.es || 1), F.es || 1); (EY[e] || EY.open)(g, s, F, bl); g.restore(); if (br && e !== 'fierce') { const b = p.b || 0, by = ey - (F.by || 7.9); g.lineWidth = br; g.strokeStyle = F.bc || '#2a1a16'; g.beginPath(); g.moveTo(x - 4.6 * k, by + (s < 0 ? -b : b) * 0.35); g.quadraticCurveTo(x, by - 2.2, x + 4.6 * k, by + (s < 0 ? b : -b) * 0.35); g.stroke(); } }
    ell(g, dx * 1.3, ey + 5.4, 2, 1.5, sh(F.skin, 0.72)); const my = ey + 12.2, M = MTH[m] || MTH.smile, op = m === 'yell' || m === 'sing' ? 0.86 + 0.2 * abs(sin(t * 7 + sd)) : 1; g.save(); g.translate(dx * 1.05, my); g.scale((1 - abs(tn) * 0.12) * (F.ms || 1), (F.ms || 1) * op);
    for (const [k, d, a, col] of (F.lip && m === 'smile' ? MTH.lip : M)) { if (k === 'f') { g.fillStyle = a; g.fill(pa(d)); } else { g.lineWidth = a; g.strokeStyle = col || '#2a1a16'; g.stroke(pa(d)); } } g.restore();
    if (F.mark) F.mark(g, dx, ey, t); // moustache, beard, paint: each figure its own
  }
  function hand(g, x, y, a, c, open, side, w = 1, nail) { // a = direction of the fingers; open: 0 fist, 1 spread, 2 dancer's bent fingers
    const ux = cos(a), uy = sin(a); if (!open) { ell(g, x + ux * 1.6, y + uy * 1.6, 5.7 * w, 5.7 * w, DK); ell(g, x + ux * 1.6, y + uy * 1.6, 4.6 * w, 4.6 * w, c); ell(g, x + ux * 1.6 - 1, y + uy * 1.6 - 1.2, 2, 1.7, sh(c, 1.16)); return; }
    const fg = open === 2 ? [-0.9, -0.45, -0.05, 0.3] : [-0.6, -0.2, 0.2, 0.6], len = open === 2 ? [5.4, 7.6, 8.4, 8] : [6.6, 8, 8, 6.8], F = fg.map((f, i) => { const b = a + f * side, bx = x + cos(b) * 2.4, by = y + sin(b) * 2.4, cb = open === 2 ? 0.5 * side : 0; return [[bx, by], [x + cos(b) * len[i] * 0.66, y + sin(b) * len[i] * 0.66], [x + cos(b - cb) * len[i] * w, y + sin(b - cb) * len[i] * w]]; }), th = [[x, y], [x + cos(a + 1.35 * side) * 5.4, y + sin(a + 1.35 * side) * 5.4]];
    if (nail) F.forEach((f) => { const [p, q] = [f[1], f[2]], m = hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [q[0] + (q[0] - p[0]) / m * 9, q[1] + (q[1] - p[1]) / m * 9 - 1.5]; line(g, [q, e], 4, DK); line(g, [q, e], 2, nail); }); F.forEach((f) => line(g, f, 5, DK)); line(g, th, 5, DK); ell(g, x, y, 5.9 * w, 5.9 * w, DK); F.forEach((f) => line(g, f, 2.8, c)); line(g, th, 2.9, c); ell(g, x, y, 4.8 * w, 4.8 * w, c); ell(g, x - 1.2, y - 1.2, 2.2, 1.8, sh(c, 1.14));
  }
  // ---------- figures: every character brings its own head, body and skirt pictures and its own proportions ----------
  // F: skin, head / body (piece names), hy (neck to middle of head), bh (hips to neck), sw (half shoulder), hw (half hip), ua / fa (arm lengths), aw (arm width), sl {c, n (0..1 how far), w}, leg (length of one part), lw, pa (trouser colour), shoe, sk {c, w0, w1, len, hem:[[from,c],..], pat}, ring (bangle colour)
  const ik = (ax, ay, bx, by, l1, l2, s) => { let dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || 0.01; const m = (l1 + l2) * 0.999; if (d > m) { dx *= m / d; dy *= m / d; d = m; } const a = Math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), b = atan2(dy, dx) + a * s; return [[ax + cos(b) * l1, ay + sin(b) * l1], [ax + dx, ay + dy]]; };
  function fig(s, F, x, y, k, p) {
    const g = s.g, t = s.t, sd = F.sd || (F.sd = rnd(x * 0.7 + 3)), LG = F.leg || 15, lw = F.lw || 9, sq = p.sq || 0, up = p.up || 0, lean = (p.lean || 0) * D, hw = F.hw || 7, bh = F.bh || 37, sw = F.sw || 14;
    g.save(); g.translate(x, y); if (p.rot) { const c = (p.rc === undefined ? 50 : p.rc) * k; g.translate(0, -up * k - c); g.rotate(p.rot * D); g.translate(0, up * k + c); } g.scale(p.fl ? -k : k, k); g.lineCap = g.lineJoin = 'round';
    if (!p.ns) { const a = max(0.3, 1 - up / 90); g.globalAlpha = 0.25; ell(g, (p.sx || 0) + 2, 1, (F.shw || 24) * a, 5.4 * a, s.shadow || '#16352a'); g.globalAlpha = 1; }
    const px = p.hx || 0, py = -up - LG * 2 * (1 - 0.46 * sq) - 1, A = p.a || [-hw - 1, 0], Z = p.z || [hw + 1, 0], sg = p.side; // feet: [x, height]
    const hipA = [px - hw * 0.72, py], hipZ = [px + hw * 0.72, py], [kA, fA] = ik(...hipA, A[0], -up - 3 - (A[1] || 0), LG, LG, sg ? -1 : 1), [kZ, fZ] = ik(...hipZ, Z[0], -up - 3 - (Z[1] || 0), LG, LG, -1);
    const foot = (f, kn, sx, fa) => { const c = F.shoe || F.skin, d = sg ? 1 : sx, r = (fa || 0) * D; g.save(); g.translate(f[0], f[1] + 0.5); g.rotate(d > 0 ? r : -r); const w = F.shoe ? 1.12 : 1; ell(g, d * 2.6, 0.4, 7.2 * w, 4.5 * w, DK); ell(g, d * 2.6, 0.2, 6 * w, 3.3 * w, c); ell(g, d * 2 - 0.5, -0.9, 3.4 * w, 1.2, sh(c, 1.22)); if (F.sole) line(g, [[d * 2.6 - 5, 3], [d * 2.6 + 5.4, 3]], 1.8, F.sole); g.restore(); };
    const leg = (h, kn, f, sx, fa, dim) => { const c = F.pa || F.skin; if (F.pa && F.pl) { const q = F.pl; foot(f, kn, sx, fa); limb(g, [h, kn, f], lw - 1.5, sh(F.skin, dim)); limb(g, q < 1 ? [h, [h[0] + (kn[0] - h[0]) * q, h[1] + (kn[1] - h[1]) * q]] : [h, kn, [kn[0] + (f[0] - kn[0]) * (q - 1), kn[1] + (f[1] - kn[1]) * (q - 1)]], lw + 2.4, sh(c, dim)); } else { foot(f, kn, sx, fa); limb(g, [h, kn, f], lw, sh(c, dim)); } if (F.ank) { const u = 0.8, a = [kn[0] + (f[0] - kn[0]) * u, kn[1] + (f[1] - kn[1]) * u]; line(g, [[a[0] - lw * 0.55, a[1]], [a[0] + lw * 0.55, a[1]]], 4, DK); line(g, [[a[0] - lw * 0.5, a[1]], [a[0] + lw * 0.5, a[1]]], 2.4, F.ank); } };
    const cx = px + sin(lean) * bh, cy = py - cos(lean) * bh, shp = (sx) => { const u = bh - (F.sy || 6), ox = sx * sw * (1 - abs(p.turn || 0) * 0.16), a = lean + (p.roll || 0) * D; return [px + sin(lean) * u + cos(a) * ox, py - cos(lean) * u + sin(a) * ox]; }, ua = F.ua || 17, fa = F.fa || 16, aw = F.aw || 7.6;
    const arm = (sx, v, hd, prop) => { const S0 = shp(sx); let a1, a2, el, h;
      if (v.length === undefined) { // reach for a point: at = on the stage, lo = measured from the feet of this person; st = how far the arm may stretch, b = elbow side
        const q = v.at ? [(v.at[0] - x) / k * (p.fl ? -1 : 1), (v.at[1] - y) / k] : v.lo, d = hypot(q[0] - S0[0], q[1] - S0[1]), z = max(1, min(v.st || 1.15, d / (ua + fa) * 1.002)); [el, h] = ik(S0[0], S0[1], q[0], q[1], ua * z, fa * z, (v.b || 1) * sx); a2 = atan2(h[0] - el[0], h[1] - el[1]); v = [0, 0, v.w || 0, v.h || 1]; }
      else { a1 = (v[0] * sx) * D + lean * 0.5; a2 = a1 + v[1] * sx * D; el = [S0[0] + sin(a1) * ua, S0[1] + cos(a1) * ua]; h = [el[0] + sin(a2) * fa, el[1] + cos(a2) * fa]; } const dir = PI / 2 - a2 + (v[2] || 0) * sx * -D, c = F.skin, sl = F.sl;
      const pr = prop && (() => { g.save(); g.translate(h[0], h[1]); g.scale(sx, 1); const o = typeof prop === 'object' ? prop : { n: prop }; g.rotate(((o.fix ? 0 : (PI / 2 - dir) * sx) + (o.r || 0) * D)); if (o.f) o.f(g); else s.raw(o.n, 0, 0, o.k || 1); g.restore(); }), pb = prop && prop.front; if (pr && !pb) pr();
      limb(g, [S0, el, h], aw, c); if (sl) { const n = sl.n === undefined ? 0.5 : sl.n, q = n * 2, e2 = q <= 1 ? [S0, [S0[0] + (el[0] - S0[0]) * q, S0[1] + (el[1] - S0[1]) * q]] : [S0, el, [el[0] + (h[0] - el[0]) * (q - 1), el[1] + (h[1] - el[1]) * (q - 1)]]; limb(g, e2, sl.w || aw + 3.4, sl.c); if (sl.cuff) { const e = e2[e2.length - 1], o = e2[e2.length - 2], m = hypot(e[0] - o[0], e[1] - o[1]) || 1, nx = (e[1] - o[1]) / m, ny = -(e[0] - o[0]) / m, w2 = (sl.w || aw + 3.4) / 2; g.lineCap = 'butt'; line(g, [[e[0] - nx * w2, e[1] - ny * w2], [e[0] + nx * w2, e[1] + ny * w2]], 3.2, sl.cuff); g.lineCap = 'round'; } }
      if (F.ring) { const u = 0.74, a = [el[0] + (h[0] - el[0]) * u, el[1] + (h[1] - el[1]) * u], nx = cos(a2), ny = -sin(a2); g.lineCap = 'butt'; line(g, [[a[0] - nx * (aw / 2 + 1.2), a[1] - ny * (aw / 2 + 1.2)], [a[0] + nx * (aw / 2 + 1.2), a[1] + ny * (aw / 2 + 1.2)]], 5.4, DK); line(g, [[a[0] - nx * (aw / 2 + 0.3), a[1] - ny * (aw / 2 + 0.3)], [a[0] + nx * (aw / 2 + 0.3), a[1] + ny * (aw / 2 + 0.3)]], 3.6, F.ring); g.lineCap = 'round'; }
      hand(g, h[0], h[1], dir, c, hd === undefined ? (prop ? 0 : 1) : hd, sx * (v[3] || 1), 1, F.nail); if (pr && pb) pr(); return h; };
    const l = p.l || [14, 8], r = p.r || [14, 8], H = {};
    if (p.back) p.back(g, px, py, cx, cy); if (F.cape) F.cape(g, t, px, py, cx, cy, p);
    if (F.hb) { g.save(); g.translate(cx + (p.hdx || 0), cy + (p.hdy || 0)); g.rotate(lean * 0.5 + (p.tilt || 0) * D); s.raw(F.hb, 0, 0); g.restore(); }
    if (p.lz) H.l = arm(-1, l, p.ol, p.pl); if (p.rz) H.r = arm(1, r, p.or, p.pr);
    const fa1 = p.fa || 0, fz = p.fz || 0; if (sg) { leg(hipA, kA, fA, -1, fa1, 0.84); leg(hipZ, kZ, fZ, 1, fz, 1); } else { leg(hipA, kA, fA, -1, fa1, 1); leg(hipZ, kZ, fZ, 1, fz, 0.94); }
    const sk = F.sk; if (sk) { const w0 = sk.w0 || hw + 5.5, len = sk.len || LG * 2 - 5, lo = min(fA[0], fZ[0], kA[0], kZ[0]), hi = max(fA[0], fZ[0], kA[0], kZ[0]), w1 = sk.w1 || w0 + 1.5, by = min(py + len, max(fA[1], fZ[1]) - 1), sy2 = p.sway || 0, xl = min(px - w1, lo - 6) + sy2, xr = max(px + w1, hi + 6) + sy2, my = (py + by) / 2, kx0 = min(px - w0, kA[0] - 6, xl * 0.4 + (px - w0) * 0.6), kx1 = max(px + w0, kZ[0] + 6, xr * 0.4 + (px + w0) * 0.6);
      const sp = () => { g.beginPath(); g.moveTo(px - w0, py - 5); g.bezierCurveTo(px - w0 - 1, py + 3, kx0, my - 3, xl, by - 2); g.quadraticCurveTo((xl + xr) / 2, by + 4 + (sk.rd || 0), xr, by - 2); g.bezierCurveTo(kx1, my - 3, px + w0 + 1, py + 3, px + w0, py - 5); g.closePath(); }; sp(); g.lineWidth = 2.3; g.strokeStyle = DK; g.stroke(); const lg = g.createLinearGradient(xl, 0, xr, 6); lg.addColorStop(0, sh(sk.c, 1.14)); lg.addColorStop(0.5, sk.c); lg.addColorStop(1, sh(sk.c, 0.74)); g.fillStyle = lg; g.fill(); g.save(); sp(); g.clip();
      if (sk.pat) { const im = s.pat(sk.pat); g.save(); g.translate(px + sy2 * 0.5, py); g.transform(1, 0, sy2 / 60, 1, 0, 0); g.globalAlpha = sk.pa || 1; g.fillStyle = im; g.fillRect(-60, -10, 120, 80); g.restore(); } if (sk.hem) for (const [v, c, h] of sk.hem) { g.fillStyle = c; const yy = py + (by - py) * v; g.beginPath(); g.moveTo(xl - 4, yy); g.quadraticCurveTo((xl + xr) / 2, yy + 4, xr + 4, yy); g.lineTo(xr + 4, yy + (h || 2.4)); g.quadraticCurveTo((xl + xr) / 2, yy + 4 + (h || 2.4), xl - 4, yy + (h || 2.4)); g.fill(); }
      g.globalAlpha = 0.2; g.fillStyle = '#1a0d22'; g.beginPath(); g.moveTo(px + w0 * 0.4, py - 6); g.quadraticCurveTo(px + w0 * 0.3, my, xr - (xr - xl) * 0.2, by + 6); g.lineTo(xr + 8, by + 6); g.lineTo(xr + 8, py - 6); g.fill(); g.globalAlpha = 1; if (sk.f) sk.f(g, px, py, xl, xr, by, t, p); g.restore(); }
    if (F.grass) grass(g, F.grass, px, py, t, p, sd);
    g.save(); g.translate(px, py); g.rotate(lean); if (p.roll) g.transform(1, p.roll * D * 0.5, 0, 1, 0, 0); const br = 1 + sin(t * 2.4 + sd * 9) * 0.012; g.scale((1 - abs(p.turn || 0) * 0.06) * br, 1); s.raw(F.body, 0, 0); g.restore();
    const hx = cx + (p.hdx || 0), hy = cy + (p.hdy || 0), hm = F.hy || 23; if (!F.nn) limb(g, [[cx, cy + 3], [hx, hy - 5]], F.nw || 8, sh(F.skin, 0.9));
    if (F.neck) F.neck(g, cx, cy, t, p);
    const headOn = () => { g.save(); g.translate(hx, hy); g.rotate(lean * 0.4 + (p.tilt || 0) * D + sin(t * 1.3 + sd * 7) * 0.02); if (p.hk) g.scale(1, p.hk); s.raw(F.head, 0, 0); g.translate(0, -hm); if (!F.nf) face(g, F, p, t, sd); g.restore(); if (F.top) { g.save(); g.translate(hx, hy); g.rotate(lean * 0.4 + (p.tilt || 0) * D); F.top(g, t, p); g.restore(); } };
    if (p.af) { if (!p.lz) H.l = arm(-1, l, p.ol, p.pl); if (!p.rz) H.r = arm(1, r, p.or, p.pr); headOn(); } else { headOn(); if (!p.lz) H.l = arm(-1, l, p.ol, p.pl); if (!p.rz) H.r = arm(1, r, p.or, p.pr); }
    if (p.over) p.over(g, H, [hx, hy], [px, py]); g.restore(); H.hd = [x + (p.fl ? -hx : hx) * k, y + (hy - hm) * k]; for (const q of ['l', 'r']) if (H[q]) H[q] = [x + (p.fl ? -H[q][0] : H[q][0]) * k, y + H[q][1] * k]; return H;
  }
  function grass(g, c, px, py, t, p, sd) { const n = c.n || 17, W = c.w || 15, len = c.len || 24, sw = (p.sway || 0) * 0.9; for (const [w, col] of [[6.4, DK], [4.4, null]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, x0 = px + u * W * 0.86, x1 = px + u * W * 1.5 + sw + sin(t * 5 + i * 1.7 + sd * 9) * 1.6, l = len * (1 - 0.1 * abs(u)) + (i % 3) * 1.6; g.beginPath(); g.moveTo(x0, py - 4); g.quadraticCurveTo(x0 + u * 4, py + l * 0.5, x1, py + l); g.lineWidth = w * (col ? 1 : 0.9); g.strokeStyle = col || (c.c || ['#e6c57c', '#c99f52', '#f0d898'])[i % (c.c ? c.c.length : 3)]; g.stroke(); } line(g, [[px - W * 0.92, py - 4], [px + W * 0.92, py - 4]], 7, DK); line(g, [[px - W * 0.88, py - 4], [px + W * 0.88, py - 4]], 4.6, c.b || '#a8642e'); }
  // ---------- scenes ----------
  const DEF = {}, reg = new Map(), live = []; let seq = 0, on = 0;
  const def = (id, d) => { DEF[id] = d; }, has = (id) => !!DEF[id];
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), io = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) * (1 - k), inn = (k) => k * k, back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, mix = (a, b, k) => a + (b - a) * k, osc = (t, f = 1, o = 0) => sin((t * f + o) * TAU), tri = (x) => abs(((x % 2) + 2) % 2 - 1), hop = (x) => { const u = ((x % 1) + 1) % 1; return 4 * u * (1 - u); };
  function make(id, cv, o) {
    const d = DEF[id], s = { id, d, o: o || {}, cv, g: cv.getContext('2d'), t: 0, n: 0, pics: null, baked: {}, pats: {}, mem: {}, born: performance.now() };
    s.raw = (n, x, y, k = 1) => { let b = s.baked[n]; if (!b) { const f = s.pics[n]; if (!f) return; const q = s.q * (f[2] || 1); b = s.baked[n] = { c: bake(f[0], f[1], q, f[3] === undefined ? 1 : f[3]), b: f[1] }; } const B0 = b.b; s.g.drawImage(b.c, x + B0[0] * k, y + B0[1] * k, B0[2] * k, B0[3] * k); };
    s.put = (n, x, y, p = {}) => { const g = s.g; g.save(); g.translate(x, y); if (p.r) g.rotate(p.r * D); const k = p.k === undefined ? 1 : p.k; g.scale(k * (p.kx || 1) * (p.fl ? -1 : 1), k * (p.ky || 1)); if (p.skx) g.transform(1, 0, p.skx, 1, 0, 0); if (p.a !== undefined) g.globalAlpha *= max(0, p.a); s.raw(n, 0, 0); g.restore(); };
    s.pat = (n) => { let c = s.pats[n]; if (!c) { const [list, w, h] = s.pt[n], q = 2, t = cvs(w * q, h * q), k = t.getContext('2d'); k.scale(q, q); paint(k, list, 1); c = s.pats[n] = s.g.createPattern(t, 'repeat'); c.setTransform(new DOMMatrix([1 / q, 0, 0, 1 / q, 0, 0])); } return c; };
    s.fig = (n, x, y, k, p) => fig(s, typeof n === 'string' ? s.figs[n] : n, x, y, k, p || {});
    s.ground = (x, y, rx, ry, a = 0.25) => { s.g.globalAlpha = a; ell(s.g, x, y, rx, ry, s.shadow || '#16352a'); s.g.globalAlpha = 1; };
    // one drawing per step of a dance, then stamped many times: for very big crowds
    s.frames = (n, N0, box, k, f) => { let c = s.mem['fr' + n]; if (!c) { c = s.mem['fr' + n] = Array.from({ length: N0 }, (_, i) => { const q = s.q * k, cc = cvs(box[2] * q, box[3] * q), g0 = s.g, t0 = s.t; s.g = cc.getContext('2d'); s.g.setTransform(q, 0, 0, q, -box[0] * q, -box[1] * q); s.t = i / N0; f(i / N0); s.g = g0; s.t = t0; return cc; }); } return c; };
    s.stamp = (n, i, box, x, y, k = 1, fl) => { const c = s.mem['fr' + n], im = c[((Math.round(i) % c.length) + c.length) % c.length], g = s.g; if (fl) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(im, box[0] * k, box[1] * k, box[2] * k, box[3] * k); g.restore(); } else g.drawImage(im, x + box[0] * k, y + box[1] * k, box[2] * k, box[3] * k); };
    // the president of a player, acting in this scene (o = clothes, act = name of an act or key poses)
    s.boss = (key, look, act, x, y, w, o2 = {}) => { let a = s.mem['b' + key]; if (!a) { const q = { ...look }; if (!q.fk && !q.apron && q.shirt) q.wr = FOLK.wear(q); if (o2.hr) q.hr = o2.hr; if (o2.hl) q.hl = o2.hl; if (o2.hrot) q.hrot = o2.hrot; if (o2.over) q.over = o2.over; a = s.mem['b' + key] = { q, st: ACTOR.make({ seed: rnd(key.length + x) }), i: 0, kt: 0, fresh: 1, act: null }; a.st.sd = rnd(x + 2) * 6; } const A1 = typeof act === 'string' ? ACTS.A[act] || ACTS.A.stand : act; if (a.act !== A1) { a.act = A1; a.i = 0; a.kt = 0; a.fresh = 1; } const st = a.st, dt = s.dt; a.kt += dt; if (A1.k.length > 1 && a.kt >= A1.k[a.i][0]) { a.kt -= A1.k[a.i][0]; a.i = a.i + 1 >= A1.k.length ? A1.loop || 0 : a.i + 1; a.fresh = 1; } const k = A1.k[a.i][1]; let p = { ...ACTOR.BASE, ...k, ...(o2.more || {}) }; if (o2.fl) p = ACTOR.mir(p); if (k.cyc || A1.cyc) st.ph += dt * TAU * (k.cyc || A1.cyc); if (a.fresh) { a.fresh = 0; if (k.jump) st.va = sqrt(2 * 620 * k.jump); if (k.land) st.land = 0.8; } const e = p.e || 'open', m = p.m || 'smile'; if (st.face[0] !== e || st.face[1] !== m) { st.face = [e, m]; st.ft = st.t; } st.t += dt; st.blink -= dt; if (st.blink < 0) st.blink = 1.6 + rnd(s.n) * 3; st.shut = st.blink < 0.11 ? 1 : 0; const n = max(1, min(8, Math.ceil(dt * 125))); for (let i = 0; i < n; i++) ACTOR.step(st, p, dt / n, st.t); const u = w / 132, g = s.g; g.save(); g.translate(x, y); g.scale(u, u); a.q.mirror = o2.fl; if (o2.ns) a.q.noshadow = 1; ACTOR.person(g, a.q, st, p); g.restore(); g.save(); g.translate(x, y); g.scale(u, u); ACTOR.bits(g, st, p, dt); g.restore(); };
    return s;
  }
  function size(s) {
    const cv = s.cv, w = cv.clientWidth || s.o.w || 364, h = cv.clientHeight || s.o.h || 250, dpr = s.o.dpr || min(ACTS.low ? 1.5 : 2, window.devicePixelRatio || 1); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); s.u = h / 250; s.q = s.u * dpr; s.W = w / s.u; s.X = s.W / 2;
    const d = s.d; s.pics = typeof d.pics === 'function' ? d.pics(s) : d.pics || {}; s.figs = typeof d.figs === 'function' ? d.figs(s) : d.figs || {}; s.pt = typeof d.pat === 'function' ? d.pat() : d.pat || {}; for (const k in s.figs) { const F = s.figs[k]; if (F.pics) for (const n in F.pics) s.pics[k + '_' + n] = F.pics[n]; if (F.head === undefined) F.head = k + '_head'; if (F.body === undefined) F.body = k + '_body'; if (F.pics && F.pics.hb && !F.hb) F.hb = k + '_hb'; }
    s.shadow = d.shadow; const lay = (f, how) => { const c = cvs(cv.width, cv.height), g = c.getContext('2d'); if (how === 1) { const b = bake(f, [-s.X, 0, s.W, 250], s.q, 1); g.drawImage(b, 0, 0); b.width = 0; } else { g.setTransform(s.q, 0, 0, s.q, s.X * s.q, 0); paint(g, f, how === 2); } return c; };
    const c = cvs(cv.width, cv.height), g = c.getContext('2d'); g.setTransform(s.q, 0, 0, s.q, s.X * s.q, 0);
    if (d.sky) { const k = g.createLinearGradient(0, 0, 0, d.hz || 170); d.sky.forEach((q, i) => k.addColorStop(i / (d.sky.length - 1), q)); g.fillStyle = k; g.fillRect(-s.X - 1, 0, s.W + 2, 250); } if (d.back) paint(g, d.back(s), d.flatBack ? 1 : 0); if (d.mid) { const m = lay(d.mid(s), 1); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, 0, 0); m.width = 0; } s.bg = c; if (d.front) s.fg = lay(d.front(s), 1); if (d.init) d.init(s);
  }
  function frame(s, dt) {
    if (!s.bg) { size(s); s.t = 0; dt = 0.001; } s.dt = dt; s.t += dt; s.n++; const g = s.g, d = s.d; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(s.bg, 0, 0); g.setTransform(s.q, 0, 0, s.q, s.X * s.q, 0); g.lineCap = g.lineJoin = 'round'; g.imageSmoothingQuality = 'medium';
    if (s.shake) { const a = s.shake; g.translate(sin(s.t * 61) * a, cos(s.t * 53) * a * 0.7); s.shake = a < 0.1 ? 0 : a * (1 - min(0.9, dt * 6)); }
    d.draw(s, g, s.t); if (s.fg) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(s.fg, 0, 0); g.setTransform(s.q, 0, 0, s.q, s.X * s.q, 0); } if (d.over) d.over(s, g, s.t); if (s.o.boss !== undefined && d.boss) { const [x, y, w, act, fl] = d.boss; s.boss('pl', boss(s.o.boss), act || 'dance', x < 0 ? max(-s.X + 34, x) : min(s.X - 34, x), y, w || 104, { fl }); }
  }
  const free = (s) => { [s.bg, s.fg, s.cv].forEach((c) => { if (c) c.width = c.height = 0; }); for (const k in s.baked) s.baked[k].c.width = 0; for (const k in s.mem) if (k.startsWith('fr')) s.mem[k].forEach((c) => { c.width = 0; }); };
  function tick(dt) {
    for (const [id, a] of reg) { const cv = document.getElementById(id); if (!cv) { if (performance.now() - a.born > 4000) reg.delete(id); continue; } reg.delete(id); live.push(make(a.id, cv, a.o)); }
    for (let i = live.length - 1; i >= 0; i--) { const s = live[i]; if (!s.cv.isConnected) { live.splice(i, 1); free(s); continue; } if (s.still) continue; try { frame(s, dt); if (reduced()) { for (let k = 0; k < 40; k++) { s.t += 0.05; } frame(s, 0.016); s.still = 1; } } catch (e) { console.warn('show ' + s.id + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); live.splice(i, 1); } }
    return live.length || reg.size ? undefined : false;
  }
  function html(id, o) { const h = 'sw' + ++seq; reg.set(h, { id, o: o || {}, born: performance.now() }); if (!on) { on = 1; ACTS.also((dt) => { const r = tick(dt); if (r === false) on = 0; return r; }); } return `<canvas id="${h}" class="shw" style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas>`; }
  // a still picture of a scene (for lists)
  function snap(id, w, h, t = 1.6, o = {}) { const cv = cvs(1, 1), s = make(id, cv, { w, h, dpr: 2, ...o }); size(s); s.t = t - 0.02; for (let k = 0; k < 2; k++) frame(s, 0.01); const c = cvs(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0); free(s); return c; }
  return { P, L, E, R, G, C, B, T, V, N, rnd, def, has, html, snap, DEF, K: { sin, cos, abs, min, max, PI, TAU, D, DK, sh, line, curve, limb, ell, poly, pa, hand, face, clamp, seg, io, out, inn, back, mix, osc, tri, hop, paint, hypot, atan2, floor }, live };
})();
