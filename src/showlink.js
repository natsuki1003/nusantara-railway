// ===== Where the new scenes are shown =====
const festShow = (c) => { const m = S.month; let i = E.FESTIVALS.findIndex((f) => f.city === c && f.m === m); if (i < 0) i = E.FESTIVALS.findIndex((f) => f.city === c); return i < 0 || !SHOW.has('f' + i) ? null : 'f' + i; };
for (const k of ['festMonth', 'festLand']) { const old = SC[k]; SC[k] = (e) => { const id = festShow(e.p.city); if (!id) return old(e); return ['show', SHOW.html(id, k === 'festLand' ? { boss: e.p.pl === undefined ? S.cur : e.p.pl } : {}) + (k === 'festMonth' ? `<div class="festT">${LETTER.title('fest', 'gold', L1() === 'ja' ? 170 : 200, { d: 0.1 })}</div>` : COINS.gush(10, 50))]; }; }
// meeting a people: their own landscape, their own clothes, the thing only they do
const folkShow = (g) => { const G = g === undefined ? null : E.PEOPLE[g]; return G && SHOW.has('p' + G.id) ? 'p' + G.id : null; };
const hiBub = (s) => `<div class="bub sbub${s.length > 16 ? ' lg' : ''}">${esc(s)}</div>`, bossOf = (e) => (e.p.pl === undefined ? S.cur : e.p.pl);
{ const m0 = SC.meet, m1 = SC.meetAgain, a0 = SC.arrive, b0 = SC.meetBonus;
  SC.meet = (e) => { const id = folkShow(e.p.g); return id ? ['show', SHOW.html(id, { boss: bossOf(e) }) + hiBub(E.PEOPLE[e.p.g].hi)] : m0(e); };
  SC.meetAgain = (e) => { const id = folkShow(e.p.g), G = E.PEOPLE[e.p.g], t = THANKS[G.id]; return id ? ['show', SHOW.html(id, { boss: bossOf(e) }) + hiBub(t ? t + '!' : G.hi) + COINS.gush(8, 50, { wait: 1 })] : m1(e); };
  SC.arrive = (e) => { const id = folkShow(E.PEOPLE_AT[e.p.city]); return id ? ['show', SHOW.html(id, { boss: bossOf(e) }) + `<div class="late1">${confetti()}</div><div class="festT arrT">${LETTER.title('arrive', 'gold', L1() === 'ja' ? 300 : 250, { d: 0.2 })}</div>` + COINS.gush(14, 50, { wait: 1.7 })] : a0(e); };
  // five friends, each in their own clothes, celebrate together
  SHOW.def('bonus', { shadow: '#2a1f3a', sky: ['#2a2460', '#6a3f8a', '#e0708a'], hz: 190,
    back: () => [KIT.stars(60, 90, 3), SHOW.R(-290, 196, 580, 60, ['#8a4a6a', '#5f2f50']), SHOW.N(13, (i) => SHOW.E(-280 + i * 46, 40 + 12 * Math.sin(i * 0.5), 6, 7, { r: [-282 + i * 46, 38, 9], s: ['#fffbe0', ['#ffd06a', '#ff9ab0', '#8ad0ff'][i % 3], ['#e8902c', '#d04a6a', '#3a7ac0'][i % 3]] }))],
    pics: (s) => { const r = {}; s.o.ids.forEach((id, i) => { const p = SHOW.DEF[id].pics(s); for (const k in p) r[i + k] = p[k]; }); return r; }, pat: () => ({}),
    figs: (s) => { const r = {}; s.pp = {}; s.o.ids.forEach((id, i) => { const d = SHOW.DEF[id], F = d.figs(s), k = Object.keys(F).find((q) => q !== 'h'), f = { ...F[k], head: i + F[k].head, body: i + F[k].body }; if (f.hb) f.hb = i + f.hb; if (f.sk && f.sk.pat) f.sk = { ...f.sk, pat: 0 }; r['f' + i] = f; }); return r; },
    draw(s, g, t) { const n = s.o.ids.length; KIT.fireworks(s, [[-90, 50, 44, '#ffd23f', 0], [80, 40, 40, '#8ae0ff', 1.1], [0, 66, 36, '#ff9ab8', 2.1]]); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 70, w = Math.sin(t * 5 + i), h = SHOW.K.hop(t * 1.5 + i * 0.23); s.fig('f' + i, x, 242 - (i % 2) * 12, 1.06 - (i % 2) * 0.1, { up: h * 16, l: [120 + w * 24, 12], r: [120 - w * 24, 12], a: [-9, h * 6], z: [9, h * 6], e: 'happy', m: 'yell', tilt: w * 6 }); } KIT.confetti(s, 30); } });
  SC.meetBonus = (e) => { const ids = (S.met[e.p.pl] || []).slice(-5).map((i) => 'p' + i).filter((i) => SHOW.has(i)); return ids.length ? ['show', SHOW.html('bonus', { ids }) + `<div class="festT arrT">${LETTER.title('fest', 'gold', L1() === 'ja' ? 170 : 200, { d: 0.1 })}</div>` + COINS.gush(14, 50, { wait: 0.6 })] : b0(e); };
}

// the "?" squares, the news of the month and the seasons: each has its own stage
{ const old = {}; for (const k of ['event', 'month', 'rainy', 'dry', 'nyepi']) old[k] = SC[k];
  SC.event = (e) => (SHOW.has('e' + e.p.ev) ? ['show', SHOW.html('e' + e.p.ev, { boss: bossOf(e) }) + (e.p.amt > 0 ? COINS.gush(10, 50, { wait: 1 }) : '')] : old.event(e));
  SC.month = (e) => (SHOW.has(e.p.ev) ? ['show', SHOW.html(e.p.ev, { boss: S.cur, city: e.p.city })] : old.month(e));
  for (const k of ['rainy', 'dry', 'nyepi']) SC[k] = (e) => ['show', SHOW.html(k, { boss: S.cur })];
}
SHOW.propSvg = (id) => { try { return propKey(id) === 'bhouse' ? housePic(id) : (PX[propKey(id)] || Art.goods[propKey(id)])(); } catch (e) { return Art.goods.noodle(); } };

