// ===== Coins and notes that behave like things: they gush up, spin, fall, bounce, roll and pile up =====
const COINS = (() => {
  const reg = new Map(), live = []; let seq = 0; const R = (a, b) => a + Math.random() * (b - a), GRAV = 1150;
  function html(o) { const id = 'cn' + ++seq; reg.set(id, { o, born: performance.now() }); if (!on) { on = 1; ACTS.also((dt) => { const r = tick(dt); if (r === false) on = 0; return r; }); } const c = (i, k) => `<canvas id="${i}" class="${k}" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;${o.style || ''}"></canvas>`; return o.k === 'gush' ? c(id, 'coinB') + c(id + 'f', 'coinC') : c(id, 'coinC'); }
  let on = 0;
  function tick(dt) {
    for (const [id, a] of reg) { const cv = document.getElementById(id); if (!cv) { if (performance.now() - a.born > 4000) reg.delete(id); continue; } reg.delete(id); const d = Math.min(1.5, window.devicePixelRatio || 1); a.W = cv.clientWidth || 300; a.H = cv.clientHeight || 200; cv.width = a.W * d; cv.height = a.H * d; a.cv = cv; a.g = cv.getContext('2d'); a.f = document.getElementById(id + 'f'); if (a.f) { a.f.width = cv.width; a.f.height = cv.height; a.fg = a.f.getContext('2d'); } a.d = d; a.t = 0; a.c = []; a.sp = []; a.pile = new Float32Array(64 * 3); a.left = a.o.n; a.next = a.o.wait || 0.25; live.push(a); if (reduced()) { for (let i = 0; i < 240; i++) sim(a, 1 / 60); draw(a); a.still = 1; } }
    for (let i = live.length - 1; i >= 0; i--) { const a = live[i]; if (!a.cv.isConnected) { a.cv.width = a.cv.height = 0; if (a.f) a.f.width = a.f.height = 0; live.splice(i, 1); continue; } if (a.still) continue; const n = dt > 0.02 ? 2 : 1; for (let k = 0; k < n; k++) sim(a, dt / n); draw(a); }
    return live.length || reg.size ? undefined : false;
  }
  const gy = (a, z) => a.H * (1 - 0.035 - 0.13 * z); // the ground: z = 0 near, 1 far
  const cell = (a, x, z) => Math.max(0, Math.min(63, Math.floor(x / a.W * 64))) + 64 * Math.max(0, Math.min(2, Math.floor(z * 3)));
  function add(a, q) { a.c.push({ r: R(8.4, 11.2), th: R(0, 6.3), om: R(9, 19) * (Math.random() < 0.5 ? -1 : 1), ax: R(-0.5, 0.5), z: 0.4, vz: 0, life: 0, ...q }); }
  function emit(a) {
    const o = a.o, x0 = o.x / 100 * a.W, big = a.H / 250;
    if (o.k === 'gush') { const sd = Math.random(), up = R(0.72, 1.06) * (a.burst || 1); add(a, { x: x0 + R(-9, 9), h: 2, vx: R(-1, 1) * 105 + (sd < 0.3 ? R(-70, 70) : 0), vh: Math.sqrt(2 * GRAV * 148 * big) * up, z: Math.random() < 0.26 ? R(0, 0.17) : R(0.24, 0.8), vz: 0, bill: Math.random() < (o.bill || 0) }); }
    else if (o.k === 'pass') { const x1 = o.to / 100 * a.W, T = R(0.62, 0.8), dh = R(-8, 8); add(a, { x: x0 + R(-5, 5), h: a.H * 0.3, vx: (x1 - x0) / T, vh: GRAV * T / 2 + dh / T, goal: x1, gh: a.H * 0.3 + dh, T, z: R(0.2, 0.5) }); }
    else { const dir = Math.sign(o.to - o.x) || 1; add(a, { x: x0 + R(-6, 6), h: a.H * R(0.18, 0.3), vx: dir * R(60, 210), vh: R(170, 420) * Math.sqrt(big), z: R(0, 0.7), vz: R(-0.1, 0.1), away: 1 }); }
  }
  function sim(a, dt) {
    a.t += dt; const o = a.o; a.next -= dt;
    if (a.next <= 0) { if (a.left > 0) { a.burst = o.k === 'gush' ? 0.72 + 0.34 * Math.abs(Math.sin(a.left * 0.5)) : 1; emit(a); a.left--; a.next = o.k === 'gush' ? R(0.018, 0.075) : R(0.07, 0.15); a.glow = 1; if (a.left <= 0) a.next = o.k === 'gush' ? R(1.5, 2.1) : 1.5; } else { a.left = o.k === 'gush' ? Math.ceil(o.n * 0.36) : o.n; a.next = 0; } }
    a.glow = Math.max(0, (a.glow || 0) - dt * 2.2);
    for (let i = a.c.length - 1; i >= 0; i--) { const c = a.c[i]; c.life += dt;
      if (c.rest) { if (c.fade) { c.fade -= dt; if (c.fade <= 0) { a.c.splice(i, 1); a.pile[c.cell] = Math.max(0, a.pile[c.cell] - 2.6); } } continue; }
      if (c.bill) { if (c.vh > -40) { c.vh -= GRAV * 0.62 * dt; c.vx *= 1 - 1.2 * dt; } else { c.vh = Math.max(-96, c.vh - 300 * dt); c.ph = (c.ph || R(0, 6)) + dt * 4.2; c.vx = Math.cos(c.ph) * 74; } c.x += c.vx * dt; c.h += c.vh * dt; c.th += dt * 3.2; if (c.h <= a.pile[cell(a, c.x, c.z)]) { c.cell = cell(a, c.x, c.z); c.h = a.pile[c.cell]; c.rest = 1; } continue; }
      c.vh -= GRAV * dt; c.x += c.vx * dt; c.h += c.vh * dt; c.z = Math.max(0, Math.min(1, c.z + c.vz * dt)); c.th += c.om * dt;
      if (c.goal !== undefined) { if (c.life >= c.T) { a.c.splice(i, 1); SND.play('coin', { v: 0.7, r: 0.95 + Math.random() * 0.3, gap: 45 }); for (let k = 0; k < 4; k++) a.sp.push({ x: c.goal + R(-8, 8), y: a.H * 0.62 + R(-10, 10), vx: R(-60, 60), vy: R(-90, 10), t: 0, s: R(3, 6) }); } continue; }
      if (!c.away) { if (c.x < 10) { c.x = 10; c.vx = Math.abs(c.vx) * 0.5; } if (c.x > a.W - 10) { c.x = a.W - 10; c.vx = -Math.abs(c.vx) * 0.5; } }
      else if (c.x < -30 || c.x > a.W + 30) { a.c.splice(i, 1); continue; }
      const k = cell(a, c.x, c.z), fl = c.away ? 0 : a.pile[k];
      if (c.h <= fl && c.vh < 0) { c.h = fl;
        if (c.vh < -95) { c.vh *= -R(0.3, 0.5); c.vx = c.vx * R(0.5, 0.78) + R(-24, 24); c.om *= R(0.5, 0.9); c.b = (c.b || 0) + 1; SND.play('coin', { v: Math.min(1, -c.vh / 260 + 0.25) * 0.8, r: 0.88 + Math.random() * 0.34, gap: 45 }); if (Math.random() < 0.3) a.sp.push({ x: c.x, y: gy(a, c.z) - c.h - 4, vx: R(-30, 30), vy: R(-50, -20), t: 0, s: R(2.5, 4.5) }); }
        else if (c.away) { c.vh = 0; c.roll = 1; c.ax = 1.57; c.th = 0.25; c.om = 0; c.h = 0; c.rl = (c.rl || 0) + c.vx * dt / c.r; c.vx *= 1 - 0.25 * dt; if (Math.abs(c.vx) < 60) c.vx = Math.sign(c.vx || 1) * 60; }
        else { const n = [k - 1, k + 1].filter((j) => j >= 0 && j < 192 && a.pile[j] < a.pile[k] - 3.4)[0]; if (n !== undefined && !c.slid) { c.slid = 1; c.vx = (n < k ? -1 : 1) * R(40, 70); c.vh = 60; } else { c.rest = 1; c.cell = k; a.pile[k] += 2.6; c.tl = R(-0.16, 0.16); c.wob = 0.5; } } } }
    const rs = a.c.filter((c) => c.rest && !c.fade); if (rs.length > 64) for (let i = 0; i < rs.length - 64; i++) rs[i].fade = 0.4;
    for (let i = a.sp.length - 1; i >= 0; i--) { const s = a.sp[i]; s.t += dt * 2.2; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; if (s.t > 1) a.sp.splice(i, 1); }
    if (Math.random() < dt * 2 && rs.length) { const c = rs[Math.floor(Math.random() * rs.length)]; a.sp.push({ x: c.x + R(-5, 5), y: gy(a, c.z) - c.h - 4, vx: 0, vy: -4, t: 0, s: 6 }); }
  }
  function coin(g, c, x, y) {
    const r = c.r; g.save(); g.translate(x, y); let k, t, rot;
    if (c.rest) { c.wob = Math.max(0, (c.wob || 0) - 0.016); k = 0.4 + Math.sin(c.life * 40) * 0.25 * c.wob; t = 3; rot = c.tl; } else if (c.roll) { k = 0.93; t = 1.6; rot = 0; } else { k = Math.cos(c.th); t = 3 * Math.abs(Math.sin(c.th)); rot = c.ax; }
    g.rotate(rot); const m = Math.max(0.09, Math.abs(k)), h = r * m; // the edge first, then the face
    g.beginPath(); g.ellipse(0, t, r, h, 0, 0, Math.PI); g.lineTo(-r, 0); g.ellipse(0, 0, r, h, 0, Math.PI, Math.PI * 2); g.closePath(); g.lineWidth = 2.2; g.strokeStyle = '#5e3a0c'; g.stroke(); g.fillStyle = '#b9780f'; g.fill();
    g.beginPath(); g.ellipse(0, 0, r, h, 0, 0, Math.PI * 2); const f = 0.5 + 0.5 * k; g.fillStyle = m > 0.94 && !c.rest ? '#fff2a8' : f > 0.5 ? '#ffcf3a' : '#eeb021'; g.fill();
    if (m > 0.3) { g.beginPath(); g.ellipse(0, 0, r * 0.7, h * 0.7, 0, 0, Math.PI * 2); g.lineWidth = 1.3; g.strokeStyle = '#c98a14'; g.stroke(); g.save(); if (c.roll) g.rotate(c.rl || 0); g.scale(1, m); g.beginPath(); g.moveTo(-2.2, 3.6); g.lineTo(-2.2, -3.6); g.lineTo(1, -3.6); g.quadraticCurveTo(3.4, -3, 3, -0.8); g.quadraticCurveTo(2.6, 0.4, -2.2, 0.3); g.moveTo(0, 0.3); g.lineTo(3, 3.6); g.lineWidth = 1.6; g.lineCap = 'round'; g.strokeStyle = '#a86d0c'; g.stroke(); g.restore(); g.beginPath(); g.ellipse(-r * 0.3, -h * 0.42, r * 0.32, h * 0.2, -0.5, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
    g.restore();
  }
  function bill(g, c, x, y) { const w = 15, h = c.rest ? 4.6 : 8.5 * (0.35 + 0.65 * Math.abs(Math.cos(c.th))), b = c.rest ? 1 : Math.sin(c.th * 1.7) * 6; g.save(); g.translate(x, y); g.rotate(c.rest ? (c.ax || 0) * 0.3 : Math.sin(c.ph || c.th) * 0.4); g.beginPath(); g.moveTo(-w, -h); g.quadraticCurveTo(0, -h - b, w, -h); g.lineTo(w, h); g.quadraticCurveTo(0, h - b, -w, h); g.closePath(); g.lineWidth = 1.8; g.strokeStyle = '#6b2430'; g.stroke(); g.fillStyle = '#f2959b'; g.fill(); g.beginPath(); g.moveTo(-w + 3, -h + 2); g.quadraticCurveTo(0, -h - b + 2, w - 3, -h + 2); g.lineTo(w - 3, h - 2); g.quadraticCurveTo(0, h - b - 2, -w + 3, h - 2); g.closePath(); g.lineWidth = 0.9; g.strokeStyle = '#c4545f'; g.stroke(); g.beginPath(); g.ellipse(0, -b / 2, 4.2, h * 0.5, 0, 0, 7); g.fillStyle = '#fff1ea'; g.fill(); g.stroke(); g.restore(); }
  function draw(a) {
    let g = a.g; const g1 = g; const fr = a.fg && (a.sp.length > 0 || a.c.some((c) => c.z < 0.2)); for (const x of [a.g, fr || a.ff ? a.fg : null]) if (x) { x.setTransform(a.d, 0, 0, a.d, 0, 0); x.clearRect(0, 0, a.W, a.H); }
    if (a.o.k === 'gush' && a.glow > 0 && !a.o.flat) { const x = a.o.x / 100 * a.W, y = gy(a, 0.4), r = 74; const k = g.createRadialGradient(x, y - 14, 4, x, y - 14, r); k.addColorStop(0, `rgba(255,246,170,${0.85 * a.glow})`); k.addColorStop(0.4, `rgba(255,214,70,${0.4 * a.glow})`); k.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = k; g.fillRect(x - r, y - 14 - r, r * 2, r * 2); }
    a.ff = fr; a.c.sort((p, q) => q.z - p.z || p.h - q.h); for (const c of a.c) { g = a.fg && c.z < 0.2 ? a.fg : g1; const y = gy(a, c.z); if (c.goal === undefined) { const s = Math.max(0.35, 1 - c.h / 190); g.globalAlpha = 0.2 * s; g.beginPath(); g.ellipse(c.x + 2, y + 3, c.r * s * 1.1, c.r * 0.36 * s, 0, 0, 7); g.fillStyle = '#16352a'; g.fill(); } g.globalAlpha = c.fade ? c.fade / 0.4 : 1; (c.bill ? bill : coin)(g, c, c.x, y - c.h - (c.rest ? 1 : c.roll ? c.r : c.r * 0.6)); g.globalAlpha = 1; }
    g = a.fg || g1; for (const s of a.sp) { const k = Math.sin(Math.min(1, s.t) * Math.PI) * s.s; g.fillStyle = '#fffbe0'; g.beginPath(); g.moveTo(s.x, s.y - k * 1.5); g.quadraticCurveTo(s.x, s.y, s.x + k * 1.5, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y + k * 1.5); g.quadraticCurveTo(s.x, s.y, s.x - k * 1.5, s.y); g.quadraticCurveTo(s.x, s.y, s.x, s.y - k * 1.5); g.fill(); }
  }
  return { html, gush: (n = 16, x = 50, o = {}) => html({ k: 'gush', n: Math.round(n * 1.7) + 6, x, bill: 0.14, ...o }), pass: (x0, x1, n = 12, o = {}) => (x1 < 0 || x1 > 99 || Math.abs(x1 - x0) < 8 ? html({ k: 'spill', x: x0, to: x1 === x0 ? x0 + 1 : x1, n, ...o }) : html({ k: 'pass', x: x0, to: x1, n, ...o })) };
})();
