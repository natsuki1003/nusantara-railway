// ===== The months on the map: rain rings, butterflies, kites, red-and-white flags, lanterns, year-end lights =====
const LAMPION = new Set('singkawang,pontianak,medan,siantar,muntok,bangka,sungailiat,palembang,jakarta,tangerang,bogor,cirebon,semarang,lasem,tegal,solo,surabaya,malang,tuban,makassar,manado,batam,bintan'.split(','));
const NATAL = new Set('manado,tomohon,tondano,bitung,talaud,sangihe,toraja,ambon,saparua,masohi,kei,tanimbar,kupang,soe,kefa,atambua,rote,sabu,larantuka,lembata,maumere,ende,bajawa,ruteng,labuanbajo,waingapu,waikabubak,tambolaka,toba,siantar,nias,jayapura,sentani,biak,manokwari,wamena,sorong,nabire,timika,merauke,poso'.split(','));
const KITE = ['#e2503f', '#ffd23f', '#3f7fe0', '#3fa08c', '#e86a9a', '#a45fc0'];
const MONTH_NOTE = { 1: ['新しい年のはじまり', 'Selamat tahun baru'], 2: ['春節の赤いちょうちん', 'Lampion merah Imlek'], 7: ['凧あげの季節', 'Musim layang-layang'], 8: ['独立記念の月。町が紅白にかざられる', 'Bulan Kemerdekaan, kota berhias merah putih'], 12: ['年の瀬。町に明かりがともる', 'Akhir tahun, kota penuh lampu'] };
function lifeSeason(g, now, V) {
  if (reduced() || !S || !S.month) return; const m = S.month, wet = E.isRainy(m), w = world(), [x0, y0, x1, y1] = V, see = (x, y, a = 120) => x > x0 - a && x < x1 + a && y > y0 - a && y < y1 + a, T = now / 1000;
  g.lineCap = 'round';
  for (const id of w.B.cities) {
    const [x, y] = w.P[id]; if (!see(x, y)) continue; const r = rndAt(x | 0, y | 0);
    if (FESTA.has(id)) { // the dancers of the festival, in front of the town
      const sp = w.spot[id], X = x + sp[0], Y = y + sp[1], lk = E.PEOPLE[E.PEOPLE_AT[id] === undefined ? 16 : E.PEOPLE_AT[id]].lk;
      [[-25, 18, 0], [2, 24, 1], [29, 19, 0]].forEach(([a, b, k], i) => { const h = Math.abs(Math.sin(T * 3.4 + i * 1.05)) * 5, s = 0.3; g.fillStyle = 'rgba(31,77,58,.28)'; g.beginPath(); g.ellipse(X + a + 3, Y + b + 1, 11 - h * 0.5, 3.6, 0, 0, 7); g.fill(); g.save(); g.translate(X + a, Y + b - h); g.rotate(Math.sin(T * 3.4 + i * 1.05) * 0.07); put(g, sprite('fd_' + id + k, () => [Art.folk(lk, k), -46, -142, 92, 152]), 0, 0, s); g.restore(); }); }
    if ((m === 12 || m === 1) && BIG.has(id) && r > 0.35) for (let i = 0; i < 2; i++) { const cy = 2100, n = Math.floor((now + r * 9000 + i * 1050) / cy), t = ((now + r * 9000 + i * 1050) % cy) / cy; if (t > 0.6) continue; const q = t / 0.6, a = rndAt(n, i + 3), px = x + (a - 0.5) * 130, py = y - 95 - rndAt(n, i + 8) * 46; g.globalAlpha = 1 - q; g.fillStyle = KITE[Math.floor(a * 6)]; for (let k = 0; k < 12; k++) { const h = k * Math.PI / 6; g.beginPath(); g.arc(px + Math.cos(h) * q * 34, py + Math.sin(h) * q * 34 + q * q * 12, 2.8 * (1.2 - q), 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (m >= 7 && m <= 9 && y > KY() && r < (m === 8 ? 0.1 : 0.2) && !FESTA.has(id)) { // a child flies a kite in the southern islands
      const c = KITE[Math.floor(r * 100) % 6], c2 = KITE[Math.floor(r * 100 + 2) % 6], bx = x + 40, by = y + 20, kx = x + 74 + Math.sin(T * 0.9 + r * 20) * 13, ky = y - 74 + Math.sin(T * 1.4 + r * 11) * 8, hx = bx + 6, hy = by - 19;
      g.fillStyle = 'rgba(31,77,58,.18)'; g.beginPath(); g.ellipse(kx + 26, by + 6, 11, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(31,77,58,.28)'; g.beginPath(); g.ellipse(bx + 3, by + 1, 9, 3.2, 0, 0, 7); g.fill();
      put(g, sprite('kitekid', () => [Art.folk(E.PEOPLE[16].lk, 0), -46, -142, 92, 152]), bx, by, 0.22);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + kx) / 2 + 12, (hy + ky) / 2 + 16, kx, ky); g.stroke();
      g.save(); g.translate(kx, ky); g.rotate(0.35 + Math.sin(T * 1.1 + r * 7) * 0.16); g.lineJoin = 'round'; g.strokeStyle = c2; g.lineWidth = 2.6; g.beginPath(); for (let k = 0; k <= 9; k++) g.lineTo(Math.sin(T * 4.5 + k * 0.8) * (0.6 + k * 0.42), 17 + k * 3.6); g.stroke();
      const tri = (q, f) => { g.fillStyle = f; g.beginPath(); q.forEach((v) => g.lineTo(...v)); g.fill(); }; tri([[0, -20], [15, -3], [0, 18]], Art.sh(c, 0.82)); tri([[0, -20], [-15, -3], [0, 18]], c); tri([[0, -20], [15, -3], [0, -3]], Art.sh(c2, 0.86)); tri([[0, -20], [-15, -3], [0, -3]], c2);
      g.strokeStyle = 'rgba(70,40,20,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 18); g.moveTo(-15, -3); g.quadraticCurveTo(0, -7, 15, -3); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-6, -7, 2, 4, 0.7, 0, 7); g.fill(); g.restore(); }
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
  SND.play('month', { v: 0.8 }); el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); const t = MONTH_NOTE[S.month], n = $('monthNote'); if (!t || !n) return;
  n.textContent = t[lang === 'id' ? 1 : 0]; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on');
}

