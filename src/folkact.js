// ===== The peoples of Indonesia as actors: the same jointed body as the players, dressed in their festive clothes =====
// Cloth is drawn once as a flat strip that goes all the way round the body (front in the middle) and is then wrapped
// around the turning body, so sashes, buttons and patterns follow every turn. Order: far arm, legs, skirt, jacket, neck, head, hat, near arm.
const FOLK = (() => {
  const { L, P, E: EL, ball, G } = Art._, D = Math.PI / 180, GOLD = '#f0b52c', SK = { 1: '#e6b48c', 2: '#cf9468', 3: '#a4653e', 4: '#84563c' }, W = 108, TS = 5, f1 = (v) => v.toFixed(1);
  const tex = new Map();
  const cloth = (key, h, make) => { let t = tex.get(key); if (t) { tex.delete(key); tex.set(key, t); return t; } t = { c: null, h }; tex.set(key, t); const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = W * TS; c.height = h * TS; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.c = c; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.wrap(make(), 0, 0, W, h, W * TS)); if (tex.size > 60) { const k = tex.keys().next().value, o = tex.get(k); if (o.c) o.c.width = o.c.height = 0; o.c = null; tex.delete(k); } return t; };
  const round = (n, y, f, s = 1) => Array.from({ length: n }, (_, i) => G((i + 0.5) * W / n, y, s, f(i))).join('');
  const lum = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10; };
  const apart = (a, b) => Math.abs(lum(a) - lum(b)) > 34 || a.slice(1, 3) !== b.slice(1, 3) && Math.abs(parseInt(a.slice(1, 3), 16) - parseInt(b.slice(1, 3), 16)) > 60;
  function parts(lk, w) { // colours and kinds, the same choice as in the small pictures
    const [s0, mh, wh, c1, c2, c3, pt] = lk, hat = w ? wh : mh, grass = pt === 'grass', top = w ? (grass ? c1 : c1) : c2 === '#f1efe6' && c1 === '#1b1b1f' ? '#f1efe6' : c2;
    const trim = [GOLD, c3, '#fff6e0', '#7a1f1f'].find((c) => apart(c, top)) || GOLD, hi = Art.sh(c1, 1) === c3 || !apart(c3, c1) ? (apart(c2, c1) ? c2 : GOLD) : c3;
    return { s0, hat, c1, c2, c3, pt, w, grass, bare: grass && !w, veil: w && (hat === 'scarf' || hat === 'rimpu'), top, trim, hi, sk: SK[s0], hem: c2 === c1 || !apart(c2, c1) ? c3 : c2 };
  }
  // All cloth is drawn in its real size: 108 units go once round the body, the middle of the front is x = 54, about 17 to each side can be seen.
  // the jacket, 46 high: 0 = neck, 40 = waist
  function jacket(o) {
    const { top, trim, c1, c3, hi, w, bare, veil, sk, pt } = o, d = Art.sh(top, 0.72), l = Art.sh(top, lum(top) < 50 ? 1.7 : 1.16), td = Art.sh(trim, 0.7); let s = P(`M0 0H${W}V46H0Z`, bare ? sk : top);
    if (bare) { // bare chest: white paint, shells and a tusk
      const wh = '#fffaf0'; s += L('M46 15Q50 19 53.500 16M54.500 16Q58 19 62 15M54 19V38', Art.sh(sk, 0.76), 1.3) + [40.5, 44, 64, 67.5].map((x) => L(`M${x} 13V28`, wh, 1.5)).join('') + [[48, 31], [51, 33.5], [57, 33.5], [60, 31]].map(([x, y]) => EL(x, y, 1.2, 1.2, wh)).join('') + L('M24 10Q28 20 25 32M84 10Q80 20 83 32M8 12V30M100 12V30', wh, 1.5);
      s += L('M41 -1Q54 22 67 -1', '#7a3a1a', 2) + [43.5, 46, 48.8, 51.5, 56.5, 59.2, 62, 64.5].map((x, i) => { const u = (x - 54) / 13, y = 10.5 - u * u * 11.5; return ball(x, y, 1.75, i % 2 ? '#e2503f' : '#ffd23f'); }).join('') + P('M50 11Q50 20 54 22Q58 20 58 11Q56 16 54 16Q52 16 50 11Z', wh); return s + L(`M0 40H${W}`, '#7a3a1a', 3); }
    s += round(18, 8, () => EL(0, 0, 0.55, 0.55, l)) + round(18, 15, () => EL(3, 0, 0.55, 0.55, l)) + round(18, 22, () => EL(0, 0, 0.55, 0.55, l)) + round(18, 29, () => EL(3, 0, 0.55, 0.55, l)); // a fine weave
    const flower = (x, y, k = 1) => [0, 72, 144, 216, 288].map((a) => EL(x + Math.cos(a * D) * 1.7 * k, y + Math.sin(a * D) * 1.7 * k, 1.1 * k, 1.1 * k, trim)).join('') + EL(x, y, 0.8 * k, 0.8 * k, '#fff');
    if (w) {
      if (!veil) s += P('M45.500 -1H62.500Q61 9 54 12Q47 9 45.500 -1Z', sk) + L('M50 5Q52 6.500 54 5.500Q56 6.500 58 5', Art.sh(sk, 0.8), 0.7);
      s += L('M45.500 -1Q47 10 53.200 13V46M62.500 -1Q61 10 54.800 13V46', trim, 2.3) + L('M44 -1Q45.500 11 52 14V46M64 -1Q62.500 11 56 14V46', td, 0.6) + [18, 24, 30].map((y) => ball(54, y, 1.5, '#ffe9a0')).join('') + flower(46.5, 21) + flower(61.5, 21) + flower(45, 31, 0.9) + flower(63, 31, 0.9) + flower(40, 13, 0.9) + flower(68, 13, 0.9) + [24, 84, 10, 98].map((x, i) => flower(x, 14 + (i % 2) * 14, 0.9)).join('');
      const sc = c3 === top ? (c1 === top ? hi : c1) : c3, sl = Art.sh(sc, lum(sc) > 120 ? 0.62 : 1.7), sash = (dx) => P(`M${39 + dx} -3H${48 + dx}L${71 + dx} 36L${67 + dx} 47Z`, sc) + L(`M${40.5 + dx} -3L${67.5 + dx} 44M${46.5 + dx} -3L${70 + dx} 37`, sl, 0.9) + [0.1, 0.27, 0.44, 0.61, 0.78].map((t) => G(43.5 + dx + 25.5 * t, 43 * t - 1, 0.62, P('M0 -3.600L3.600 0L0 3.600L-3.600 0Z', apart(trim, sc) ? trim : '#fff6e0') + P('M0 -1.500L1.500 0L0 1.500L-1.500 0Z', sc), 30)).join(''), back = (dx) => P(`M${67 + dx} 47L${71 + dx} 36L${147 + dx} -3H${156 + dx}Z`, sc);
      if (!veil || lum(c3) !== lum(top)) s += sash(0) + back(0) + back(-W);
      if (!veil) s += L('M46 1Q54 17 62 1', GOLD, 1.5) + [47.5, 50, 58, 60.5].map((x) => ball(x, 8.6 - (Math.abs(x - 54) ** 2) * 0.11, 1.15, '#fff3b0')).join('') + ball(54, 9.6, 2.2, GOLD) + ball(54, 9.6, 1, '#e2503f');
      s += P(`M0 37H${W}V46H0Z`, hi) + L(`M0 37.500H${W}M0 45H${W}`, Art.sh(hi, 0.62), 1.2) + round(17, 41.3, () => P('M0 -2.700L2.500 0L0 2.700L-2.500 0Z', apart(GOLD, hi) ? GOLD : c1) + P('M0 -1.100L1 0L0 1.100L-1 0Z', hi));
    } else {
      s += P('M49.500 -1H58.500L54 13Z', sk) + L('M48.500 -1L53.300 14V46M59.500 -1L54.700 14V46', trim, 2.2) + L('M47 -1L51.800 14.500V46M61 -1L56.200 14.500V46', td, 0.6) + [19, 25, 31].map((y) => ball(54, y, 1.6, '#ffe08a')).join('') + P('M59 19H66.500V27Q63 29.500 59 27Z', d) + L('M59 19.500H66.500', trim, 1.2);
      s += L('M38 0Q43 5 47 4M70 0Q65 5 61 4', trim, 1.4) + [40, 68, 24, 84, 8, 100].map((x, i) => L(`M${x} 6V34`, d, 0.8)).join('') + [42, 46.5].map((x) => G(x, 9.5, 0.8, P('M-2.400 -1.600L0 1.800L2.400 -1.600Z', trim))).join('') + [61.5, 66].map((x) => G(x, 9.5, 0.8, P('M-2.400 -1.600L0 1.800L2.400 -1.600Z', trim))).join('');
      const c = c1 === top ? hi : c1; s += P(`M0 33H${W}V46H0Z`, c) + L(`M0 33.700H${W}M0 45.200H${W}`, apart(GOLD, c) ? GOLD : c3, 1.5) + round(11, 39.500, () => mk(pt, o.hi === c ? c3 : o.hi, o.c2), 0.84) + P('M57 35Q61 33.500 62.500 37L64.500 46H59.500Z', Art.sh(c, 0.78)) + L('M60 36.500L62.500 46', GOLD, 0.9);
    }
    return s;
  }
  const mk = (pt, a, b) => (pt === 'plain' || pt === 'grass' ? P('M0 -2.600L2.600 0L0 2.600L-2.600 0Z', a) : Art._.mark(pt, a, b));
  // the sarong, 32 high: 0 = hip, 32 = hem
  function sarong(o) {
    const { c1, c2, c3, hi, hem, pt, w } = o, dk = Art.sh(c1, lum(c1) < 60 ? 1.6 : 0.8), n = pt === 'poleng' ? 13 : 11; let s = P(`M0 0H${W}V32H0Z`, c1);
    if (pt === 'plain') s += round(9, 8, () => L('M0 -7V15', dk, 1)) + round(9, 16, () => G(6, 0, 1, P('M0 -2L2 0L0 2L-2 0Z', hi))) + round(9, 7.5, () => EL(6, 0, 1.1, 1.1, hi));
    else s += round(n, 5, () => Art._.mark(pt, hi, c2), pt === 'poleng' ? 1.05 : 0.95) + round(n, 13.2, () => (pt === 'poleng' ? Art._.mark(pt, hi, c2) : G(W / n / 2, 0, 1, Art._.mark(pt, hi, c2))), pt === 'poleng' ? 1.05 : 0.95) + round(n, 21, () => Art._.mark(pt, hi, c2), 0.86);
    s += P(`M0 25H${W}V32H0Z`, hem) + L(`M0 25H${W}`, apart(GOLD, hem) ? GOLD : c3, 1.5) + round(22, 28.700, (i) => (i % 2 ? EL(0, 0, 0.95, 0.95, apart(hi, hem) ? hi : c1) : P('M-2 1.700L0 -1.900L2 1.700Z', apart(hi, hem) ? hi : c1)));
    if (w) s += [0, 3.4, 6.8].map((x, i) => P(`M${50 + x} 0H${53.4 + x}L${52.6 + x} 32H${49 + x}Z`, Art.sh(c1, i % 2 ? 1.2 : 0.78), ' opacity=".8"')).join('') + L('M60.500 0L59 32', GOLD, 1); else s += P('M46.500 0H61.500L59 20L54 25.500L49 20Z', apart(c3, c1) ? c3 : hi) + L('M47.300 0L49.700 19.600L54 24.500L58.300 19.600L60.700 0', apart(GOLD, apart(c3, c1) ? c3 : hi) ? GOLD : c1, 1.1) + G(54, 8, 1.05, mk(pt, c1, c2)) + G(54, 16, 0.9, mk(pt, c1, c2)); // a folded cloth in front (men)
    return s;
  }
  // everyday clothes and the uniform of the railway presidents, on the same kind of strip
  function wearing(kind, c, c2) {
    const d = Art.sh(c, 0.7), dd = Art.sh(c, 0.52), l = Art.sh(c, 1.22), k = c2 || '#ffe0a0'; let s = P(`M0 0H${W}V46H0Z`, c); const collar = (a) => P('M44 -1L54 9L47.500 13L40.500 3ZM64 -1L54 9L60.500 13L67.500 3Z', a) + L('M44 -1L54 9L47.500 13L40.500 3M64 -1L54 9L60.500 13L67.500 3', Art.sh(a, 0.66), 0.7);
    if (kind === 'uni') {
      s += P('M46 -1H62L54 19Z', '#fffdf6') + P('M52 3H56L57.200 6L54 19L50.800 6Z', '#22303c') + P('M52 3H56L55 6H53Z', '#35485a') + L('M54 18V46', dd, 1) + P('M46 -1L54 19L48.500 25L40 7L43 -1Z', l) + P('M62 -1L54 19L59.500 25L68 7L65 -1Z', l) + L('M46 -1L54 19L48.500 25L40 7M62 -1L54 19L59.500 25L68 7', dd, 0.9) + L('M42 7.500L48.800 23M66 7.500L59.200 23', GOLD, 0.9);
      s += [[48.5, 28.5], [59.5, 28.5], [48.5, 34], [59.5, 34]].map(([x, y]) => ball(x, y, 1.750, GOLD) + EL(x - 0.4, y - 0.5, 0.6, 0.5, '#fff6c0')).join('') + P('M62 25.500H70V27.800L66 29.300L62 27.800Z', d) + L('M62 25.500H70', GOLD, 0.8) + G(43.500, 17, 0.62, P('M0 -5L1.500 -1.600L5 -1.300L2.300 1L3.200 4.500L0 2.600L-3.200 4.500L-2.300 1L-5 -1.300L-1.500 -1.600Z', '#ffd23f'));
      s += L(`M36 0V46M72 0V46M0 0V46M${W} 0V46`, d, 0.9) + P('M92 30H108V34.500H92ZM0 30H16V34.500H0Z', d) + ball(94.500, 32.200, 1.300, GOLD) + ball(13.500, 32.200, 1.300, GOLD) + P(`M0 39.500H${W}V46H0Z`, '#22303c') + L(`M0 39.500H${W}`, GOLD, 1.1) + P('M50 39H58V46H50Z', GOLD) + P('M51.800 40.800H56.200V44.500H51.800Z', '#a86f14');
    } else if (kind === 'batik') {
      s += round(9, 8, () => G(0, 0, 0.92, Art._.mark('batik', k, c))) + round(9, 17, () => G(6, 0, 0.92, Art._.mark('songket', k, c))) + round(9, 26, () => G(0, 0, 0.92, Art._.mark('batik', k, c))) + round(9, 35, () => G(6, 0, 0.92, Art._.mark('songket', k, c))) + [4, 12.5, 21.5, 30.5].map((y, r) => round(18, y, () => EL(r % 2 ? 1.5 : 0, 0, 0.6, 0.6, l))).join('') + P('M48 -1H60L54 9Z', '#fff') + collar(d) + L('M54 9V46', dd, 0.8) + [16, 24, 32, 40].map((y) => ball(54.9, y, 1.1, '#fff3d0')).join('') + P('M59.500 19H67V27.500Q63.200 30 59.500 27.500Z', d) + L('M59.500 20.600H67', k, 0.7);
    } else if (kind === 'stripe') s += [7, 15, 23, 31, 39].map((y) => P(`M0 ${y}H${W}V${y + 3.6}H0Z`, '#fffaf0')).join('') + P('M46 -1Q54 9 62 -1Z', '#fff') + L('M45 -1Q54 10 63 -1', d, 2.2);
    else if (kind === 'check') s += Array.from({ length: 12 }, (_, i) => P(`M${i * 9} 0H${i * 9 + 4.500}V46H${i * 9}Z`, d, ' opacity=".5"')).join('') + [3, 12, 21, 30, 39].map((y) => P(`M0 ${y}H${W}V${y + 4.500}H0Z`, d, ' opacity=".5"') + L(`M0 ${y + 6.7}H${W}`, l, 0.7)).join('') + P('M48 -1H60L54 9Z', '#fff') + collar(l) + L('M52.600 10V46M55.400 10V46', dd, 0.6) + [15, 23, 31].map((y) => ball(54, y, 1.2, '#fff')).join('') + P('M59.500 18H67V26.500H59.500Z', d) + L('M59.500 20H67', dd, 0.8);
    else if (kind === 'koko') s += P('M50.500 0H57.500V22H50.500Z', '#e3d9c2') + L('M50.500 0V22H57.500V0', '#b99a5a', 0.8) + [5, 10.5, 16].map((y) => ball(54, y, 1.2, '#b98a3c') + G(48, y, 0.6, Art._.mark('cloud', '#b99a5a', c)) + G(60, y, 0.6, Art._.mark('cloud', '#b99a5a', c))).join('') + L('M46 0Q54 4 62 0', '#b99a5a', 1.5) + P('M60.500 24H67.500V31H60.500Z', '#e9e0cc') + L('M38 3V40M70 3V40', '#d9d0bc', 0.7);
    else if (kind === 'kebaya') s += round(9, 10, () => [0, 72, 144, 216, 288].map((a) => EL(Math.cos(a * D) * 1.6, Math.sin(a * D) * 1.6, 1, 1, l)).join('') + EL(0, 0, 0.8, 0.8, '#ffe9a0')) + round(9, 22, () => [0, 72, 144, 216, 288].map((a) => EL(6 + Math.cos(a * D) * 1.6, Math.sin(a * D) * 1.6, 1, 1, l)).join('') + EL(6, 0, 0.8, 0.8, '#ffe9a0')) + round(9, 34, () => [0, 72, 144, 216, 288].map((a) => EL(Math.cos(a * D) * 1.6, Math.sin(a * D) * 1.6, 1, 1, l)).join('') + EL(0, 0, 0.8, 0.8, '#ffe9a0')) + L('M46 -1Q47 8 53 13V46M62 -1Q61 8 55 13V46', GOLD, 1.5) + [18, 26, 34].map((y) => ball(54, y, 1.3, '#ffe9a0')).join('') + round(27, 44.500, () => P('M-2 1.500Q0 -2.500 2 1.500Z', GOLD));
    else if (kind === 'polo') s += P('M48 -1H60L54 9Z', d) + collar(l) + P('M51.500 9H56.500V22H51.500Z', l) + [13, 18].map((y) => ball(54, y, 1.1, '#fff')).join('') + P(`M0 27H${W}V33H0Z`, '#fffaf0') + P(`M0 34.500H${W}V36.500H0Z`, '#fffaf0');
    else s += L('M45.500 -1Q54 10 62.500 -1', d, 2.4) + G(54, 24, 1.5, P('M0 -5L1.500 -1.600L5 -1.300L2.300 1L3.200 4.500L0 2.600L-3.200 4.500L-2.300 1L-5 -1.300L-1.500 -1.600Z', '#fffaf0')) + L('M37 2V44M71 2V44', d, 0.7); // T-shirt
    return s;
  }
  const wear = (q) => { const kind = q.batik ? 'batik' : q.cap ? 'uni' : q.wk || (q.leg === 'skirt' ? 'kebaya' : 'tee'); return cloth('w' + kind + q.shirt, 46, () => wearing(kind, q.shirt.length === 4 ? '#' + [...q.shirt.slice(1)].map((x) => x + x).join('') : q.shirt)); };
  const looks = new Map();
  function look(lk, w) { // -> clothes for ACTOR.person
    const k = lk.join() + (w ? 'w' : 'm'); let q = looks.get(k); if (q) { warm(q); return q; } const o = parts(lk, w), hatS = Art._.folkHat(o.hat, w, lk, o.sk), curl = o.s0 >= 3 && !(w && !o.grass && o.s0 === 3) && !o.veil;
    q = { sk: o.sk, shirt: o.bare ? o.sk : o.top, pants: o.grass ? '#d9b26a' : o.c1, leg: 'skirt', long: o.bare || (w && o.grass) ? 0 : 1, hairc: o.s0 >= 3 ? '#1c1614' : '#231a17', hair: o.veil ? 'hijab' : w && !o.grass && !/^(buns|bunb)$/.test(o.hat) ? 'bun' : 'short', hc: o.hat === 'rimpu' ? o.c2 : o.c1, w, fk: { ...o, k, hatS: hatS && !o.veil ? G(0, 80.5, 1, hatS) : '', curl, long: 1 } };
    looks.set(k, q); warm(q); return q;
  }
  function warm(q) { const o = q.fk; o.jk = cloth('j' + o.k, 46, () => jacket(o)); if (!o.grass) o.sr = cloth('s' + o.k, 32, () => sarong(o)); if (o.hatS) ACTOR.bmp(o.hatS, -110, 3.1); }
  const ready = (q) => { const o = q.fk; return !!(o.jk && o.jk.c && (o.grass || o.sr.c) && (!o.hatS || ACTOR.bmp(o.hatS))); };
  // wrap a strip around a round body: rows of thin upright slices
  function wrap(g, t, yaw, y0, y1, at, rows, n = 12) { const c = t && t.c; if (!c) return; for (let r = 0; r < rows; r++) { const v0 = r / rows, v1 = (r + 1) / rows, [xc, hw] = at((v0 + v1) / 2), ya = y0 + (y1 - y0) * v0, h = (y1 - y0) / rows; for (let i = 0; i < n; i++) { const a0 = -90 + 180 * i / n, a1 = a0 + 180 / n, x0 = xc + hw * Math.sin(a0 * D), x1 = xc + hw * Math.sin(a1 * D); let u = (((W / 2 + (a0 - yaw) * W / 360) % W) + W) % W; const w = W / 360 * 180 / n; if (u + w > W) u = W - w; g.drawImage(c, u * TS, v0 * c.height, w * TS, c.height / rows, x0 - 0.2, ya, x1 - x0 + 0.5, h + 0.35); } } }
  const shade = (g, x0, x1) => { const k = g.createLinearGradient(x0, -6, x1, 8); k.addColorStop(0, 'rgba(255,252,225,.26)'); k.addColorStop(0.34, 'rgba(255,255,255,0)'); k.addColorStop(0.62, 'rgba(255,255,255,0)'); k.addColorStop(0.78, 'rgba(36,18,52,.17)'); k.addColorStop(1, 'rgba(36,18,52,.36)'); return k; };
  function hat(g, q, st, hs, hc, pitch) { const o = q.fk, c = o.hatS && ACTOR.bmp(o.hatS); if (!c) return; const sw = Math.max(-0.14, Math.min(0.14, -(st.v.hr || 0) * 0.0011 - (st.v.roll || 0) * 0.0006)); g.save(); g.translate(hs * 2.2, -1.6 + Math.max(-4, Math.min(6, pitch * 9))); g.scale(1.37 * (0.76 + 0.24 * Math.abs(hc)), 1.37); g.translate(0, -8); g.rotate(sw); g.translate(0, 8); g.drawImage(c, -80, -110, 160, 170); g.restore(); }
  // still pictures for lists: painted one after the other once they are on the page
  let sid = 0, run = 0; const SV = [-54, -168, 108, 176];
  function still(lk, w, h, act = 'hai', key = 0) { const id = 'fks' + ++sid; todo.push({ id, lk, w, act, key }); if (!run) { run = 1; setTimeout(next, 30); } return `<canvas id="${id}" style="width:${Math.round(h * SV[2] / SV[3])}px;height:${h}px;display:block"></canvas>`; }
  const todo = []; function next() { const j = todo.shift(); if (!j) { run = 0; return; } const cv = document.getElementById(j.id); if (!cv) return next(); const q = look(j.lk, j.w), t0 = performance.now(); (function wait() { if (!ready(q) && performance.now() - t0 < 1500) return setTimeout(wait, 20); const k = (parseFloat(cv.style.height) || 110) / SV[3] * Math.min(3, window.devicePixelRatio || 1), st = ACTOR.make({ seed: j.w }), p = { ...ACTOR.BASE, ...ACTS.A[j.act].k[j.w ? 5 : j.key][1] }; st.sd = 1; cv.width = Math.ceil(SV[2] * k); cv.height = Math.ceil(SV[3] * k); st.face = [p.e || 'open', p.m || 'smile']; st.ft = -1; for (let i = 0; i < 160; i++) ACTOR.step(st, p, 1 / 90, 0); st.t = 1; const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, -SV[0] * k, -SV[1] * k); ACTOR.person(g, q, st, p); setTimeout(next, 6); })(); }
  return { look, ready, wear, wrap, shade, hat, parts, still };
})();