// the tuyul: one scene for each trick
{ const lvl = (e) => (e.p.lv === undefined ? (S.tuyul ? S.tuyul.level : 1) : e.p.lv), T = (k, o, post) => { const old = SC[k]; SC[k] = (e) => { const p = o ? o(e) : {}, id = p.id || k; delete p.id; if (!SHOW.has(id)) return old(e); return ['show', SHOW.html(id, { boss: bossOf(e), ...p }) + (post ? post(e) : '')]; }; };
  T('tCome', (e) => ({ lv: lvl(e) })); T('tPass', (e) => ({ lv: lvl(e), to: e.p.to })); T('tSteal'); T('bSteal'); T('bToy'); T('bCry'); T('bGift'); T('bCard', (e) => ({ card: e.p.card })); T('tCard', (e) => ({ card: e.p.card }));
  T('tShop', (e) => ({ id: 'tShop' + (e.p.v || 0) })); T('tTreat'); T('tSell', (e) => ({ prop: e.p.prop })); T('tBuy', (e) => ({ card: e.p.card })); T('tSleep');
  T('kDice', 0, (e) => dice3(e.p.dice, 'low')); T('kMul', 0, (e) => dice3(e.p.dice)); T('kTown', (e) => ({ city: e.p.city })); T('kCards'); T('kRed'); T('aWind'); T('gRoll'); T('mRed'); T('tBack', (e) => ({ from: e.p.from || 2 })); T('ruwat', (e) => ({ from: e.p.from || 2 }));
  T('kOmi', 0, (e) => `<div class="omiR v${e.p.v}">${OMIPIC.show(e.p.v)}</div>`);
}

// the cards, property and the towns
{ const al = () => S.players.map((_, i) => i), lvl = () => (S.tuyul ? S.tuyul.level : 1), T = (k, o, post, id) => { const old = SC[k]; SC[k] = (e) => { const i = id || k; if (!SHOW.has(i)) return old(e); const r = SHOW.html(i, { boss: bossOf(e), ...(o ? o(e) : {}) }); return ['show', r + (post ? post(e) : '')]; }; }, to = (e) => ({ to: e.p.to }), card = (e) => ({ card: e.p.card });
  T('airGift', card); T('warp'); T('lampu'); T('kambing'); T('petasan'); T('macet', to); T('siput', to); T('pindah', to); T('angin', to); T('tukar', to); T('dompet', to); T('kopdar', () => ({ all: al() })); T('gotong', () => ({ all: al() }), () => COINS.gush(10, 50, { wait: 0.5 }));
  T('nekat', (e) => ({ win: e.p.win ? 1 : 0 }), (e) => dice3(e.p.dice, 'hi')); T('barter', (e) => ({ to: e.p.to, card: e.p.card })); T('pajak', to); T('arisan', () => ({ all: al() })); T('rent', (e) => ({ to: e.p.to, city: e.p.city })); T('akuisisi', (e) => ({ to: e.p.to, prop: e.p.prop })); T('blocked', (e) => ({ boss: e.p.pl, to: e.p.to, card: e.p.card })); T('jamu', (e) => ({ to: e.p.to, lv: lvl() }));
  T('prize', (e) => ({ v: e.p.v })); SC.local = (e) => ['show', SHOW.html(LOC.id(e.p.city, e.p.i) || 'local', { boss: bossOf(e), city: e.p.city, up: e.p.amt >= 0 ? 1 : 0 }) + (e.p.amt > 0 ? COINS.gush(7, 50, { wait: 0.9 }) : '')]; T('forcedSale', (e) => ({ prop: e.p.prop, n: e.p.n || 1 })); T('buy', (e) => ({ city: e.p.city }), () => `<div class="festT">${LETTER.title('mono', 'red', L1() === 'ja' ? 190 : 250, { d: 0.35, step: 0.12, arc: 5 })}</div>`, 'mono');
  T('upgrade', (e) => ({ prop: e.p.prop, lv: e.p.lv || 1, many: (e.p.lv || 1) > 1 || PCS.has(propKey(e.p.prop)) ? 1 : 0 }), () => `<div class="festT late1">${LETTER.title('built', 'blue', 190, { d: 1.9 })}</div>`);
  T('heliDebt'); T('celOn'); T('warisan'); T('diskon'); T('fotokopi', card); T('ganti'); T('putih'); T('lastBonus', card); T('handFull'); T('passEnd', card);
  const d0 = SC._dest; SC._dest = (e) => (SHOW.has('dest') ? ['show', SHOW.html('dest', { city: e.city })] : d0(e));
}

SC._over = () => ['show', SHOW.html('over', { rank: E.ranking(S).map((x) => x.i) }) + LETTER.title('champ', 'gold', 190, { d: 1.2, step: 0.14, y: 3, arc: 5, left: 1 })];

{ const a1 = SC.arrive; SC.arrive = (e) => (folkShow(E.PEOPLE_AT[e.p.city]) || !SHOW.has('arr') ? a1(e) : ['show', SHOW.html('arr', { boss: bossOf(e), city: e.p.city }) + `<div class="festT arrT">${LETTER.title('arrive', 'gold', L1() === 'ja' ? 300 : 250, { d: 0.2 })}</div>` + COINS.gush(14, 26, { wait: 1.7 })]); }
