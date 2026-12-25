// ===== The months on the map: rain rings, butterflies, kites, red-and-white flags, lanterns, year-end lights =====
const LAMPION = new Set('singkawang,pontianak,medan,siantar,muntok,bangka,sungailiat,palembang,jakarta,tangerang,bogor,cirebon,semarang,lasem,tegal,solo,surabaya,malang,tuban,makassar,manado,batam,bintan'.split(','));
const NATAL = new Set('manado,tomohon,tondano,bitung,talaud,sangihe,toraja,ambon,saparua,masohi,kei,tanimbar,kupang,soe,kefa,atambua,rote,sabu,larantuka,lembata,maumere,ende,bajawa,ruteng,labuanbajo,waingapu,waikabubak,tambolaka,toba,siantar,nias,jayapura,sentani,biak,manokwari,wamena,sorong,nabire,timika,merauke,poso'.split(','));
const KITE = ['#e2503f', '#ffd23f', '#3f7fe0', '#3fa08c', '#e86a9a', '#a45fc0'];
const MONTH_NOTE = { 1: ['新しい年のはじまり', 'Selamat tahun baru'], 2: ['春節の赤いちょうちん', 'Lampion merah Imlek'], 7: ['凧あげの季節', 'Musim layang-layang'], 8: ['独立記念の月。町じゅうに紅白の旗', 'Bulan Kemerdekaan, merah putih di mana-mana'], 12: ['年の瀬。町に明かりがともる', 'Akhir tahun, kota penuh lampu'] };
function lifeSeason(g, now, V) {
  if (reduced() || !S || !S.month) return; const m = S.month, wet = E.isRainy(m), w = world(), [x0, y0, x1, y1] = V, see = (x, y, a = 120) => x > x0 - a && x < x1 + a && y > y0 - a && y < y1 + a, T = now / 1000;
  g.lineCap = 'round';
  for (const id of w.B.cities) {
    const [x, y] = w.P[id]; if (!see(x, y)) continue; const r = rndAt(x | 0, y | 0);
    if (m === 8) for (const s of [-1, 1]) { // red and white flags on both sides of the station
      const fx = x + s * 46, fy = y + 6, top = fy - 44; g.strokeStyle = '#f4efe2'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, top); g.stroke();
      for (const [k, c] of [[0, '#e2342a'], [1, '#fff']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(fx + i * 4, top + k * 8 + Math.sin(T * 5 + i * 0.9 + r * 9) * i * 0.36); for (let i = 6; i >= 0; i--) g.lineTo(fx + i * 4, top + 8 + k * 8 + Math.sin(T * 5 + i * 0.9 + r * 9) * i * 0.36); g.fill(); } }
    if (m === 2 && LAMPION.has(id)) for (let i = -2; i <= 2; i++) { const u = x + i * 20, v = y - 66 + (4 - i * i) * 2.6 + Math.sin(T * 1.6 + i) * 1.4; if (!i) { g.strokeStyle = '#8a3a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 48, y - 74); g.quadraticCurveTo(x, y - 50, x + 48, y - 74); g.stroke(); }
      g.fillStyle = 'rgba(255,120,60,.22)'; g.beginPath(); g.arc(u, v + 6, 12, 0, 7); g.fill(); g.fillStyle = '#e2342a'; g.beginPath(); g.ellipse(u, v + 6, 6.6, 5.8, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(u - 3, v - 0.6, 6, 1.9); g.fillRect(u - 3, v + 10.8, 6, 1.9); g.fillRect(u - 0.6, v + 12.6, 1.3, 5); }
    if (m === 12 && NATAL.has(id)) { put(g, sprite('natal', () => [Art._.pine(0, 0, 1, '#2f8a55') + [[-6, -8, '#e2342a'], [5, -10, '#ffd23f'], [-3, -17, '#3f7fe0'], [4, -20, '#e2342a'], [0, -26, '#ffd23f'], [9, -5, '#3f7fe0']].map(([a, b, c]) => Art._.ball(a, b, 1.9, c)).join(''), -18, -44, 40, 52]), x - 74, y + 4, 1.05); g.fillStyle = '#ffe27a'; star4(g, x - 74, y - 38, 6.5 + Math.sin(T * 4 + r * 9) * 1.6); }
    if ((m === 12 || m === 1) && BIG.has(id) && r > 0.35) for (let i = 0; i < 2; i++) { const cy = 2100, n = Math.floor((now + r * 9000 + i * 1050) / cy), t = ((now + r * 9000 + i * 1050) % cy) / cy; if (t > 0.6) continue; const q = t / 0.6, a = rndAt(n, i + 3), px = x + (a - 0.5) * 130, py = y - 95 - rndAt(n, i + 8) * 46; g.globalAlpha = 1 - q; g.fillStyle = KITE[Math.floor(a * 6)]; for (let k = 0; k < 12; k++) { const h = k * Math.PI / 6; g.beginPath(); g.arc(px + Math.cos(h) * q * 34, py + Math.sin(h) * q * 34 + q * q * 12, 2.8 * (1.2 - q), 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (m >= 7 && m <= 9 && y > KY() && r < (m === 8 ? 0.2 : 0.55)) { // kites over the southern islands
      const n = r < 0.2 ? 2 : 1; for (let i = 0; i < n; i++) { const c = KITE[Math.floor(r * 100 + i) % 6], c2 = KITE[Math.floor(r * 100 + i + 2) % 6], kx = x + (i ? -64 : 58) + Math.sin(T * 0.9 + r * 20 + i) * 16, ky = y - 96 - i * 20 + Math.sin(T * 1.4 + r * 11) * 9, tilt = Math.sin(T * 1.1 + r * 7 + i) * 0.22;
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + (i ? -18 : 18), y - 4); g.quadraticCurveTo((x + kx) / 2, y - 30, kx, ky); g.stroke();
        g.strokeStyle = c2; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(kx - k * 4.5 * (i ? -1 : 1), ky + 15 + k * 2 + Math.sin(T * 5 + k * 0.9) * 3.4); g.stroke();
        g.save(); g.translate(kx, ky); g.rotate(tilt); g.fillStyle = c; g.beginPath(); g.moveTo(0, -19); g.lineTo(15, -2); g.lineTo(0, 17); g.lineTo(-15, -2); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(0, -19); g.lineTo(15, -2); g.lineTo(0, -2); g.fill(); g.beginPath(); g.moveTo(0, 17); g.lineTo(-15, -2); g.lineTo(0, -2); g.fill(); g.restore(); } }
  }
  const cell = 420; for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cy = Math.floor(y0 / cell); cy <= Math.floor(y1 / cell); cy++) {
    const r = rndAt(cx + 41, cy + 7), bx = (cx + 0.2 + r * 0.6) * cell, by = (cy + 0.2 + rndAt(cx, cy + 90) * 0.6) * cell, land = isLand(bx, by);
    if (wet) for (let i = 0; i < 4; i++) { const t = (T * 0.9 + i * 0.27 + r) % 1, n = Math.floor(T * 0.9 + i * 0.27 + r), u = cx * cell + rndAt(n + cx, i + cy) * cell, v = cy * cell + rndAt(n + cy, i + cx + 50) * cell; g.globalAlpha = (1 - t) * 0.55; g.strokeStyle = '#eafcff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(u, v, 3 + t * 13, 1.6 + t * 6.5, 0, 0, 7); g.stroke(); }
    else if (land) { if (r < 0.62) { const k = r * 40, px = bx + Math.sin(T * 0.5 + k) * 46 + Math.sin(T * 1.7 + k) * 13, py = by + Math.cos(T * 0.4 + k * 2) * 28 - Math.abs(Math.sin(T * 2.3 + k)) * 9, f = 0.25 + Math.abs(Math.sin(T * 11 + k)) * 0.75, c = ['#ffd23f', '#6fb7ff', '#ff9a4a', '#fff'][Math.floor(r * 60) % 4]; g.fillStyle = 'rgba(31,77,58,.18)'; g.beginPath(); g.ellipse(px, py + 22, 5, 2, 0, 0, 7); g.fill(); g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(px + s * 4.4 * f, py - 2, 4.6 * f, 5.2, s * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(px + s * 3.4 * f, py + 4, 3.2 * f, 3.6, -s * 0.4, 0, 7); g.fill(); } g.fillStyle = '#33302c'; g.fillRect(px - 0.8, py - 5, 1.6, 10); } }
    else for (let i = 0; i < 3; i++) { const t = (T * 0.45 + i / 3 + r) % 1, n = Math.floor(T * 0.45 + i / 3 + r), u = cx * cell + rndAt(n + cx * 3, i + cy) * cell, v = cy * cell + rndAt(n + cy * 3, i + cx + 20) * cell; if (isLand(u, v)) continue; g.globalAlpha = Math.sin(t * Math.PI) * 0.8; g.fillStyle = '#fff'; star4(g, u, v, 5.5); }
    g.globalAlpha = 1; }
}
let KYv = 0; const KY = () => (KYv = KYv || world().P.anyer[1] - 260);
const LANDC = new Map(), isLand = (x, y) => { const k = Math.round(x) * 100003 + Math.round(y); let v = LANDC.get(k); if (v === undefined) { if (LANDC.size > 4000) LANDC.clear(); v = world().isl.some((L) => x > L.box[0] && x < L.box[2] && y > L.box[1] && y < L.box[3] && inside(x, y, L.pts)); LANDC.set(k, v); } return v; };
// light over the whole picture: warm sun rays in the dry months, a cool veil in the rain
function skyLight(g, now) {
  if (reduced() || !S || S.phase === 'over') return; const wet = E.isRainy(S.month), W = view.w, H = view.h;
  if (wet) { g.fillStyle = 'rgba(40,90,120,.08)'; g.fillRect(0, 0, W, H); return; }
  const a = 0.05 + Math.sin(now / 2600) * 0.02, gr = g.createLinearGradient(0, 0, W * 0.5, H * 0.8); gr.addColorStop(0, `rgba(255,244,190,${a * 3.4})`); gr.addColorStop(1, 'rgba(255,244,190,0)'); g.fillStyle = gr;
  for (let i = 0; i < 3; i++) { const o = i * 90 + Math.sin(now / 5200 + i) * 22; g.beginPath(); g.moveTo(-40 + o * 0.5, -10); g.lineTo(10 + o * 0.7, -10); g.lineTo(W * 0.46 + o * 1.9, H); g.lineTo(W * 0.2 + o * 1.5, H); g.fill(); }
}
// the calendar flips when the month changes, with a short note in the months that look special
let lastMonth = 0;
function flipMonth() {
  const el = $('when'); if (!el || !S) return; const m = S.year * 12 + S.month; if (m === lastMonth) return; const first = !lastMonth; lastMonth = m; if (first || reduced()) return;
  el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); const t = MONTH_NOTE[S.month], n = $('monthNote'); if (!t || !n) return;
  n.textContent = t[lang === 'id' ? 1 : 0]; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on');
}

// the people of the place stand beside their station and wave; "!" = the player on turn has not met them yet
function lifeFolk(g, now, V) {
  if (!S || cam.z < 0.55) return; const w = world(), T = now / 1000, met = (S.met && S.met[S.cur]) || [], here = new Set(S.players.map((p) => p.pos));
  for (const id of w.B.cities) { const gi = E.PEOPLE_AT[id]; if (gi === undefined) continue; const [x, y] = w.P[id]; if (x < V[0] - 80 || x > V[2] + 80 || y < V[1] - 80 || y > V[3] + 80) continue;
    const o = w.spot[id], G = E.PEOPLE[gi], r = rndAt(x | 0, y | 0), sx = o[0] > 0 ? -1 : 1, fx = x + sx * (here.has(id) ? 62 : 41), fy = y + 13, wm = r > 0.5 ? 1 : 0, hop = reduced() ? 0 : Math.max(0, Math.sin(T * 5 + r * 40)) * (Math.sin(T * 0.8 + r * 20) > 0.35 ? 5 : 0), k = 0.36;
    g.fillStyle = 'rgba(31,77,58,.25)'; g.beginPath(); g.ellipse(fx + 1, fy + 1, 11, 4, 0, 0, 7); g.fill();
    g.save(); g.translate(fx, fy - hop); if (!reduced()) g.rotate(Math.sin(T * 2.4 + r * 30) * 0.05); if (sx < 0) g.scale(-1, 1); put(g, sprite('fk_' + G.id + wm, () => [Art.folk(G.lk, wm), -46, -142, 92, 152]), 0, 0, k); g.restore();
    if (!met.includes(G.id) && !S.noMeet) { const by = fy - 58 - hop + (reduced() ? 0 : Math.sin(T * 3 + r * 9) * 1.6); g.fillStyle = '#fff'; g.beginPath(); g.arc(fx, by, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(fx - 3.5, by + 6); g.lineTo(fx, by + 12); g.lineTo(fx + 3.5, by + 6); g.fill(); g.fillStyle = '#ef8a24'; g.font = '900 12px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', fx, by + 0.5); } }
}
