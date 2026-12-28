// ===== Soft pictures: a painted picture that bends, stretches and lands like a living thing =====
// (people of the places, animals, the tuyul, food, vehicles). The picture is drawn in thin slices, so the
// feet stay on the ground while the body follows a moment later.
const SOFT = (() => {
  const pics = new Map(), reg = new Map(), live = []; let seq = 0, on = 0; const { sin, cos, abs, max, min, exp, PI } = Math;
  function pic(svg, b, q) { const k = q + '|' + b.join() + '|' + svg; let p = pics.get(k); if (p) { pics.delete(k); pics.set(k, p); return p; } p = { c: null }; pics.set(k, p); PAINT.render([svg, ...b], q).then((c) => { p.c = c; }).catch(() => {}); if (pics.size > 70) { const o = pics.keys().next().value, d = pics.get(o); if (d.c && !live.some((a) => a.p.includes(d))) { d.c.width = d.c.height = 0; } pics.delete(o); } return p; }
  const RE = /^\s*(hop|wavy|sway|shake|breath)\s+([\d.]+)s?(?:\s+([-\d.]+)s)?(?:\s+(infinite|\d+))?/, split = (an) => (an || '').split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean), takes = (an) => split(an).some((s) => RE.test(s));
  function html(svgs, box, w, x, y, anim, style = '', o = {}) { // same place as spr(), with room to jump
    const id = 'sf' + ++seq, u = w / box[2], M = [22, 34, 22, 8], W = w + M[0] + M[2], H = w * box[3] / box[2] + M[1] + M[3], css = [], mv = []; split(anim).forEach((s) => { const m = s.match(RE); if (m) mv.push({ k: m[1], T: +m[2], d: +(m[3] || 0), n: m[4] === 'infinite' || !m[4] ? 1e9 : +m[4] }); else css.push(s); });
    const q = Math.min(4, Math.max(1, u * Math.min(2, window.devicePixelRatio || 1))); reg.set(id, { p: svgs.map((s) => pic(s, box, Math.round(q * 4) / 4)), mv, u, w, h: w * box[3] / box[2], M, W, H, o, sd: (seq * 2.399) % 6.283, born: performance.now(), foot: o.foot === undefined ? (box[1] + box[3]) * u : o.foot });
    if (!on) { on = 1; ACTS.also((dt) => { const r = tick(dt); if (r === false) on = 0; return r; }); }
    return `<div class="sp" style="left:${x}%;bottom:${y}%;width:${W.toFixed(1)}px;margin-left:${(-w / 2 - M[0]).toFixed(1)}px;${style}"><div style="${css.length ? 'animation:' + css.join(',') + ';' : ''}margin-bottom:${((o.mb || 0) - M[3]).toFixed(0)}px"><canvas id="${id}" class="acv" style="width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;display:block"></canvas></div></div>`;
  }
  // a person of the place: body, raised arm, hand and head are separate pieces that turn at the shoulder, the elbow and the neck
  const FB = { body: [-46, -80, 92, 90], arm: [4, -88, 34, 34], fore: [14, -106, 32, 40], head: [-46, -142, 92, 88] };
  function folk(lk, wo, w, x, y, anim = '', style = '') {
    const u = w / 92, q = Math.round(Math.min(4, Math.max(1, u * Math.min(2, window.devicePixelRatio || 1))) * 4) / 4, h = html([], [-46, -142, 92, 152], w, x, y, anim || 'wavy 1.1s infinite', style, {}), a = [...reg.values()].pop();
    const P1 = (k, v) => pic(Art.folk(lk, wo, k, v), FB[k], q); a.pt = { body: P1('body'), arm: P1('arm'), fore: P1('fore'), h0: P1('head'), h1: P1('head', /shake/.test(anim) ? 2 : 1) }; a.p = Object.values(a.pt); a.lkk = 1; return h;
  }
  function person(a, bend, sq, rot, up, jx) {
    const { pt, t, sd, u } = a, g = a.g; if (!a.p.every((p) => p.c)) return; const lively = a.mv.some((m) => m.k === 'wavy' || m.k === 'hop'), sad = a.mv.some((m) => m.k === 'shake'), w = t * 7.4 + sd, on = lively ? 0.5 + 0.5 * min(1, max(0, sin(t * 0.9 + sd) * 2.4 + 1.2)) : 0.12, D = PI / 180;
    const ar = (sad ? 34 : -4 + 7 * sin(w * 0.5) * on) * D, fr = (sad ? 10 : 24 * sin(w) * on + 4) * D, hr = (sad ? 7 * sin(t * 9) : 5.5 * sin(w * 0.5 - 0.7) * (0.4 + on * 0.6)) * D, hy = abs(sin(w * 0.5)) * 1.3 - (sad ? -2.5 : 0), happy = sad || (lively && sin(t * 0.9 + sd) > -0.3) ? 1 : 0;
    const X = a.M[0] + a.w / 2, Y = a.M[1] + a.h - a.foot, sy = 1 + sq, sx = 1 - sq * 0.75, off = (yy) => { const k = max(0, -yy) / 152; return (bend * k + (a.lag - bend) * k * k * 1.6 + a.lag * k * k * 0.6) * 152 * 0.75; }, put = (p, b) => g.drawImage(p.c, b[0], b[1], b[2], b[3]);
    g.translate(X + jx, Y - up); g.rotate(rot); g.scale(u, u);
    { const c = pt.body.c, b = FB.body, N = 16, dh = b[3] / N, sh = c.height / N; for (let i = 0; i < N; i++) { const yy = b[1] + i * dh, r = min(sh + 1, c.height - i * sh); g.drawImage(c, 0, i * sh, c.width, r, b[0] * sx + off(yy + dh / 2), yy * sy, b[2] * sx, dh * sy * r / sh); } }
    const at = (px, py, r, f) => { g.save(); g.translate(px * sx + off(py), py * sy); g.rotate(r + a.lag * 0.5); g.translate(-px, -py); f(); g.restore(); };
    at(0, -66, hr, () => { g.translate(0, hy); put(happy ? pt.h1 : pt.h0, FB.head); }); at(16, -63, ar, () => { put(pt.arm, FB.arm); g.translate(28, -75); g.rotate(fr); g.translate(-28, 75); put(pt.fore, FB.fore); });
  }
  function tick(dt) {
    for (const [id, a] of reg) { const cv = document.getElementById(id); if (!cv) { if (performance.now() - a.born > 4000) reg.delete(id); continue; } reg.delete(id); a.d = Math.min(ACTS.low ? 1.5 : 2, window.devicePixelRatio || 1); cv.width = Math.ceil(a.W * a.d); cv.height = Math.ceil(a.H * a.d); a.cv = cv; a.g = cv.getContext('2d'); a.t = 0; a.lag = 0; a.lv = 0; a.sq = 0; a.sv = 0; a.pi = -1; live.push(a); }
    for (let i = live.length - 1; i >= 0; i--) { const a = live[i]; if (!a.cv.isConnected) { a.cv.width = a.cv.height = 0; live.splice(i, 1); continue; } if (a.still) continue; one(a, dt); if (reduced() && a.p.every((p) => p.c)) a.still = 1; }
    return live.length || reg.size ? undefined : false;
  }
  function one(a, dt) {
    a.t += dt; let up = 0, bend = 0, sq = 0, rot = 0, jx = 0; const S = a.sd, t = a.t;
    bend += sin(t * 1.7 + S) * 0.012; sq += sin(t * 2.5 + S) * 0.008; // always a breath
    if (!reduced()) for (const m of a.mv) { const s = t - max(0, m.d) - (m.n > 99 ? 0 : 0); if (s < 0) continue;
      if (m.k === 'hop') { const T = max(0.62, m.T * 1.5) * (a.o.slow || 1), c = Math.floor(s / T); if (c >= m.n) continue; const f = (s % T) / T, side = c % 2 ? 1 : -1, H = min(24, 9 + a.h * 0.09); if (f < 0.2) sq -= 0.1 * sin(f / 0.2 * PI * 0.5); else if (f < 0.68) { const g = (f - 0.2) / 0.48; up = 4 * H * g * (1 - g); sq += 0.09 * cos(g * PI) * (g < 0.5 ? 1 : -0.5) + 0.02; bend += side * 0.05 * sin(g * PI); rot += side * 0.035 * sin(g * PI); } else { const g = (f - 0.68) / 0.32; sq -= 0.12 * exp(-g * 3.4) * cos(g * 9); bend -= side * 0.06 * exp(-g * 3) * sin(g * 8); } }
      else if (m.k === 'wavy') { const w = 2 * PI * s / (m.T * 1.35), g = min(1, s * 2); bend += g * (0.085 * sin(w) + 0.02 * sin(w * 2 + 1)); sq += g * 0.022 * cos(w * 2); up += g * max(0, sin(w * 2)) * 2.4; rot += g * 0.018 * sin(w - 0.5); jx += g * 2.4 * sin(w - 0.7); }
      else if (m.k === 'sway') { const w = PI * s / max(0.7, m.T); bend += 0.05 * sin(w - 0.8); rot += 0.05 * sin(w); }
      else if (m.k === 'breath') { const w = 2 * PI * s / m.T; sq += 0.035 * sin(w); bend += 0.02 * sin(w * 0.5); }
      else if (m.k === 'shake') { if (s / m.T > m.n * 1.6) continue; if (a.o.car) { sq += 0.018 * sin(s * 23 + S) + 0.012 * sin(s * 37); up += 0.7 * abs(sin(s * 19 + S)); bend += 0.006 * sin(s * 11); } else { const e = m.n > 99 ? 0.55 + 0.45 * sin(s * 2.1 + S) : 1; bend += e * (0.03 * sin(s * 25 + S) + 0.02 * sin(s * 41)); sq += e * 0.02 * sin(s * 31); } } }
    const n = a.pt ? 1 : a.p.length; let P = a.p[0]; if (n > 1 && !reduced()) { const D = a.o.dur || 1, k = Math.floor(t / D * n) % n; if (k !== a.pi) { a.pi = k; if (t > 0.1) a.sv -= 1.7; } P = a.p[k].c ? a.p[k] : a.p.find((p) => p.c) || P; }
    a.sv += (-260 * a.sq - 17 * a.sv) * dt; a.sq += a.sv * dt; sq += a.sq; // a small squeeze hides the change of pose
    a.lv += ((bend - a.lag) * 190 - 13 * a.lv) * dt; a.lag += a.lv * dt; const b2 = a.lag;
    const g = a.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.cv.width, a.cv.height); if (a.pt) { g.setTransform(a.d, 0, 0, a.d, 0, 0); return person(a, bend, sq, rot, up, jx); } const c = P.c; if (!c) return; g.setTransform(a.d, 0, 0, a.d, 0, 0); g.imageSmoothingQuality = 'medium';
    const x0 = a.M[0] + a.w / 2, y0 = a.M[1] + a.h - a.foot; if (up > 0.5 && !a.o.noshadow) { g.globalAlpha = 0.2; g.beginPath(); g.ellipse(x0, y0 + 2, a.w * 0.26 * (1 - up / 90), 4.5, 0, 0, 7); g.fillStyle = '#16352a'; g.fill(); g.globalAlpha = 1; }
    g.translate(x0 + jx, y0 - up); g.rotate(rot); const sy = 1 + sq, sx = 1 - sq * 0.75, N = a.h > 60 ? 26 : 14, sh = c.height / N, dh = a.h / N, still = abs(b2 - bend) < 0.002 && abs(bend) < 0.004;
    if (still) { g.scale(sx, sy); g.drawImage(c, -a.w / 2, -a.h + a.foot, a.w, a.h); return; }
    for (let i = 0; i < N; i++) { const yy = -a.h + a.foot + i * dh, k = max(0, -(yy + dh / 2)) / a.h, off = (bend * k + (b2 - bend) * k * k * 1.6 + b2 * k * k * 0.6) * a.h * 0.75; g.drawImage(c, 0, i * sh, c.width, min(sh + 1, c.height - i * sh), -a.w / 2 * sx + off, yy * sy, a.w * sx, dh * sy * min(sh + 1, c.height - i * sh) / sh); }
  }
  return { html, folk, takes, live };
})();
