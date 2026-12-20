// ===== Nusantara Railway — game engine (no UI) =====
// All rules live here. The UI only calls Engine.apply(state, action).
// State is plain JSON and the RNG lives inside it, so the same actions
// always give the same result (needed later for online play).
(function (global) {
'use strict';

// ---------- Map data ----------
// Stations, squares and links come from data_map.js (generated). Airports are chosen here.
const AIRPORTS = ['tangerang', 'kulonprogo', 'semarang', 'surabaya', 'bali', 'mataram', 'labuanbajo', 'maumere', 'palembang', 'belitung', 'pontianak', 'banjarmasin'];
const CITIES = [];
const PROPS = {};

// Yellow-square events: [ja, idn, money (juta, before year multiplier)]
const EVENTS = [
  ['屋台のナシゴレンが大繁盛！', 'Nasi goreng kaki lima laris manis!', 100],
  ['大渋滞(マチェッ)にはまってタクシー代がかさんだ…', 'Terjebak macet, ongkos taksi membengkak…', -60],
  ['あなたのバティックが海外で大人気！', 'Batikmu laku keras di luar negeri!', 120],
  ['雨季の洪水(バンジール)で修理費が…', 'Banjir musim hujan, biaya perbaikan…', -90],
  ['ドリアンを持ち込んでホテルを追い出された！', 'Diusir dari hotel karena bawa durian!', -40],
  ['ガムランの演奏会で投げ銭をもらった', 'Dapat saweran di konser gamelan', 60],
  ['コモドドラゴンに追いかけられて荷物を落とした！', 'Dikejar komodo, barang bawaan jatuh!', -70],
  ['インスタント麺の新しい味を発明した！', 'Menciptakan rasa mi instan baru!', 150],
  ['オジェック(バイクタクシー)で副業', 'Ngojek sebagai sampingan', 80],
  ['火山の噴火で飛行機が欠航…', 'Gunung meletus, penerbangan dibatalkan…', -80],
  ['結婚式(コンダンガン)に招かれてご祝儀', 'Diundang kondangan, isi amplop', -50],
  ['アリサン(仲間内の積立くじ)に当選！', 'Menang arisan!', 130],
  ['サンバルを辛くしすぎて店が話題に！', 'Sambalmu terlalu pedas sampai viral!', 90],
  ['ジャム・カレット(ゴムの時間)で相手が3時間遅刻、商談が流れた', 'Jam karet, mitra telat 3 jam, bisnis batal', -60],
  ['バクソ屋台のおじさんと意気投合して共同経営！', 'Patungan usaha dengan tukang bakso!', 90],
  ['ダンドゥット歌謡大会で優勝！', 'Juara lomba dangdut!', 120],
  ['スコールでびしょぬれ、服を全部買い直し', 'Kehujanan deras, beli baju baru semua', -40],
  ['ワルン(食堂)のツケがたまっていたのがバレた', 'Utang di warung ketahuan', -70],
  ['8月17日の独立記念日、木登り大会(パンジャット・ピナン)で優勝！', 'Menang panjat pinang 17 Agustus!', 110],
  ['バティックの日でシャツが売れまくる', 'Hari Batik, kemeja laris manis', 80],
  ['スマホを落として画面がバキバキ', 'HP jatuh, layar retak', -60],
  ['ウルワツの猿にサングラスを取られた', 'Kacamata dicuri monyet Uluwatu', -50],
  ['ナシ・パダンのおかずを全部つまんだら全部お会計に入った', 'Cicip semua lauk nasi Padang, semua dihitung', -50],
  ['テンペの新レシピがバズった！', 'Resep tempe barumu viral!', 100],
  ['ゴトン・ロヨン(助け合い)で家の修理がタダに', 'Gotong royong, perbaikan rumah gratis', 60],
  ['渋滞のバイクの波を抜けてお客さんを送り届けた、チップ大量', 'Tembus macet antar penumpang, dapat tip banyak', 70],
  ['屋台のエス・テー・マニス(甘いお茶)を飲みすぎて歯医者へ', 'Kebanyakan es teh manis, ke dokter gigi', -50],
  ['断食明けの帰省ラッシュ(ムディック)で足止め', 'Terjebak arus mudik', -50],
];

// ---------- Content from data_content.js ----------
const C = typeof module !== 'undefined' ? require('./data_content.js') : global.NUSA_CONTENT;
const NM = typeof module !== 'undefined' ? require('./data_map.js') : global.NUSA_MAP;
{ // the 141-station map is the only map: rebuild the city list from it
  NM.stations.forEach((s) => CITIES.push(Object.assign({ id: s.id, ja: s.ja, idn: s.idn, ic: s.ic, region: s.region, airport: AIRPORTS.includes(s.id) }, C.CITY_PATCH[s.id] || {}, { airport: AIRPORTS.includes(s.id) })));
  Object.assign(PROPS, C.PROPS_NUSANTARA);
}
const { LOCAL, FESTIVALS, SEASONS } = C;

const COLORS = ['#e4572e', '#2e86de', '#20a35a', '#9b59b6'];
const START_CASH = 1000;
const HAND_MAX = 8;

// ---------- Maps ----------
// Each map has its own (stylized, spread-out) coordinates and routes.
// Route: [from, to, mode, squares?]  squares omitted = generated from distance.
// pos: [x, y, labelBelow?]
const MAPS = {
  nusantara: { ja: 'ジャワ・バリ・ヌサトゥンガラ（141駅）', idn: 'Jawa–Bali–Nusa Tenggara (141 stasiun)', start: 'jakarta' },
};
const ISLANDS = NM.islands;


// ---------- Cards ----------
// kind: move (dice n) / fixed (exactly n steps) / fly / target / self
const CARDS = {
  ojek:   { ja: 'オジェックカード', idn: 'Kartu Ojek', dja: 'サイコロ2個で進む', did: 'Maju dengan 2 dadu', price: 60, kind: 'move', n: 2, w: 6 },
  whoosh: { ja: '高速鉄道カード', idn: 'Kartu Kereta Cepat', dja: 'サイコロ3個で進む', did: 'Maju dengan 3 dadu', price: 150, kind: 'move', n: 3, w: 3 },
  becak:  { ja: 'ベチャカード', idn: 'Kartu Becak', dja: 'ちょうど1マスだけ進む', did: 'Maju tepat 1 petak', price: 30, kind: 'fixed', n: 1, w: 5 },
  garuda: { ja: 'ガルーダカード', idn: 'Kartu Garuda', dja: 'どこにいても、好きな空港へタダで飛べる', did: 'Terbang gratis ke bandara mana saja', price: 200, kind: 'fly', w: 2 },
  macet:  { ja: '大渋滞カード', idn: 'Kartu Macet', dja: '相手1人を1回休みにする', did: 'Satu lawan tidak bisa jalan 1 giliran', price: 100, kind: 'target', w: 4 },
  pindah: { ja: 'ぶっとびカード', idn: 'Kartu Pindah', dja: '相手1人をランダムな駅へ飛ばす', did: 'Lempar satu lawan ke stasiun acak', price: 120, kind: 'target', w: 3 },
  arisan: { ja: 'アリサンカード', idn: 'Kartu Arisan', dja: '他の全員から 50jt ずつ集める', did: 'Tarik 50jt dari setiap pemain lain', price: 80, kind: 'self', w: 4 },
  barter: { ja: 'バーターカード', idn: 'Kartu Barter', dja: '相手のカードを1枚ランダムにうばう', did: 'Ambil 1 kartu acak milik lawan', price: 150, kind: 'target', w: 3 },
  pajak:  { ja: '税務調査カード', idn: 'Kartu Pajak', dja: '相手の所持金の20%を没収して自分のものに', did: 'Sita 20% uang lawan untukmu', price: 250, kind: 'target', w: 2 },
  akuisisi: { ja: '買収カード', idn: 'Kartu Akuisisi', dja: '相手の物件を1つ、定価で強制的に買い取る（買える中で一番高いもの）', did: 'Paksa beli 1 properti lawan dengan harga normal (yang termahal yang bisa dibeli)', price: 300, kind: 'target', w: 1 },
  ojol:   { ja: 'オジョルカード', idn: 'Kartu Ojol', dja: '1〜6の好きな数だけ進める（アプリで呼ぶバイクタクシー）', did: 'Maju 1–6 petak sesukamu (ojek online)', price: 180, kind: 'pickN', w: 3 },
  siput:  { ja: 'カタツムリカード', idn: 'Kartu Siput', dja: '相手は次の2回、サイコロ1個で出目も半分', did: 'Lawan 2 giliran berikutnya cuma 1 dadu, angkanya dibagi dua', price: 120, kind: 'target', w: 3 },
  tukar:  { ja: '入れかえカード', idn: 'Kartu Tukar Tempat', dja: '相手と自分の居場所を入れかえる', did: 'Tukar posisimu dengan posisi lawan', price: 150, kind: 'target', w: 2 },
  satpam: { ja: 'サトパム(警備員)カード', idn: 'Kartu Satpam', dja: '持っているだけで、相手の妨害・強奪カードを1回ふせぐ', did: 'Cukup disimpan: menangkis 1 kartu serangan lawan', price: 100, kind: 'passive', w: 3 },
  kopdar: { ja: 'コプダル(オフ会)カード', idn: 'Kartu Kopdar', dja: '他の全員を、自分のいる場所に呼び集める', did: 'Panggil semua pemain lain ke tempatmu', price: 150, kind: 'self', w: 2 },
  jamu:   { ja: 'ジャムウカード', idn: 'Kartu Jamu', dja: '自分に付いたトゥユルを一番近い相手に押し付ける', did: 'Pindahkan tuyul ke lawan terdekat', price: 120, kind: 'self', w: 3 },
};
const CARD_KEYS = Object.keys(CARDS);

// ---------- Big monthly events ----------
// type: cityMult (income this year), tagMult, repair (owners pay % of value), cash (everyone +/-)
const MONTH_EVENTS = [
  { k: 'volcano', type: 'cityMult', mult: 0, cities: ['krakatau', 'bromo', 'kintamani', 'rinjani', 'dieng', 'lembang', 'ijen', 'kaliurang', 'kediri', 'lumajang', 'kuningan', 'garut', 'bajawa', 'kelimutu'],
    ja: (c) => `${c}の近くの火山が噴火！ 今年、${c}の物件は利益ゼロ`, idn: (c) => `Gunung dekat ${c} meletus! Tahun ini properti di ${c} tidak untung` },
  { k: 'tourism', type: 'cityMult', mult: 2, cities: ['bali', 'labuanbajo', 'yogya', 'mataram', 'bandung', 'ubud', 'banyuwangi', 'solo', 'belitung', 'gili', 'nusapenida', 'komodo', 'karimunjawa', 'kelimutu', 'pangandaran', 'canggu', 'uluwatu', 'mandalika', 'padar', 'batu', 'gunungkidul', 'waerebo', 'ciwidey'],
    ja: (c) => `${c}がSNSで大バズり！ 観光客殺到で今年の利益2倍`, idn: (c) => `${c} viral di medsos! Turis membludak, untung tahun ini 2x` },
  { k: 'flood', type: 'repair', pct: 20, cities: ['jakarta', 'semarang', 'banjarmasin', 'palembang', 'pontianak', 'cirebon', 'pekalongan', 'bekasi', 'tangerang', 'karawang', 'bojonegoro'],
    ja: (c) => `${c}で大洪水(バンジール)！ 物件の持ち主は価格の20%の修理費`, idn: (c) => `Banjir besar di ${c}! Pemilik properti bayar 20% harga untuk perbaikan` },
  { k: 'coffee', type: 'tagMult', tag: 'coffee', mult: 3,
    ja: () => 'インドネシアコーヒーが世界で大ブーム！ 今年コーヒー系物件の利益3倍', idn: () => 'Kopi Indonesia booming di dunia! Tahun ini properti kopi untung 3x' },
  { k: 'kuliner', type: 'tagMult', tag: 'food', mult: 2,
    ja: () => '屋台グルメ番組が大ヒット！ 今年、食べ物系物件の利益2倍', idn: () => 'Acara kuliner kaki lima meledak! Tahun ini properti makanan untung 2x' },
  { k: 'thr', type: 'cash', amt: 100,
    ja: () => 'THR（年に一度の特別ボーナス）支給！ 全員に 100jt', idn: () => 'THR cair! Semua pemain dapat 100jt' },
  { k: 'seagames', type: 'tagMult', tag: 'tour', mult: 2,
    ja: () => '東南アジアのスポーツ大会を開催！ 今年、観光系物件の利益2倍', idn: () => 'Indonesia tuan rumah pesta olahraga Asia Tenggara! Tahun ini properti wisata untung 2x' },
  { k: 'fuel', type: 'cash', amt: -60,
    ja: () => 'ガソリン代が値上がり…全員 60jt の出費', idn: () => 'Harga BBM naik… semua keluar 60jt' },
  { k: 'ecommerce', type: 'cash', amt: 80,
    ja: () => 'ネット通販セールで副業が大当たり！ 全員に 80jt', idn: () => 'Harbolnas! Jualan online laris, semua dapat 80jt' },
  { k: 'haze', type: 'cityMult', mult: 0.5, cities: ['palangkaraya', 'pontianak', 'palembang', 'banjarmasin', 'tanjungputing', 'lahat'],
    ja: (c) => `${c}が森林火災の煙(ヘイズ)に包まれた… 今年、${c}の物件の利益は半分`, idn: (c) => `${c} diselimuti kabut asap… Tahun ini properti di ${c} untung setengah` },
  { k: 'badminton', type: 'cash', amt: 50,
    ja: () => 'インドネシアがバドミントンの世界大会で優勝！ 国中がお祝いムード、全員に 50jt', idn: () => 'Indonesia juara dunia bulu tangkis! Seluruh negeri berpesta, semua dapat 50jt' },
  { k: 'toll', type: 'tagMult', tag: 'industry', mult: 1.5,
    ja: () => 'ジャワ横断高速道路が全線開通！ 今年、工業系物件の利益1.5倍', idn: () => 'Tol Trans-Jawa tersambung penuh! Tahun ini properti industri untung 1,5x' },
  { k: 'whoosh', type: 'cityMult', mult: 1.5, cities: ['bandung', 'jakarta'],
    ja: (c) => `ジャカルタ〜バンドン高速鉄道が大人気！ 今年、${c}の物件の利益1.5倍`, idn: (c) => `Kereta cepat Jakarta–Bandung laris! Tahun ini properti ${c} untung 1,5x` },
  { k: 'rupiah', type: 'cash', amt: -80,
    ja: () => '物価が急上昇…全員 80jt の出費', idn: () => 'Harga-harga naik… semua keluar 80jt' },
];

// ---------- Board build (per map) ----------
function buildBoard(mapId) {
  const nodes = {}, adj = {}, edges = [];
  NM.nodes.forEach(([id, x, y, type]) => { nodes[id] = { id, type, x, y }; adj[id] = []; });
  NM.links.forEach(([a, b, m]) => { const mode = m === 's' ? 'sea' : 'land'; edges.push({ a, b, mode }); adj[a].push(b); adj[b].push(a); });
  const cities = NM.stations.map((c) => c.id);
  // each square remembers its nearest station (for labels like "blue square near Bogor")
  for (const id of Object.keys(nodes)) if (nodes[id].type !== 'city') {
    const seen = { [id]: 1 }; let fr = [id], near = null;
    while (fr.length && !near) { const nx = []; for (const u of fr) for (const v of adj[u]) if (!seen[v]) { seen[v] = 1; if (nodes[v].type === 'city' && !near) near = v; nx.push(v); } fr = nx; }
    nodes[id].near = near;
    nodes[id].sea = adj[id].some((v) => edges.some((e) => e.mode === 'sea' && ((e.a === id && e.b === v) || (e.b === id && e.a === v))));
  }
  return { id: mapId, nodes, adj, edges, cities };
}
const BOARDS = Object.fromEntries(Object.keys(MAPS).map((k) => [k, buildBoard(k)]));
const board = (st) => BOARDS[st.map];
const CITY = Object.fromEntries(CITIES.map((c) => [c.id, c]));
const tagOf = (idn) => /kopi/i.test(idn) ? 'coffee' : /warung|toko|rumah makan|restoran|kerak|lumpia|pempek|bakso|gudeg|rawon|soto|coto|papeda|durian|bika|tinutuan|nasi|batagor|kaki lima|rendang/i.test(idn) ? 'food' : /tur|resor|selam|wisata|pesiar|vila|hotel|selancar|yoga|kapal tur/i.test(idn) ? 'tour' : 'other';
const PROP_LIST = [];
Object.entries(PROPS).forEach(([city, list]) => list.forEach((p, i) =>
  PROP_LIST.push({ id: city + ':' + i, city, ja: p[0], idn: p[1], price: p[2], rate: p[3], tag: p[4] || tagOf(p[1]) })));
const PROP = Object.fromEntries(PROP_LIST.map((p) => [p.id, p]));

// ---------- Helpers ----------
function rnd(st) { // mulberry32 kept inside state
  st.rng = (st.rng + 0x6D2B79F5) | 0;
  let t = st.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rint = (st, lo, hi) => lo + Math.floor(rnd(st) * (hi - lo + 1));
const pick = (st, arr) => arr[rint(st, 0, arr.length - 1)];
const round10 = (n) => Math.round(n / 10) * 10;
const yearFactor = (st) => 1 + 0.5 * (st.year - 1);
const clone = (o) => JSON.parse(JSON.stringify(o));
const isRainy = (m) => m >= 11 || m <= 3;

function distances(B, from) {
  const d = { [from]: 0 }, q = [from];
  while (q.length) { const n = q.shift(); for (const m of B.adj[n]) if (d[m] === undefined) { d[m] = d[n] + 1; q.push(m); } }
  return d;
}

// Squares reachable with exactly `steps` moves. No U-turn except at dead ends.
// Like the original game, the destination counts only when you stop on it with the exact number.
function reachable(B, from, steps, dest) {
  const out = {}, seen = new Set();
  (function go(node, prev, left, path) {
    const key = node + '|' + prev + '|' + left;
    if (seen.has(key)) return;
    seen.add(key);
    if (left === 0) { if (!out[node]) out[node] = path; return; }
    const nb = B.adj[node];
    for (const m of nb) { if (m === prev && nb.length > 1) continue; go(m, node, left - 1, path.concat(m)); }
  })(from, null, steps, [from]);
  return out;
}

function flightFare(st, a, b) {
  const N = board(st).nodes, A = N[a], B = N[b];
  return Math.max(50, round10(Math.hypot(A.x - B.x, A.y - B.y) * 0.22));
}
const airports = (st) => board(st).cities.filter((c) => CITY[c].airport);
const owner = (st, id) => (st.owners[id] === undefined ? -1 : st.owners[id]);
function isMonopoly(st, city) {
  const ids = PROPS[city].map((_, i) => city + ':' + i);
  const o = owner(st, ids[0]);
  return o >= 0 && ids.every((id) => owner(st, id) === o);
}
function assets(st, pi) {
  let v = st.players[pi].cash;
  for (const [id, o] of Object.entries(st.owners)) if (o === pi) v += PROP[id].price;
  return v;
}
function propMult(st, p) {
  let m = isMonopoly(st, p.city) ? 2 : 1;
  for (const md of st.mods) if (md.year === st.year && (md.city === p.city || md.tag === p.tag)) m *= md.mult;
  return m;
}
function yearlyIncome(st, pi) {
  let v = 0;
  for (const [id, o] of Object.entries(st.owners)) if (o === pi) { const p = PROP[id]; v += p.price * p.rate / 100 * propMult(st, p); }
  return Math.round(v);
}

// log entry; pop=true also shows it as a popup in the UI
function log(st, k, p, pop) {
  const e = { k, p: p || {}, y: st.year, m: st.month };
  st.log.push(e); if (st.log.length > 300) st.log.shift();
  if (pop) st.news.push(e);
}

function pickDestination(st) {
  const B = board(st), from = st.dest || MAPS[st.map].start, d = distances(B, from);
  const far = rnd(st) < 0.2; // sometimes a far one, so planes and express cards matter
  let pool = B.cities.filter((c) => c !== from && (far ? d[c] >= 30 : d[c] >= 8 && d[c] <= 22));
  if (!pool.length) pool = B.cities.filter((c) => c !== from);
  const c = pick(st, pool);
  st.dest = c;
  st.destBonus = round10((200 + d[c] * 12) * yearFactor(st));
  log(st, 'newDest', { city: c, bonus: st.destBonus });
}

function coverDebt(st, pi) {
  const p = st.players[pi];
  while (p.cash < 0) {
    const mine = Object.keys(st.owners).filter((id) => st.owners[id] === pi).sort((a, b) => PROP[a].price - PROP[b].price);
    if (!mine.length) break;
    const id = mine[0];
    delete st.owners[id];
    p.cash += PROP[id].price / 2;
    log(st, 'forcedSale', { pl: pi, prop: id, amt: PROP[id].price / 2 }, true);
  }
}

function randomCard(st) {
  const total = CARD_KEYS.reduce((s, k) => s + CARDS[k].w, 0);
  let r = rnd(st) * total;
  for (const k of CARD_KEYS) { r -= CARDS[k].w; if (r < 0) return k; }
  return CARD_KEYS[0];
}
function giveCard(st, pi, card) {
  const p = st.players[pi];
  if (p.cards.length >= HAND_MAX) { log(st, 'handFull', { pl: pi }, true); return false; }
  p.cards.push(card);
  return true;
}
const shopCards = (st, id) => { // 5 cards per shop square, fixed per square
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = []; for (let i = 0; out.length < 5 && i < CARD_KEYS.length * 3; i++) { const k = CARD_KEYS[(h + i * 7) % CARD_KEYS.length]; if (!out.includes(k)) out.push(k); }
  return out;
};
const isShop = (st, id) => !!board(st).nodes[id] && board(st).nodes[id].type === 'shop';

function acquirable(st, pi, ti) { // most expensive property of ti that pi can afford
  const cash = st.players[pi].cash;
  return Object.keys(st.owners).filter((id) => st.owners[id] === ti && PROP[id].price <= cash).sort((a, b) => PROP[b].price - PROP[a].price)[0] || null;
}
// can card `card` be used on player ti?
function targetOk(st, card, ti) {
  if (ti === st.cur || !st.players[ti]) return false;
  if (card === 'barter') return st.players[ti].cards.length > 0;
  if (card === 'akuisisi') return !!acquirable(st, st.cur, ti);
  return true;
}

// ---------- Tuyul (money-stealing spirit, the "poverty god") ----------
function farthestFrom(st, city, except) {
  const d = distances(board(st), city);
  let best = -1, bd = -1;
  st.players.forEach((p, i) => { if (i !== except && d[p.pos] > bd) { bd = d[p.pos]; best = i; } });
  return best;
}
function nearestTo(st, pi) {
  const d = distances(board(st), st.players[pi].pos);
  let best = -1, bd = Infinity;
  st.players.forEach((p, i) => { if (i !== pi && d[p.pos] < bd) { bd = d[p.pos]; best = i; } });
  return best;
}
// level: 0 = baby, 1 = normal, 2 = king. Every 4 turns with a normal/baby tuyul, a roulette decides its fate.
const TUYUL_SHOP_N = 6; // number of silly purchase texts in the UI
function tuyulAct(st) {
  const pi = st.tuyul.holder, p = st.players[pi], yf = yearFactor(st), lv = st.tuyul.level;
  const r = rint(st, 0, 4);
  if (lv === 0) {
    if (r <= 1) { const amt = round10(rint(st, 1, 3) * 10 * yf); p.cash -= amt; log(st, 'bToy', { pl: pi, amt }, true); }
    else if (r === 2) log(st, 'bCry', { pl: pi }, true);
    else if (r === 3) { const amt = round10(10 * yf); p.cash += amt; log(st, 'bGift', { pl: pi, amt }, true); }
    else { const amt = round10(Math.min(Math.max(p.cash, 0), 30 * yf)); p.cash -= amt; log(st, 'bSteal', { pl: pi, amt }, true); }
  } else if (lv === 1) {
    if (r === 0 && p.cash > 0) { const amt = round10(p.cash * rint(st, 10, 30) / 100); p.cash -= amt; log(st, 'tSteal', { pl: pi, amt }, true); }
    else if (r === 1 && p.cards.length) { const i = rint(st, 0, p.cards.length - 1); const c = p.cards.splice(i, 1)[0]; log(st, 'tCard', { pl: pi, card: c }, true); }
    else if (r === 2) { const amt = round10(30 * yf); st.players.forEach((q, j) => { if (j !== pi) { q.cash += amt; p.cash -= amt; } }); log(st, 'tTreat', { pl: pi, amt }, true); }
    else if (r === 3 && rnd(st) < 0.5) log(st, 'tSleep', { pl: pi }, true);
    else { const amt = round10(rint(st, 5, 15) * 10 * yf); p.cash -= amt; log(st, 'tShop', { pl: pi, amt, v: rint(st, 0, TUYUL_SHOP_N - 1) }, true); }
  } else {
    const mine = Object.keys(st.owners).filter((id) => st.owners[id] === pi).sort((a, b) => PROP[b].price - PROP[a].price);
    if (r <= 1 && p.cash > 0) { const amt = round10(p.cash / 2); p.cash -= amt; log(st, 'kSteal', { pl: pi, amt }, true); }
    else if (r === 2 && mine.length) { delete st.owners[mine[0]]; log(st, 'kProp', { pl: pi, prop: mine[0] }, true); }
    else if (r === 3 && p.cards.length) { p.cards = []; log(st, 'kCards', { pl: pi }, true); }
    else { const amt = round10(300 * yf); p.cash -= amt; log(st, 'kShop', { pl: pi, amt }, true); }
  }
  coverDebt(st, pi);
  st.tuyul.turns++;
  if (lv < 2 && st.tuyul.turns >= 4) {
    st.tuyul.turns = 0;
    const x = rnd(st);
    const to = lv === 1 ? (x < 0.4 ? 2 : x < 0.75 ? 0 : 1) : (x < 0.6 ? 1 : 0);
    st.tuyul.level = to;
    log(st, 'tRoulette', { pl: pi, from: lv, to }, true);
  }
}

// ---------- Game ----------
function newGame(opts) {
  const n = opts.names.length;
  if (n < 2 || n > 4) throw new Error('players must be 2-4');
  const map = MAPS[opts.map] ? opts.map : 'nusantara';
  const st = {
    v: 7, seq: 0, map,
    players: opts.names.map((name, i) => ({ name: name || 'P' + (i + 1), color: COLORS[i], pos: MAPS[map].start, cash: START_CASH, cards: ['ojek'], skip: 0, slow: 0 })),
    festNow: [],
    owners: {}, cur: 0, month: 4, year: 1, monthsPlayed: 0,
    years: opts.years || 1, diceCount: opts.dice || 1,
    phase: 'start', dice: null, options: null, last: null, pending: null, cardUsed: false,
    dest: null, destBonus: 0, settlement: null, settleSeq: 0,
    tuyul: { holder: -1, level: 1, turns: 0 }, mods: [], nyepi: null, walk: null,
    history: [{ year: 0, assets: opts.names.map(() => START_CASH), income: opts.names.map(() => 0) }],
    log: [], news: [], rng: (opts.seed >>> 0) || 1,
  };
  log(st, 'start', { city: MAPS[map].start });
  pickDestination(st);
  return st;
}

// forward squares for 1-square-at-a-time moves. Empty when out of steps.
function stepOptions(st) {
  if (st.phase !== 'choose' || !st.walk || mustStop(st)) return [];
  const B = board(st), path = st.walk.path, here = path[path.length - 1], prev = path.length > 1 ? path[path.length - 2] : null;
  const nb = B.adj[here];
  return nb.filter((m) => m !== prev || nb.length === 1);
}
const mustStop = (st) => !!st.walk && st.walk.left === 0;
const stepBack = (st) => (st.walk && st.walk.path.length > 1 ? st.walk.path[st.walk.path.length - 2] : null);
function startRoll(st, nDice) {
  const p = st.players[st.cur];
  if (p.slow > 0) { nDice = 1; }
  st.dice = Array.from({ length: nDice }, () => rint(st, 1, 6));
  if (p.slow > 0) { p.slow--; st.dice = [Math.ceil(st.dice[0] / 2)]; log(st, 'slowRoll', { pl: st.cur }); }
  const total = st.dice.reduce((s, x) => s + x, 0);
  st.options = reachable(board(st), p.pos, total, st.dest);
  st.walk = { path: [p.pos], left: total };
  st.phase = 'choose';
  log(st, 'roll', { pl: st.cur, dice: st.dice });
}

function land(st, how, path) {
  const pi = st.cur, p = st.players[pi], B = board(st), node = B.nodes[p.pos], yf = yearFactor(st);
  st.last = { kind: node.type, how };
  // tuyul jumps to whoever the holder passes
  if (path && st.tuyul.holder === pi) {
    for (const sq of path.slice(1)) {
      const other = st.players.findIndex((q, i) => i !== pi && q.pos === sq);
      if (other >= 0) { st.tuyul.holder = other; log(st, 'tPass', { pl: pi, to: other }, true); break; }
    }
  }
  if (p.pos === st.dest) {
    const bonus = st.destBonus;
    p.cash += bonus; st.last.destBonus = bonus;
    log(st, 'arrive', { pl: pi, city: p.pos, amt: bonus }, true);
    const poorest = st.players.map((_, i) => i).sort((a, b) => assets(st, a) - assets(st, b))[0];
    if (poorest === pi) { const c = randomCard(st); if (giveCard(st, pi, c)) log(st, 'lastBonus', { pl: pi, card: c }, true); }
    const far = farthestFrom(st, p.pos, pi);
    const fresh = st.tuyul.holder < 0;
    st.tuyul = { holder: far, level: fresh ? 1 : st.tuyul.level, turns: fresh ? 0 : st.tuyul.turns };
    log(st, 'tCome', { pl: far, lv: st.tuyul.level }, true);
    pickDestination(st);
  }
  if (node.type === 'plus') {
    const amt = round10(rint(st, 5, 15) * 10 * yf * (isRainy(st.month) ? 1 : 1.5));
    p.cash += amt; st.last.amt = amt; log(st, 'plus', { pl: pi, amt });
  } else if (node.type === 'minus') {
    const amt = round10(rint(st, 3, 12) * 10 * yf * (isRainy(st.month) ? 2 : 1));
    p.cash -= amt; st.last.amt = -amt; log(st, 'minus', { pl: pi, amt });
  } else if (node.type === 'event') {
    const ev = rint(st, 0, EVENTS.length - 1);
    const amt = round10(EVENTS[ev][2] * yf);
    p.cash += amt; st.last.ev = ev; st.last.amt = amt; log(st, 'event', { pl: pi, ev, amt });
  } else if (node.type === 'card') {
    const c = randomCard(st);
    if (giveCard(st, pi, c)) { st.last.card = c; log(st, 'cardGet', { pl: pi, card: c }); }
  } else if (node.type === 'shop') log(st, 'shopStop', { pl: pi });
  else {
    log(st, 'stop', { pl: pi, city: p.pos });
    if (st.festNow && st.festNow.includes(p.pos)) { const amt = round10(80 * yf); p.cash += amt; log(st, 'festLand', { pl: pi, city: p.pos, amt }, true); }
    const L = LOCAL[p.pos];
    if (L && rnd(st) < 0.4) { const i = rint(st, 0, L.length - 1), amt = round10(L[i][2] * yf); p.cash += amt; log(st, 'local', { pl: pi, city: p.pos, i, amt }, true); }
  }
  coverDebt(st, pi);
  if (st.tuyul.holder === pi) tuyulAct(st);
  st.phase = 'landed'; st.dice = null; st.options = null;
}

function monthEvent(st) {
  const B = board(st);
  // festivals of this month
  st.festNow = FESTIVALS.filter((f) => f.m === st.month && B.cities.includes(f.city)).map((f) => f.city);
  if (st.festNow.length) {
    st.festNow.forEach((c) => st.mods.push({ city: c, mult: 1.5, year: st.year, k: 'fest' }));
    log(st, 'festMonth', { idx: FESTIVALS.map((f, i) => (f.m === st.month && B.cities.includes(f.city) ? i : -1)).filter((i) => i >= 0) }, true);
  }
  // seasons of local produce
  SEASONS.forEach((se, i) => { if (se.m === st.month && (!se.city || B.cities.includes(se.city))) { st.mods.push({ city: se.city, tag: se.tag, mult: se.mult, year: st.year, k: 'season' }); log(st, 'season', { i }, true); } });
  if (st.month === 3 && B.cities.includes('bali')) { st.nyepi = st.year + '-3'; log(st, 'nyepi', {}, true); }
  if (st.month === 4) log(st, 'dry', {}, true);
  if (st.month === 11) log(st, 'rainy', {}, true);
  if (rnd(st) > 0.45) return;
  const pool = MONTH_EVENTS.filter((e) => !e.cities || e.cities.some((c) => B.cities.includes(c)));
  const ev = pick(st, pool);
  const city = ev.cities ? pick(st, ev.cities.filter((c) => B.cities.includes(c))) : null;
  const yf = yearFactor(st);
  if (ev.type === 'cityMult') st.mods.push({ city, mult: ev.mult, year: st.year, k: ev.k });
  if (ev.type === 'tagMult') st.mods.push({ tag: ev.tag, mult: ev.mult, year: st.year, k: ev.k });
  if (ev.type === 'repair') {
    st.players.forEach((p, i) => {
      let v = 0; for (const [id, o] of Object.entries(st.owners)) if (o === i && PROP[id].city === city) v += PROP[id].price;
      if (v) { p.cash -= round10(v * ev.pct / 100); coverDebt(st, i); }
    });
  }
  if (ev.type === 'cash') st.players.forEach((p, i) => { p.cash += round10(ev.amt * yf); coverDebt(st, i); });
  log(st, 'month', { ev: ev.k, city }, true);
}

function settleYear(st) {
  st.settlement = st.players.map((_, pi) => { const amt = yearlyIncome(st, pi); st.players[pi].cash += amt; return amt; });
  st.settleSeq++;
  st.history.push({ year: st.year, assets: st.players.map((_, i) => assets(st, i)), income: st.settlement });
  log(st, 'settle', { year: st.year, amts: st.settlement });
  st.mods = st.mods.filter((m) => m.year > st.year);
}

function beginTurn(st) {
  const p = st.players[st.cur];
  st.cardUsed = false; st.pending = null; st.last = null; st.phase = 'start';
  if (p.skip > 0) { p.skip--; st.phase = 'skipped'; log(st, 'skipTurn', { pl: st.cur }); return; }
  if (st.nyepi === st.year + '-' + st.month && p.pos === 'bali') { st.phase = 'skipped'; log(st, 'skipNyepi', { pl: st.cur }); }
}

function advance(st) {
  st.cur++;
  if (st.cur >= st.players.length) {
    st.cur = 0; st.monthsPlayed++;
    if (st.month === 3) { // fiscal year ends in March (like the real game)
      settleYear(st);
      if (st.year >= st.years) { st.phase = 'over'; log(st, 'over', {}); return; }
      st.year++;
    }
    st.month = st.month === 12 ? 1 : st.month + 1;
    monthEvent(st);
  }
  beginTurn(st);
}

const canFly = (st) => st.phase === 'start' && !!CITY[st.players[st.cur].pos] && !!CITY[st.players[st.cur].pos].airport && board(st).cities.includes(st.players[st.cur].pos);

function apply(state, a) {
  const st = clone(state);
  st.news = [];
  const pi = st.cur, p = st.players[pi];
  switch (a.type) {
    case 'ROLL':
      if (st.phase !== 'start') throw new Error('not now');
      startRoll(st, st.diceCount); break;
    case 'USE_CARD': {
      if (st.phase !== 'start' || st.cardUsed) throw new Error('not now');
      const i = p.cards.indexOf(a.card); if (i < 0) throw new Error('no card');
      const c = CARDS[a.card];
      if (a.card === 'jamu' && st.tuyul.holder !== pi) throw new Error('no tuyul');
      if (c.kind === 'passive') throw new Error('passive card');
      p.cards.splice(i, 1); st.cardUsed = true;
      log(st, 'useCard', { pl: pi, card: a.card });
      if (c.kind === 'move') startRoll(st, c.n);
      else if (c.kind === 'fixed') { st.dice = []; st.options = reachable(board(st), p.pos, c.n, st.dest); st.walk = { path: [p.pos], left: c.n }; st.phase = 'choose'; }
      else if (c.kind === 'fly') { st.phase = 'fly'; st.pending = a.card; }
      else if (c.kind === 'target') { st.phase = 'target'; st.pending = a.card; }
      else if (c.kind === 'pickN') { st.phase = 'pickN'; st.pending = a.card; }
      else if (a.card === 'arisan') {
        const amt = round10(50 * yearFactor(st));
        st.players.forEach((q, j) => { if (j !== pi) { q.cash -= amt; p.cash += amt; coverDebt(st, j); } });
        log(st, 'arisan', { pl: pi, amt }, true);
      } else if (a.card === 'kopdar') {
        st.players.forEach((q, j) => { if (j !== pi) q.pos = p.pos; }); log(st, 'kopdar', { pl: pi, city: p.pos }, true);
      } else if (a.card === 'jamu') {
        const to = nearestTo(st, pi); st.tuyul.holder = to; log(st, 'jamu', { pl: pi, to }, true);
      }
      break;
    }
    case 'PICKN': {
      if (st.phase !== 'pickN' || !(a.n >= 1 && a.n <= 6)) throw new Error('bad number');
      st.pending = null; st.dice = [a.n];
      st.options = reachable(board(st), p.pos, a.n, st.dest); st.walk = { path: [p.pos], left: a.n }; st.phase = 'choose';
      log(st, 'ojol', { pl: pi, n: a.n }); break;
    }
    case 'TARGET': {
      if (st.phase !== 'target' || !targetOk(st, st.pending, a.pl)) throw new Error('bad target');
      const q = st.players[a.pl];
      const si = q.cards.indexOf('satpam');
      if (si >= 0) { // the guard blocks the attack
        q.cards.splice(si, 1); log(st, 'blocked', { pl: pi, to: a.pl, card: st.pending }, true);
        st.pending = null; st.phase = 'start'; break;
      }
      if (st.pending === 'siput') { q.slow = (q.slow || 0) + 2; log(st, 'siput', { pl: pi, to: a.pl }, true); }
      if (st.pending === 'tukar') { const t = p.pos; p.pos = q.pos; q.pos = t; log(st, 'tukar', { pl: pi, to: a.pl }, true); }
      if (st.pending === 'macet') { q.skip++; log(st, 'macet', { pl: pi, to: a.pl }, true); }
      if (st.pending === 'barter') {
        if (!q.cards.length) throw new Error('no cards');
        const c = q.cards.splice(rint(st, 0, q.cards.length - 1), 1)[0];
        if (p.cards.length < HAND_MAX) p.cards.push(c);
        log(st, 'barter', { pl: pi, to: a.pl, card: c }, true);
      }
      if (st.pending === 'pajak') {
        const amt = Math.max(0, round10(q.cash * 0.2)); q.cash -= amt; p.cash += amt;
        log(st, 'pajak', { pl: pi, to: a.pl, amt }, true);
      }
      if (st.pending === 'akuisisi') {
        const id = acquirable(st, pi, a.pl); if (!id) throw new Error('nothing to buy');
        p.cash -= PROP[id].price; q.cash += PROP[id].price; st.owners[id] = pi;
        log(st, 'akuisisi', { pl: pi, to: a.pl, prop: id, amt: PROP[id].price }, true);
      }
      if (st.pending === 'pindah') {
        const cs = board(st).cities.filter((c) => c !== st.dest && c !== q.pos);
        q.pos = pick(st, cs); log(st, 'pindah', { pl: pi, to: a.pl, city: q.pos }, true);
      }
      st.pending = null; st.phase = 'start'; break;
    }
    case 'OPEN_FLY':
      if (!canFly(st)) throw new Error('no airport'); st.phase = 'fly'; st.pending = null; break;
    case 'CANCEL':
      if (st.phase !== 'fly' && st.phase !== 'target' && st.phase !== 'pickN') throw new Error('not now');
      if (st.pending) { p.cards.push(st.pending); st.cardUsed = false; }
      st.pending = null; st.phase = 'start'; break;
    case 'FLY': {
      if (st.phase !== 'fly') throw new Error('not now');
      if (!airports(st).includes(a.to) || a.to === p.pos) throw new Error('bad flight');
      const fare = st.pending === 'garuda' ? 0 : flightFare(st, p.pos, a.to);
      if (fare > 0 && p.cash < fare) throw new Error('not enough money');
      p.cash -= fare; log(st, 'fly', { pl: pi, from: p.pos, to: a.to, amt: fare });
      p.pos = a.to; st.pending = null; land(st, 'fly', null); break;
    }
    case 'MOVE': // jump straight to a reachable square
      if (st.phase !== 'choose' || !st.options[a.to] || st.walk.path.length > 1) throw new Error('cannot move there');
      { const path = st.options[a.to]; p.pos = a.to; st.walk = null; land(st, 'walk', path); }
      break;
    case 'STEP': { // move one square at a time; stepping onto the previous square = going back
      if (st.phase !== 'choose' || !st.walk) throw new Error('not now');
      const B = board(st), here = st.walk.path[st.walk.path.length - 1];
      if (a.to === stepBack(st) && B.adj[here].length > 1) { st.walk.path.pop(); st.walk.left++; p.pos = a.to; break; }
      if (!stepOptions(st).includes(a.to)) throw new Error('cannot step there');
      st.walk.path.push(a.to); st.walk.left--; p.pos = a.to;
      break;
    }
    case 'UNDO': // go back one square (also out of a dead end)
      if (st.phase !== 'choose' || !stepBack(st)) throw new Error('nothing to undo');
      st.walk.path.pop(); st.walk.left++; p.pos = st.walk.path[st.walk.path.length - 1]; break;
    case 'RESTART': // back to where the move started
      if (st.phase !== 'choose' || !st.walk) throw new Error('not now');
      st.walk.left += st.walk.path.length - 1; st.walk.path = [st.walk.path[0]]; p.pos = st.walk.path[0]; break;
    case 'STOP': { // confirm stopping here
      if (st.phase !== 'choose' || !mustStop(st)) throw new Error('cannot stop yet');
      const path = st.walk.path; st.walk = null; land(st, 'walk', path); break;
    }
    case 'BUY': {
      const pr = PROP[a.prop];
      if (st.phase !== 'landed' || !pr || pr.city !== p.pos) throw new Error('cannot buy here');
      if (owner(st, a.prop) >= 0) throw new Error('already owned');
      if (p.cash < pr.price) throw new Error('not enough money');
      p.cash -= pr.price; st.owners[a.prop] = pi;
      const mono = isMonopoly(st, pr.city);
      log(st, 'buy', { pl: pi, prop: a.prop, amt: pr.price, mono, city: pr.city }, mono);
      break;
    }
    case 'BUY_CARD': {
      if (st.phase !== 'landed' || !isShop(st, p.pos) || !shopCards(st, p.pos).includes(a.card)) throw new Error('no shop');
      const price = CARDS[a.card].price;
      if (p.cash < price || p.cards.length >= HAND_MAX) throw new Error('cannot buy');
      p.cash -= price; p.cards.push(a.card); log(st, 'buyCard', { pl: pi, card: a.card, amt: price }); break;
    }
    case 'SELL_CARD': {
      if (st.phase !== 'landed' || !isShop(st, p.pos)) throw new Error('no shop');
      const i = p.cards.indexOf(a.card); if (i < 0) throw new Error('no card');
      p.cards.splice(i, 1); const amt = CARDS[a.card].price / 2; p.cash += amt; log(st, 'sellCard', { pl: pi, card: a.card, amt }); break;
    }
    case 'END_TURN':
      if (st.phase !== 'landed') throw new Error('not now'); advance(st); break;
    case 'PASS':
      if (st.phase !== 'skipped') throw new Error('not now'); advance(st); break;
    default: throw new Error('unknown action ' + a.type);
  }
  st.seq++;
  return st;
}

const ranking = (st) => st.players.map((p, i) => ({ i, name: p.name, assets: assets(st, i) })).sort((a, b) => b.assets - a.assets);

// A legal random action (tests now; base for CPU players later)
function randomAction(st, r) {
  const p = st.players[st.cur];
  switch (st.phase) {
    case 'start': {
      if (!st.cardUsed && p.cards.length && r() < 0.4) {
        const c = p.cards[Math.floor(r() * p.cards.length)];
        if ((c !== 'jamu' || st.tuyul.holder === st.cur) && CARDS[c].kind !== 'passive') return { type: 'USE_CARD', card: c };
      }
      if (canFly(st) && r() < 0.1) return { type: 'OPEN_FLY' };
      return { type: 'ROLL' };
    }
    case 'choose': { // mostly head for the destination
      if (mustStop(st)) return r() < 0.1 ? { type: 'UNDO' } : { type: 'STOP' };
      if (st.walk.path.length > 1 || r() < 0.2) { if (st.walk.path.length > 1 && r() < 0.05) return { type: 'UNDO' }; const o = stepOptions(st); return { type: 'STEP', to: o[Math.floor(r() * o.length)] }; }
      const k = Object.keys(st.options);
      if (r() < 0.8) { const d = distances(board(st), st.dest); k.sort((a, b) => d[a] - d[b]); return { type: 'MOVE', to: k[0] }; }
      return { type: 'MOVE', to: k[Math.floor(r() * k.length)] };
    }
    case 'fly': {
      const ok = airports(st).filter((c) => c !== p.pos && (st.pending === 'garuda' || flightFare(st, p.pos, c) <= p.cash));
      return ok.length ? { type: 'FLY', to: ok[Math.floor(r() * ok.length)] } : { type: 'CANCEL' };
    }
    case 'target': { const t = st.players.map((_, i) => i).filter((i) => targetOk(st, st.pending, i)); return t.length ? { type: 'TARGET', pl: t[Math.floor(r() * t.length)] } : { type: 'CANCEL' }; }
    case 'skipped': return { type: 'PASS' };
    case 'pickN': return { type: 'PICKN', n: 1 + Math.floor(r() * 6) };
    case 'landed': {
      const buy = PROP_LIST.find((x) => x.city === p.pos && owner(st, x.id) < 0 && x.price <= p.cash);
      if (buy && r() < 0.7) return { type: 'BUY', prop: buy.id };
      if (isShop(st, p.pos) && r() < 0.3) { const c = shopCards(st, p.pos)[0]; if (CARDS[c].price <= p.cash && p.cards.length < HAND_MAX) return { type: 'BUY_CARD', card: c }; }
      return { type: 'END_TURN' };
    }
  }
  return null;
}

// ---------- Self tests ----------
function selfTest() {
  const R = [];
  const t = (name, fn) => { try { const m = fn(); R.push({ name, ok: true, msg: m || '' }); } catch (e) { R.push({ name, ok: false, msg: e.message }); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const play = (opts, limit) => { let s = newGame(opts), n = 0; while (s.phase !== 'over') { s = apply(s, randomAction(s, r)); if (++n > limit) throw new Error('did not finish'); } return [s, n]; };

  for (const m of Object.keys(MAPS)) t(`[${m}] 全マスがつながっている / Semua petak terhubung`, () => {
    const B = BOARDS[m], d = distances(B, MAPS[m].start), all = Object.keys(B.nodes);
    const miss = all.filter((n) => d[n] === undefined); ok(!miss.length, 'unreachable: ' + miss.join(','));
    return all.length + ' squares, ' + B.cities.length + ' cities';
  });
  t('全都市に物件 / Semua kota punya properti', () => { CITIES.forEach((c) => ok(PROPS[c.id] && PROPS[c.id].length && c.ic, c.id)); return PROP_LIST.length + ' properties'; });
  for (const m of Object.keys(MAPS)) t(`[${m}] どこからでも1〜18で移動先がある / Selalu ada tujuan`, () => {
    const B = BOARDS[m]; for (const n of Object.keys(B.nodes)) for (let s = 1; s <= 18; s++) ok(Object.keys(reachable(B, n, s, null)).length > 0, n + ' steps ' + s);
  });
  t('目的地はぴったりでゴール / Tujuan harus pas', () => { const B = BOARDS.nusantara, d = distances(B, 'jakarta').bogor; ok(reachable(B, 'jakarta', d, 'bogor').bogor, 'exact should reach'); ok(!reachable(B, 'jakarta', d + 1, 'bogor').bogor, 'passing should not stop'); });
  t('同じシードなら同じ結果 / Seed sama = hasil sama', () => {
    const run = () => { seed = 99; return JSON.stringify(play({ names: ['A', 'B', 'C'], seed: 123, years: 1 }, 5000)[0]); };
    ok(run() === run(), 'not deterministic');
  });
  t('ヌサンタラ 4人×1年 完走 / Main sampai selesai', () => { const [s, n] = play({ names: ['A', 'B', 'C', 'D'], seed: 5, years: 1, map: 'nusantara' }, 8000); s.players.forEach((q) => ok(Number.isFinite(q.cash), 'NaN')); return n + ' actions, winner ' + ranking(s)[0].name; });
  t('4人×3年 完走 / 4 pemain 3 tahun selesai', () => { const [s, n] = play({ names: ['A', 'B', 'C', 'D'], seed: 42, years: 3 }, 40000); return n + ' actions'; });
  t('トゥユルが登場して動く / Tuyul muncul', () => {
    let hits = 0; for (let k = 0; k < 5; k++) { const [s] = play({ names: ['A', 'B'], seed: 900 + k, years: 1 }, 8000); if (s.log.some((e) => e.k === 'tCome')) hits++; }
    ok(hits > 0, 'tuyul never appeared'); return hits + '/5 games';
  });
  t('カードは1ターン1枚 / 1 kartu per giliran', () => {
    let s = newGame({ names: ['A', 'B'], seed: 1 }); s.players[0].cards = ['arisan', 'arisan'];
    s = apply(s, { type: 'USE_CARD', card: 'arisan' }); let threw = false;
    try { apply(s, { type: 'USE_CARD', card: 'arisan' }); } catch (e) { threw = true; } ok(threw, 'second card allowed');
  });
  t('渋滞カードで相手が1回休み / Macet bikin lawan berhenti', () => {
    let s = newGame({ names: ['A', 'B'], seed: 3 }); s.players[0].cards = ['macet'];
    s = apply(s, { type: 'USE_CARD', card: 'macet' }); s = apply(s, { type: 'TARGET', pl: 1 }); s = apply(s, { type: 'ROLL' });
    s = apply(s, { type: 'MOVE', to: Object.keys(s.options)[0] }); s = apply(s, { type: 'END_TURN' });
    ok(s.phase === 'skipped' && s.cur === 1, 'B should be skipped');
  });
  t('1マスずつ移動 / Jalan per petak', () => {
    let s = newGame({ names: ['A', 'B'], seed: 11 }); s = apply(s, { type: 'ROLL' });
    const n = s.walk.left; let k = 0;
    s = apply(s, { type: 'STEP', to: stepOptions(s)[0] }); s = apply(s, { type: 'UNDO' });
    ok(s.walk.left === n && s.players[0].pos === s.walk.path[0], 'undo failed');
    while (!mustStop(s)) { s = apply(s, { type: 'STEP', to: stepOptions(s)[0] }); k++; }
    ok(s.phase === 'choose', 'should wait for confirmation');
    s = apply(s, { type: 'STOP' });
    ok(s.phase === 'landed' && (k === n || s.log.some((e) => e.k === 'arrive')), 'wrong step count');
  });
  t('奪うカード / Kartu rampas', () => {
    let s = newGame({ names: ['A', 'B'], seed: 2 }); s.players[0].cards = ['pajak']; s.players[1].cash = 1000;
    s = apply(s, { type: 'USE_CARD', card: 'pajak' }); s = apply(s, { type: 'TARGET', pl: 1 });
    ok(s.players[0].cash === 1200 && s.players[1].cash === 800, 'pajak wrong');
    let s2 = newGame({ names: ['A', 'B'], seed: 2 }); s2.players[0].cards = ['akuisisi']; s2.owners['jakarta:0'] = 1;
    s2 = apply(s2, { type: 'USE_CARD', card: 'akuisisi' }); s2 = apply(s2, { type: 'TARGET', pl: 1 });
    ok(s2.owners['jakarta:0'] === 0, 'akuisisi wrong');
  });
  t('トゥユルのルーレット / Rolet tuyul', () => {
    const seen = new Set();
    for (let k = 0; k < 8; k++) { const [s] = play({ names: ['A', 'B', 'C'], seed: 300 + k, years: 2 }, 20000); s.log.filter((e) => e.k === 'tRoulette').forEach((e) => seen.add(e.p.to)); }
    ok(seen.size >= 2, 'roulette outcomes ' + [...seen]); return 'outcomes: ' + [...seen].join(',');
  });
  t('サトパムが攻撃をふせぐ / Satpam menangkis', () => {
    let s = newGame({ names: ['A', 'B'], seed: 4 }); s.players[0].cards = ['pajak']; s.players[1].cards = ['satpam']; s.players[1].cash = 1000;
    s = apply(s, { type: 'USE_CARD', card: 'pajak' }); s = apply(s, { type: 'TARGET', pl: 1 });
    ok(s.players[1].cash === 1000 && !s.players[1].cards.length, 'satpam did not block');
  });
  t('ご当地イベントと祭り / Kejadian lokal & festival', () => {
    const [s] = play({ names: ['A', 'B', 'C'], seed: 61, years: 1 }, 20000);
    const nl = s.log.filter((e) => e.k === 'local').length, nf = s.log.filter((e) => e.k === 'festMonth').length;
    ok(nf >= 6, 'festivals ' + nf); return 'local events ' + nl + ', festival months ' + nf;
  });
  t('全駅にご当地物件 / Semua stasiun punya properti lokal', () => { BOARDS.nusantara.cities.forEach((c) => ok(C.PROPS_NUSANTARA[c], 'no props ' + c)); return BOARDS.nusantara.cities.length + ' stations'; });
  t('コプダルで全員集合 / Kopdar kumpulkan semua', () => {
    let s = newGame({ names: ['A', 'B', 'C'], seed: 6 }); s.players[0].cards = ['kopdar']; s.players[0].pos = 'bali';
    s = apply(s, { type: 'USE_CARD', card: 'kopdar' }); ok(s.players.every((q) => q.pos === 'bali'), 'not gathered');
  });
  t('全駅にご当地イベント / Semua stasiun punya kejadian lokal', () => { BOARDS.nusantara.cities.forEach((c) => ok(LOCAL[c] && LOCAL[c].length, 'no local ' + c)); });
  t('不正な操作は拒否 / Aksi ilegal ditolak', () => {
    const s = newGame({ names: ['A', 'B'], seed: 1 }); let threw = false;
    try { apply(s, { type: 'END_TURN' }); } catch (e) { threw = true; } ok(threw, 'END_TURN at start should fail');
  });
  return R;
}

const Engine = { CITIES, PROPS, EVENTS, CARDS, CARD_KEYS, MONTH_EVENTS, MAPS, BOARDS, CITY, PROP, PROP_LIST, START_CASH, HAND_MAX,
  board, newGame, apply, reachable, flightFare, canFly, airports, owner, isMonopoly, assets, yearlyIncome, propMult, ranking, randomAction,
  selfTest, distances, mustStop, LOCAL, FESTIVALS, SEASONS, ISLANDS, stepBack, isShop, shopCards, isRainy, stepOptions, targetOk, acquirable, TUYUL_SHOP_N };
if (typeof module !== 'undefined') module.exports = Engine; else global.Engine = Engine;
})(this);
