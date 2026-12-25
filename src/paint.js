// ===== Paint: one finishing step for every picture =====
// The art is plain flat shapes; here every sprite gets shading, a rim of light, a thin outline,
// a soft ground shadow and a little surface grain, then becomes a bitmap. New art gets it for free.
const PAINT = (() => {
  const hex = (c) => (c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c);
  const isShadow = (t) => /fill="#1f4d3a"/.test(t) && /opacity="0?\.\d+"/.test(t), PART = /<(?:path|ellipse|circle|polygon)[^>]*\/>|<text[\s\S]*?<\/text>/g;
  // flat colours -> gradients (light from the upper left), shapes get a fine darker edge
  function enrich(svg) {
    const ids = {}; let defs = '';
    const grad = (c) => { const h = hex(c).toLowerCase(), id = 'g' + h.slice(1); if (!ids[id]) { ids[id] = 1; defs += `<linearGradient id="${id}" x1=".12" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${Art.sh(h, 1.3)}"/><stop offset=".42" stop-color="${h}"/><stop offset="1" stop-color="${Art.sh(h, 0.82)}"/></linearGradient>`; } return `url(#${id})`; };
    const body = svg.replace(/<(path|ellipse|circle|polygon)([^>]*?)fill="(#[0-9a-fA-F]{3,6})"([^>]*?)(\/?)>/g, (m, tag, a, c, b, end) => {
      const at = a + b, edge = tag === 'path' && !/stroke=/.test(at) && !/opacity/.test(at) ? ` stroke="${Art.sh(hex(c), 0.5)}" stroke-width=".7" stroke-opacity=".5" stroke-linejoin="round"` : '';
      return `<${tag}${a}fill="${grad(c)}"${b.replace(/stroke="(#[0-9a-f]{6})" stroke-width="\.5"/, (q, k) => `stroke="${Art.sh(k, 0.72)}" stroke-width=".6"`)}${edge}${end}>`;
    });
    return `<defs>${defs}</defs>${body}`;
  }
  let noise = null;
  function grain() { if (noise) return noise; noise = document.createElement('canvas'); noise.width = noise.height = 128; const g = noise.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 0; d.data[i + 3] = Math.abs(v - 0.5) * 20; } g.putImageData(d, 0, 0); return noise; }
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const img = (svg, x, y, w, h, px) => new Promise((ok, ng) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ng; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.wrap(svg, x, y, w, h, px)); });
  async function render([svg, x, y, w, h], q, plain, fast) { // fast = people in scenes: the same look with fewer passes
    const W = Math.ceil(w * q), H = Math.ceil(h * q), solid = svg.replace(PART, (t) => (isShadow(t) ? '' : t)), shadows = solid.length === svg.length ? '' : svg.replace(PART, (t) => (isShadow(t) ? t : ''));
    const [im, sh] = await Promise.all([img(enrich(solid), x, y, w, h, W), shadows ? img(shadows.replace(/opacity="0?\.\d+"/g, 'opacity="1"').replace(/#1f4d3a/g, '#16352a'), x, y, w, h, W) : null]);
    const c = cvs(W, H), g = c.getContext('2d'), used = [], cvt = (w1, h1) => { const t = cvs(w1, h1); used.push(t); return t; }; g.drawImage(im, 0, 0, W, H); if (plain) return c;
    // silhouettes: offset copies give a lit rim (upper left) and a shaded rim (lower right)
    const tint = (col) => { const t = cvt(W, H), k = t.getContext('2d'); k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, W, H); return t; };
    const dark = tint('#2a1c22'), rim = (dx, dy, col, a) => { const t = tint(col), k = t.getContext('2d'); k.globalCompositeOperation = 'destination-out'; k.drawImage(dark, dx * q, dy * q); g.globalAlpha = a; g.globalCompositeOperation = 'source-atop'; g.drawImage(t, 0, 0); g.globalAlpha = 1; };
    if (fast) rim(-1.8, -1.8, '#241433', 0.24); else { rim(-2.2, -2.2, '#241433', 0.15); rim(-1, -1, '#241433', 0.15); } rim(1.3, 1.5, '#fffbe0', 0.42);
    const lg = g.createLinearGradient(0, 0, W * 0.5, H); lg.addColorStop(0, 'rgba(255,250,215,.2)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(30,20,70,.13)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, H);
    // outline behind, soft shadow at the very back
    g.globalCompositeOperation = 'destination-over'; const r = Math.max(1, 0.95 * q); g.globalAlpha = 0.85; const nO = fast ? 8 : 12; for (let i = 0; i < nO; i++) { const a = i / nO * 6.283; g.drawImage(dark, Math.cos(a) * r, Math.sin(a) * r); } g.globalAlpha = 1;
    if (sh) { const s = cvt(W, H), k = s.getContext('2d'); const f = Math.max(3, Math.round(W / 9)), t = cvt(f, Math.max(3, Math.round(f * H / W))), tk = t.getContext('2d'); tk.drawImage(sh, 0, 0, t.width, t.height); k.globalAlpha = 0.6; k.drawImage(t, 0, 0, W, H); k.globalAlpha = 0.55; k.drawImage(sh, 0, 0, W, H); g.globalAlpha = 0.42; g.drawImage(s, 0, 0); g.globalAlpha = 1; }
    used.forEach((t) => { t.width = t.height = 0; }); // give the memory back at once (phones have little for canvases)
    return c;
  }
  // for scenes and buttons: an <img> that fills itself when the picture is ready
  const urls = new Map(), jobs = [[], []]; let busyN = 0, low = 0; // pictures wait in line: first the ones that show a scene, then the extra poses
  const pump = () => { while (busyN < 99) { const j = jobs[0].shift() || jobs[1].shift(); if (!j) return; busyN++; j().finally(() => { busyN--; pump(); }); } };
  const line = (f) => new Promise((ok, ng) => { jobs[low ? 1 : 0].push(() => f().then(ok, ng)); pump(); });
  function url(key, make, q, fast) { let u = urls.get(key); if (!u) { u = line(() => render(make(), q, 0, fast).then((c) => new Promise((ok) => c.toBlob((b) => { c.width = c.height = 0; ok(URL.createObjectURL(b)); })))); urls.set(key, u); u.then((v) => urls.set(key, { v })); } return u; }
  let seq = 0; const FIXQ = { 148: 3, 132: 2.4, 104: 3 }; // people and tuyul poses: one size for all scenes, so that they are drawn only once
  function tag(key, make, w, h, style = '', cls = '') { // make() -> [svg, x, y, w, h] in art units; shown at w x h px
    const m = make(), q = FIXQ[m[3]] || Math.min(4, Math.max(1.5, w / m[3] * Math.min(3, window.devicePixelRatio || 1))), k = key + '@' + Math.round(q * 2), u = url(k, () => m, Math.round(q * 2) / 2 || 1, !!FIXQ[m[3]]);
    if (u.v) return `<img class="${cls}" src="${u.v}" width="${w}" height="${h}" alt="" draggable="false" style="${style}">`;
    const id = 'pi' + ++seq; u.then((v) => { const e = document.getElementById(id); if (e) { e.src = v; e.style.visibility = ''; const f = e.closest('.flp'); if (f && ![...f.querySelectorAll('img')].some((x) => !x.getAttribute('src'))) f.classList.add('rdy'); } });
    return `<img id="${id}" class="${cls}" width="${w}" height="${h}" alt="" draggable="false" style="visibility:hidden;${style}">`;
  }
  // ground textures, drawn once
  function tile(kind, base) {
    const c = cvs(256, 256), g = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, R = 26 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, R), l = r() > 0.5; gr.addColorStop(0, l ? 'rgba(255,255,190,.17)' : 'rgba(20,90,50,.13)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.setTransform(1, 0, 0, 1, dx, dy); g.fillRect(x - R, y - R, R * 2, R * 2); } } g.setTransform(1, 0, 0, 1, 0, 0);
    if (kind === 'grass') { for (let i = 0; i < 210; i++) { const x = r() * 250 + 3, y = r() * 246 + 8, d = r() > 0.5; g.strokeStyle = d ? 'rgba(28,96,48,.34)' : 'rgba(225,255,170,.4)'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2.2, y - 4.5); g.moveTo(x, y); g.lineTo(x + 0.4, y - 5.8); g.moveTo(x, y); g.lineTo(x + 2.6, y - 4.2); g.stroke(); }
      for (let i = 0; i < 15; i++) { const x = r() * 244 + 6, y = r() * 244 + 6, k = ['#fff', '#ffe27a', '#ffb0c4'][i % 3]; g.fillStyle = k; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.257) * 1.9, y + Math.sin(j * 1.257) * 1.7, 1.25, 0, 7); g.fill(); } g.fillStyle = '#e8a020'; g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) { const x = r() * 240 + 8, y = r() * 240 + 8; g.fillStyle = 'rgba(60,70,60,.25)'; g.beginPath(); g.ellipse(x + 1, y + 1.5, 3.6, 2.2, 0, 0, 7); g.fill(); g.fillStyle = '#c9cdc4'; g.beginPath(); g.ellipse(x, y, 3.2, 2.2, 0, 0, 7); g.fill(); } }
    if (kind === 'sea') { for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, w = 5 + r() * 13; g.strokeStyle = r() > 0.45 ? 'rgba(255,255,255,.17)' : 'rgba(10,70,110,.16)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2.6, x + w, y); g.stroke(); } }
    return c;
  }
  return { render, tag, tile, extra: (f) => { low = 1; try { return f(); } finally { low = 0; } } };
})();
