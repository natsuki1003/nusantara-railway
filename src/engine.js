// ===== Nusantara Railway — game engine (no UI) =====
// All rules live here. The UI only calls Engine.apply(state, action).
// State is plain JSON and the RNG lives inside it, so the same actions
// always give the same result (needed later for online play).
(function (global) {
'use strict';

// ---------- Map data ----------
// Stations, squares and links come from data_map.js (generated).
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
  ['サンバルを辛くしすぎて店に行列が！', 'Sambalmu terlalu pedas sampai orang antre!', 90],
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
  ['テンペの新レシピが大ヒット！', 'Resep tempe barumu laris manis!', 100],
  ['ゴトン・ロヨン(助け合い)で家の修理がタダに', 'Gotong royong, perbaikan rumah gratis', 60],
  ['渋滞のバイクの波を抜けてお客さんを送り届けた、チップ大量', 'Tembus macet antar penumpang, dapat tip banyak', 70],
  ['屋台のエス・テー・マニス(甘いお茶)を飲みすぎて歯医者へ', 'Kebanyakan es teh manis, ke dokter gigi', -50],
  ['断食明けの帰省ラッシュ(ムディック)で足止め', 'Terjebak arus mudik', -50],
];

// ---------- Content from data_content.js ----------
const C = typeof module !== 'undefined' ? require('./data_content.js') : global.NUSA_CONTENT;
const NM = typeof module !== 'undefined' ? require('./data_map.js') : global.NUSA_MAP;
const NEW = typeof module !== 'undefined' ? require('./data_new.js') : global.NUSA_NEW;
for (const [id, d] of Object.entries(NEW.NEW_ST)) { C.PROPS_NUSANTARA[id] = d.p; C.LOCAL[id] = d.l; }
C.FESTIVALS.push(...NEW.FEST);
const PEOPLE = NEW.PEOPLE, PEOPLE_AT = {}; PEOPLE.forEach((g, i) => g.at.forEach((c) => (PEOPLE_AT[c] = i)));
// Only the rare peoples of one special place can be met (the others just give the scenes their local clothes).
const RARE = { mentawai: 'mentawai', rimba: 'bukit12', nias: 'nias', gayo: 'takengon', enggano: 'enggano', baduy: 'baduy', samin: 'blora', tengger: 'bromo', baliaga: 'tenganan', bajau: 'wakatobi', manggarai: 'waerebo', lamaholot: 'lamalera', abui: 'alor', atoni: 'fatumnasi', rote: 'rote', sabu: 'sabu', sumba: 'ratenggaro', iban: 'sentarum', kenyah: 'mahulu', meratus: 'loksado', lundayeh: 'krayan', kajang: 'kajang', toraja: 'toraja', buton: 'baubau', halmahera: 'jailolo', seram: 'sawai', tanimbar: 'tanimbar', arfak: 'arfak', mee: 'paniai', dani: 'wamena', ngalum: 'oksibil', asmat: 'asmat', korowai: 'korowai', marind: 'wasur', modo: 'komodo' };
const MEET_AT = {}; PEOPLE.forEach((g, i) => { if (RARE[g.id]) MEET_AT[RARE[g.id]] = i; });
{ // the map file holds every station: build the city list from it
  NM.stations.forEach((s) => CITIES.push(Object.assign({ id: s.id, ja: s.ja, idn: s.idn, ic: s.ic, region: s.region }, C.CITY_PATCH[s.id] || {})));
  Object.assign(PROPS, C.PROPS_NUSANTARA);
}
const { LOCAL, FESTIVALS, SEASONS } = C;

const START_CASH = 1000;
const HAND_MAX = 8;

// ---------- Maps ----------
// Each map has its own (stylized, spread-out) coordinates and routes.
// Route: [from, to, mode, squares?]  squares omitted = generated from distance.
// pos: [x, y, labelBelow?]
const MAPS = {
  nusantara: { ja: `インドネシア全国（${NM.stations.length}駅）`, idn: `Seluruh Indonesia (${NM.stations.length} stasiun)`, start: 'jakarta' },
};
const ISLANDS = NM.islands;
// Which part of the country the goals come from (the whole map can always be walked).
const REG_AREA = (r) => (/^(ジャワ|バリ|ロンボク)/.test(r) ? 'jawa' : /^(スマトラ|バンカ|カリマンタン)/.test(r) ? 'barat' : 'timur');
const AREAS = { all: { start: 'jakarta', of: () => true }, jawa: { start: 'jakarta', of: (a) => a === 'jawa' }, barat: { start: 'jakarta', of: (a) => a !== 'timur' }, timur: { start: 'makassar', of: (a) => a === 'timur' } };


// ---------- Cards ----------
// kind: move (dice n) / fixed (exactly n steps) / fly / target / self
// price = first-year price (goes up with the years, like every amount in the game)
// uses: true = can be used several times (PASS_SAFE times for sure, then it runs out with a 30% chance each time); noshop = only from squares
// st.r = rule number. Games and rooms begun before rule 2 go on with the rules they began with. Rule 3 = rule 2, and the amounts go on growing after year 5.
const CARDS = {
  ojek:   { ja: 'オジェックカード', idn: 'Kartu Ojek', dja: 'サイコロ2個で進む', did: 'Maju dengan 2 dadu', price: 100, kind: 'move', n: 2, w: 6 },
  langganan: { ja: 'オジェック定期券', idn: 'Kartu Ojek Langganan', dja: 'サイコロ2個で進む。3回は必ず使える', did: 'Maju dengan 2 dadu, pasti bisa dipakai 3 kali', price: 400, p2: 500, kind: 'move', n: 2, w: 4, uses: true },
  whoosh: { ja: '高速鉄道カード', idn: 'Kartu Kereta Cepat', dja: 'サイコロ3個で進む', did: 'Maju dengan 3 dadu', price: 250, kind: 'move', n: 3, w: 4 },
  cepatpass: { ja: '高速鉄道パス', idn: 'Kartu Langganan Kereta Cepat', dja: 'サイコロ3個で進む。3回は必ず使える', did: 'Maju dengan 3 dadu, pasti bisa dipakai 3 kali', price: 900, p2: 1200, kind: 'move', n: 3, w: 2, uses: true },
  argo:   { ja: 'アルゴ特急カード', idn: 'Kartu Argo', dja: 'サイコロ5個で進む（ジャワ島の特急列車）', did: 'Maju dengan 5 dadu (kereta eksekutif)', price: 800, kind: 'move', n: 5, w: 2 },
  becak:  { ja: 'ベチャカード', idn: 'Kartu Becak', dja: 'ちょうど1マスだけ進む', did: 'Maju tepat 1 petak', price: 50, kind: 'fixed', n: 1, w: 4 },
  ojol:   { ja: 'オジョルカード', idn: 'Kartu Ojol', dja: '1〜6の好きな数だけ進める（アプリで呼ぶバイクタクシー）', did: 'Maju 1–6 petak sesukamu (ojek online)', price: 400, kind: 'pickN', w: 3 },
  heli:   { ja: 'ヘリコプターカード', idn: 'Kartu Helikopter', dja: '4か所のヘリポートから選んで飛べる', did: 'Pilih 1 dari 4 helipad lalu terbang ke sana', price: 300, kind: 'heli', w: 3 },
  garuda: { ja: 'ガルーダカード', idn: 'Kartu Garuda', dja: 'すべてのヘリポートから、好きな所へ飛べる', did: 'Terbang ke helipad mana saja', price: 600, kind: 'fly', w: 2 },
  tikus:  { ja: 'ジャラン・ティクス(抜け道)カード', idn: 'Kartu Jalan Tikus', dja: '目的地まで1〜9マスの所へワープする', did: 'Langsung ke petak yang jaraknya 1–9 dari tujuan', price: 700, kind: 'warp', w: 2 },
  mudik:  { ja: 'ムディック(帰省)カード', idn: 'Kartu Mudik', dja: '自分の物件がある駅のどれかへ帰る。家族からおこづかいももらえる', did: 'Pulang ke salah satu kota yang ada propertimu, plus uang saku dari keluarga', price: 150, kind: 'warp', w: 2 },
  macet:  { ja: '大渋滞カード', idn: 'Kartu Macet', dja: '相手1人を1回休みにする', did: 'Satu lawan tidak bisa jalan 1 giliran', price: 200, kind: 'target', w: 4 },
  siput:  { ja: 'カタツムリカード', idn: 'Kartu Siput', dja: '相手は次の3回、サイコロ1個で出目も半分。サイコロを増やすカードも使えない', did: 'Lawan 3 giliran berikutnya cuma 1 dadu dan angkanya dibagi dua. Kartu penambah dadu juga tidak bisa dipakai', price: 250, kind: 'target', w: 3 },
  lampu:  { ja: 'マティ・ランプ(停電)カード', idn: 'Kartu Mati Lampu', dja: '町じゅう停電！ 自分以外の全員が1回休み', did: 'Listrik padam! Semua lawan istirahat 1 giliran', price: 800, kind: 'self', w: 1 },
  pindah: { ja: 'ぶっとびカード', idn: 'Kartu Pindah', dja: '相手1人をランダムな駅へ飛ばす', did: 'Lempar satu lawan ke stasiun acak', price: 250, kind: 'target', w: 3 },
  angin:  { ja: 'マスック・アンギン(おなら)カード', idn: 'Kartu Masuk Angin', dja: '相手をおならで、目的地から遠い方へ吹き飛ばす', did: 'Kentut! Satu lawan terpental menjauh dari tujuan', price: 300, kind: 'target', w: 3 },
  tukar:  { ja: '入れかえカード', idn: 'Kartu Tukar Tempat', dja: '相手と自分の居場所を入れかえる', did: 'Tukar posisimu dengan posisi lawan', price: 350, kind: 'target', w: 2 },
  kopdar: { ja: 'コプダル(オフ会)カード', idn: 'Kartu Kopdar', dja: '他の全員を、自分のいる場所に呼び集める', did: 'Panggil semua pemain lain ke tempatmu', price: 300, kind: 'self', w: 2 },
  kambing: { ja: 'ヤギの昼寝カード', idn: 'Kartu Kambing Tidur', dja: '今いるマスでヤギが昼寝。3か月だれも通れない（駅では使えない）', did: 'Kambing tidur di petakmu. 3 bulan tidak bisa dilewati (tidak bisa di stasiun)', price: 200, kind: 'self', w: 3 },
  barter: { ja: 'バーターカード', idn: 'Kartu Barter', dja: '相手のカードを1枚ランダムにうばう', did: 'Ambil 1 kartu acak milik lawan', price: 300, kind: 'target', w: 3 },
  petasan: { ja: 'プタサン(爆竹)カード', idn: 'Kartu Petasan', dja: '自分以外の全員のカードを1〜3枚ずつ燃やす', did: 'Bakar 1–3 kartu setiap lawan', price: 500, kind: 'self', w: 2 },
  pajak:  { ja: '税務調査カード', idn: 'Kartu Pajak', dja: '相手の所持金の30%を没収して自分のものに', did: 'Sita 30% uang lawan untukmu', price: 500, kind: 'target', w: 2 },
  akuisisi: { ja: '買収カード', idn: 'Kartu Akuisisi', dja: '相手の物件を1つ、定価で強制的に買い取る（買える中で一番高いもの）', did: 'Paksa beli 1 properti lawan dengan harga normal (yang termahal yang bisa dibeli)', price: 600, kind: 'target', w: 1 },
  dompet: { ja: 'お財布交換カード', idn: 'Kartu Tukar Dompet', dja: '相手と所持金をまるごと入れかえる。借金も押し付けられる！', did: 'Tukar seluruh uang dengan lawan. Utang pun ikut pindah!', price: 1500, kind: 'target', w: 1 },
  gotong: { ja: 'ゴトン・ロヨン(助け合い)カード', idn: 'Kartu Gotong Royong', dja: '全員の所持金を合計して、同じ額ずつ分ける', did: 'Uang semua pemain dikumpulkan lalu dibagi rata', price: 1000, kind: 'self', w: 1 },
  nekat:  { ja: 'ネカット(いちかばちか)カード', idn: 'Kartu Nekat', dja: 'サイコロ2個で9以上なら、全員の所持金を総取り！', did: 'Lempar 2 dadu: 9 ke atas, semua uang lawan jadi milikmu!', price: 600, kind: 'self', w: 1 },
  arisan: { ja: 'アリサンカード', idn: 'Kartu Arisan', dja: '他の全員からお金を集める', did: 'Tarik uang dari setiap pemain lain', price: 400, kind: 'self', w: 4 },
  celengan: { ja: 'チェレンガン(貯金箱)カード', idn: 'Kartu Celengan', dja: '1年間、毎月お金が増える', did: 'Selama 1 tahun uangmu bertambah tiap bulan', price: 700, kind: 'self', w: 2 },
  warisan: { ja: 'ワリサン(遺産)カード', idn: 'Kartu Warisan', dja: '遠い親せきの遺産が入り、大金をもらえる', did: 'Dapat warisan besar dari kerabat jauh', price: 3000, kind: 'self', w: 1, noshop: true },
  diskon: { ja: 'ディスコン90%カード', idn: 'Kartu Diskon 90%', dja: '次に買う物件1つが、10分の1の値段になる', did: 'Properti berikutnya yang kamu beli diskon 90%', price: 1200, kind: 'self', w: 1 },
  fotokopi: { ja: 'フォトコピー(コピー屋)カード', idn: 'Kartu Fotokopi', dja: '手持ちで一番高いカードを1枚コピーする', did: 'Gandakan kartu termahal di tanganmu', price: 400, kind: 'self', w: 2 },
  ganti:  { ja: '目的地チェンジカード', idn: 'Kartu Ganti Tujuan', dja: '目的地を選び直す', did: 'Tujuan diundi ulang', price: 300, kind: 'self', w: 2 },
  putih:  { ja: 'プムティハン(借金帳消し)カード', idn: 'Kartu Pemutihan', dja: '借金のある人は全員、所持金が0になる', did: 'Semua utang diputihkan: uang minus jadi 0', price: 100, kind: 'self', w: 4 },
  jamu:   { ja: 'ジャムウカード', idn: 'Kartu Jamu', dja: '自分に付いたトゥユルを一番近い相手に押し付ける', did: 'Pindahkan tuyul ke lawan terdekat', price: 300, kind: 'self', w: 3 },
  menyan: { ja: 'クムニャン(お香)カード', idn: 'Kartu Kemenyan', dja: '相手に付いているトゥユルを、トゥユル王に変える', did: 'Ubah tuyul milik lawan jadi Raja Tuyul', price: 500, kind: 'self', w: 2 },
  ruwat:  { ja: 'ルワタン(厄払い)カード', idn: 'Kartu Ruwatan', dja: '自分に付いた王や変身トゥユルを、赤ちゃんに戻す', did: 'Jinakkan Raja Tuyul (atau wujud jahat lain) jadi bayi', price: 500, kind: 'self', w: 2 },
  satpam: { ja: 'サトパム(警備員)カード', idn: 'Kartu Satpam', dja: '持っているだけで、相手の妨害・強奪カードを1回ふせぐ', did: 'Cukup disimpan: menangkis 1 kartu serangan lawan', price: 250, kind: 'passive', w: 3 },
};
const CARD_KEYS = Object.keys(CARDS);
const PASS_SAFE = 3, RED_X = 10, RED_MONTHS = 6, TUYUL_CARDS = ['jamu', 'menyan', 'ruwat'];

// ---------- Big monthly events ----------
// type: cityMult (income this year), tagMult, repair (owners pay % of value), cash (everyone +/-)
const MONTH_EVENTS = [
  { k: 'volcano', type: 'cityMult', mult: 0, cities: ['krakatau', 'bromo', 'kintamani', 'rinjani', 'dieng', 'lembang', 'ijen', 'kaliurang', 'kediri', 'lumajang', 'kuningan', 'garut', 'bajawa', 'kelimutu', 'berastagi', 'bukittinggi', 'kerinci', 'tomohon', 'sangihe', 'ternate', 'larantuka', 'lembata', 'karangasem', 'sape'],
    ja: (c) => `${c}の近くの火山が噴火！ 今年、${c}の物件は利益ゼロ`, idn: (c) => `Gunung dekat ${c} meletus! Tahun ini properti di ${c} tidak untung` },
  { k: 'tourism', type: 'cityMult', mult: 2, cities: ['bali', 'labuanbajo', 'yogya', 'mataram', 'bandung', 'ubud', 'banyuwangi', 'solo', 'belitung', 'gili', 'nusapenida', 'komodo', 'karimunjawa', 'kelimutu', 'pangandaran', 'canggu', 'uluwatu', 'mandalika', 'padar', 'batu', 'gunungkidul', 'waerebo', 'ciwidey', 'toba', 'sabang', 'bukitlawang', 'mentawai', 'bintan', 'derawan', 'toraja', 'bunaken', 'wakatobi', 'togean', 'banda', 'kei', 'rajaampat', 'wayag', 'alor', 'waingapu', 'morotai', 'sawai'],
    ja: (c) => `${c}が旅行雑誌の表紙に！ 観光客が殺到して今年の利益2倍`, idn: (c) => `${c} jadi sampul majalah wisata! Turis membludak, untung tahun ini 2x` },
  { k: 'flood', type: 'repair', pct: 20, cities: ['jakarta', 'semarang', 'banjarmasin', 'palembang', 'pontianak', 'cirebon', 'pekalongan', 'bekasi', 'tangerang', 'karawang', 'bojonegoro', 'medan', 'jambi', 'samarinda', 'sintang', 'demak', 'manado', 'kendari', 'sorong'],
    ja: (c) => `${c}で大洪水(バンジール)！ 物件の持ち主は価格の20%の修理費`, idn: (c) => `Banjir besar di ${c}! Pemilik properti bayar 20% harga untuk perbaikan` },
  { k: 'coffee', type: 'tagMult', tag: 'coffee', mult: 3,
    ja: () => 'インドネシアコーヒーが世界で大ブーム！ 今年コーヒー系物件の利益3倍', idn: () => 'Kopi Indonesia booming di dunia! Tahun ini properti kopi untung 3x' },
  { k: 'kuliner', type: 'tagMult', tag: 'food', mult: 2,
    ja: () => '屋台グルメ番組が大ヒット！ 今年、食べ物系物件の利益2倍', idn: () => 'Acara kuliner kaki lima meledak! Tahun ini properti makanan untung 2x' },
  { k: 'thr', type: 'cash', amt: 500,
    ja: () => 'THR（年に一度の特別ボーナス）支給！ 全員がもらえる', idn: () => 'THR cair! Semua pemain dapat bonus' },
  { k: 'seagames', type: 'tagMult', tag: 'tour', mult: 2,
    ja: () => '東南アジアのスポーツ大会を開催！ 今年、観光系物件の利益2倍', idn: () => 'Indonesia tuan rumah pesta olahraga Asia Tenggara! Tahun ini properti wisata untung 2x' },
  { k: 'fuel', type: 'cash', amt: -300,
    ja: () => 'ガソリン代が値上がり…全員が出費', idn: () => 'Harga BBM naik… semua keluar uang' },
  { k: 'ecommerce', type: 'cash', amt: 400,
    ja: () => '全国の市場(パサール)が大にぎわい！ 全員がもうかった', idn: () => 'Pasar di seluruh negeri ramai! Semua dapat untung' },
  { k: 'haze', type: 'cityMult', mult: 0.5, cities: ['palangkaraya', 'pontianak', 'palembang', 'banjarmasin', 'tanjungputing', 'lahat', 'pekanbaru', 'jambi', 'bukit12', 'sampit', 'ketapang'],
    ja: (c) => `${c}が森林火災の煙(ヘイズ)に包まれた… 今年、${c}の物件の利益は半分`, idn: (c) => `${c} diselimuti kabut asap… Tahun ini properti di ${c} untung setengah` },
  { k: 'badminton', type: 'cash', amt: 300,
    ja: () => 'インドネシアがバドミントンの世界大会で優勝！ 全員にお祝い金', idn: () => 'Indonesia juara dunia bulu tangkis! Semua dapat bonus' },
  { k: 'toll', type: 'tagMult', tag: 'industry', mult: 1.5,
    ja: () => 'ジャワ横断高速道路が全線開通！ 今年、工業系物件の利益1.5倍', idn: () => 'Tol Trans-Jawa tersambung penuh! Tahun ini properti industri untung 1,5x' },
  { k: 'whoosh', type: 'cityMult', mult: 1.5, cities: ['bandung', 'jakarta'],
    ja: (c) => `ジャカルタ〜バンドン高速鉄道が大人気！ 今年、${c}の物件の利益1.5倍`, idn: (c) => `Kereta cepat Jakarta–Bandung laris! Tahun ini properti ${c} untung 1,5x` },
  { k: 'rupiah', type: 'cash', amt: -400,
    ja: () => '物価が急上昇…全員が出費', idn: () => 'Harga-harga naik… semua keluar uang' },
];

// ---------- Board build (per map) ----------
// Heliports (32) and prize-draw squares (24) are spread evenly: each new one is the square farthest from the others.
const HELI_N = 32, PRIZE_N = 24;
function spreadSquares(nodes, adj, from, n, okTypes, type) {
  const bfs = (src) => { const d = {}, q = []; src.forEach((x) => { d[x] = 0; q.push(x); }); for (let i = 0; i < q.length; i++) for (const m of adj[q[i]]) if (d[m] === undefined) { d[m] = d[q[i]] + 1; q.push(m); } return d; };
  const chosen = [], ok = (id) => okTypes.includes(nodes[id].type) && adj[id].length > 1 && !nodes[id].air;
  const d0 = bfs([from]); chosen.push(Object.keys(nodes).filter((id) => ok(id) && d0[id] >= 4).sort((a, b) => d0[a] - d0[b] || (a < b ? -1 : 1))[0]);
  while (chosen.length < n) { const d = bfs(chosen); chosen.push(Object.keys(nodes).filter(ok).sort((a, b) => d[b] - d[a] || (a < b ? -1 : 1))[0]); }
  chosen.forEach((id) => (nodes[id].type = type)); return chosen;
}
// Airports are squares of their own at the water's edge; the air routes run over the sea with few, far-apart squares.
const AIRPORTS = NM.stations.filter((c) => c.airport).map((c) => c.id);
const type_ap = (id) => id.startsWith('ap_');
function buildBoard(mapId) {
  const nodes = {}, adj = {}, edges = [];
  NM.nodes.forEach(([id, x, y, type]) => { nodes[id] = { id, type, x, y }; if (/^a\d+$/.test(id)) nodes[id].air = true; adj[id] = []; });
  NM.links.forEach(([a, b, m]) => { const mode = m === 'a' ? 'air' : m === 's' ? 'sea' : 'land'; edges.push({ a, b, mode }); adj[a].push(b); adj[b].push(a); });
  const cities = NM.stations.map((c) => c.id);
  const helis = spreadSquares(nodes, adj, 'jakarta', HELI_N, ['plus', 'minus'], 'heli');
  spreadSquares(nodes, adj, 'bandung', PRIZE_N, ['event', 'plus'], 'prize');
  // each square remembers its nearest station (for labels like "blue square near Bogor")
  const seaAt = {}; edges.forEach((e) => { if (e.mode === 'sea') seaAt[e.a] = seaAt[e.b] = true; });
  for (const id of Object.keys(nodes)) if (nodes[id].type !== 'city') {
    const seen = { [id]: 1 }; let fr = [id], near = null;
    while (fr.length && !near) { const nx = []; for (const u of fr) for (const v of adj[u]) if (!seen[v]) { seen[v] = 1; if (nodes[v].type === 'city' && !near) near = v; nx.push(v); } fr = nx; }
    nodes[id].near = near;
    if (type_ap(id)) nodes[id].near = id.slice(3);
    nodes[id].sea = !!seaAt[id];
  }
  return { id: mapId, nodes, adj, edges, cities, helis };
}
const BOARDS = Object.fromEntries(Object.keys(MAPS).map((k) => [k, buildBoard(k)]));
const board = (st) => BOARDS[st.map];
const CITY = Object.fromEntries(CITIES.map((c) => [c.id, c]));
const tagOf = (idn) => /kopi/i.test(idn) ? 'coffee' : /warung|toko|rumah makan|restoran|kerak|lumpia|pempek|bakso|gudeg|rawon|soto|coto|papeda|durian|bika|tinutuan|nasi|batagor|kaki lima|rendang/i.test(idn) ? 'food' : /tur|resor|selam|wisata|pesiar|vila|hotel|selancar|yoga|kapal tur/i.test(idn) ? 'tour' : 'other';
// Prices like the original game: cheap shops with fat profit next to factories nobody can afford at first.
// data_content.js holds the "feel" (10 = snack stall ... 6000 = giant); this turns it into the real price and yield.
const nice = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; };
const realPrice = (p) => nice(100 * (p / 10) ** 1.5);
const realRate = (p, rate) => Math.min(100, Math.max(2, Math.round(rate * 1.6 * (100 / realPrice(p)) ** 0.22))); // cheap shops earn their price back in a year or two, big buildings take ten
// farm: 1 = fields, orchards, forests, animals; 2 = fishing and sea farms. Only the places where things grow or are caught, not shops and factories.
const farmOf = (ja, idn, tag) => { if (tag === 'coffee' ? !/農園|畑/.test(ja) : tag !== 'farm' || /屋$|問屋|工場|工房|市場|精米所|干し(エビ|魚)/.test(ja)) return 0; return /漁|養殖|真珠|海藻|ナマコ/.test(ja) ? 2 : 1; };
const PROP_LIST = [];
Object.entries(PROPS).forEach(([city, list]) => list.forEach((p, i) =>
  PROP_LIST.push({ id: city + ':' + i, city, ja: p[0], idn: p[1], price: realPrice(p[2]), rate: realRate(p[2], p[3]), tag: p[4] || tagOf(p[1]), farm: farmOf(p[0], p[1], p[4] || tagOf(p[1])) })));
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
const YF = [1, 3, 8, 20, 50]; const YEARS_MAX = 100; // as in the original
const yearFactor = (st) => ((st.r || 0) >= 3 && st.year > YF.length ? st.year * 10 : YF[Math.min(st.year, YF.length) - 1]); // everything gets bigger every year; from year 6 on ten times the year (year 10: 100, year 100: 1000)
const r2 = (st) => (st.r || 0) >= 2;
const cardPrice = (st, k) => ((r2(st) && CARDS[k].p2) || CARDS[k].price) * yearFactor(st);
const buyPrice = (st, id) => Math.round(PROP[id].price * (st.players[st.cur].disc ? 0.1 : 1));
const clone = (o) => JSON.parse(JSON.stringify(o));
const isRainy = (m) => m >= 11 || m <= 3;

function distances(B, from) {
  const d = { [from]: 0 }, q = [from];
  while (q.length) { const n = q.shift(); for (const m of B.adj[n]) if (d[m] === undefined) { d[m] = d[n] + 1; q.push(m); } }
  return d;
}

// Squares reachable with exactly `steps` moves. No U-turn except at dead ends.
// Like the original game, the destination counts only when you stop on it with the exact number.
function reachable(B, from, steps, dest, blocked) {
  const out = {}, seen = new Set();
  (function go(node, prev, left, path) {
    const key = node + '|' + prev + '|' + left;
    if (seen.has(key)) return;
    seen.add(key);
    if (left === 0) { if (!out[node]) out[node] = path; return; }
    let nb = B.adj[node]; if (blocked) { const fr = nb.filter((m) => !blocked[m]); if (fr.length) nb = fr; }
    for (const m of nb) { if (m === prev && nb.length > 1) continue; go(m, node, left - 1, path.concat(m)); }
  })(from, null, steps, [from]);
  return out;
}

// squares you can finish on, with the way there. The one who carries the tuyul walks past a rival when there is such a way.
function waysFor(st, pi, n) {
  const B = board(st), from = st.players[pi].pos, g = goats(st), out = reachable(B, from, n, st.dest, g); if (!st.wy || st.tuyul.holder !== pi || n > 40) return out;
  const riv = {}; st.players.forEach((q, i) => { if (i !== pi) riv[q.pos] = 1; }); const seen = new Set(), best = {};
  (function go(node, prev, left, path, met) {
    const key = node + '|' + prev + '|' + left + '|' + met; if (seen.has(key)) return; seen.add(key);
    if (left === 0) { if (met && !best[node]) best[node] = path; return; }
    let nb = B.adj[node]; const fr = nb.filter((m) => !g[m]); if (fr.length) nb = fr;
    for (const m of nb) { if (m === prev && nb.length > 1) continue; go(m, node, left - 1, path.concat(m), met || (riv[m] ? 1 : 0)); }
  })(from, null, n, [from], 0);
  for (const k in best) if (out[k]) out[k] = best[k];
  return out;
}

const heliports = (st) => board(st).helis;
// what a square does right now (the red tuyul can turn squares red for a while)
// They are red only for the player the red tuyul sat on (st.redP: one list per player), so on their turns only.
const redOf = (st, pi) => (r2(st) ? (st.redP && st.redP[pi]) || {} : st.redSq || {});
const redLeft = (st, id, pi = st.cur) => Math.max(0, (redOf(st, pi)[id] || 0) - st.monthsPlayed);
const isRedX = (st, id, pi = st.cur) => redLeft(st, id, pi) > 0;
const sqType = (st, id) => (isRedX(st, id) ? 'minus' : board(st).nodes[id].type);
const goats = (st) => { const o = {}; for (const k in st.goats || {}) if (st.goats[k] > st.monthsPlayed) o[k] = 1; return o; };
const owner = (st, id) => (st.owners[id] === undefined ? -1 : st.owners[id]);
function isMonopoly(st, city) {
  const ids = PROPS[city].map((_, i) => city + ':' + i);
  const o = owner(st, ids[0]);
  return o >= 0 && ids.every((id) => owner(st, id) === o);
}
// optional 'adult rules' (st.adult): properties can be extended twice, and visitors pay for their stay
const level = (st, id) => (st.lv && st.lv[id]) || 0;
const propValue = (st, id) => PROP[id].price * (1 + level(st, id));
const UP_MAX = 2;
function rentOf(st, city, pi) { // [[owner, amount]...] that player pi pays when stopping there
  if (!st.adult) return []; const by = {}; PROPS[city].forEach((_, i) => { const id = city + ':' + i, o = owner(st, id); if (o >= 0 && o !== pi) by[o] = (by[o] || 0) + propValue(st, id); });
  return Object.keys(by).map((o) => [+o, Math.max(10, round10(by[o] * (isMonopoly(st, city) ? 0.15 : 0.05)))]);
}
function assets(st, pi) {
  let v = st.players[pi].cash;
  for (const [id, o] of Object.entries(st.owners)) if (o === pi) v += propValue(st, id);
  return v;
}
// Farms, forests and fishing: they earn less but are never sold for a debt (in the original they are safe, too).
const isFarm = (p) => p.farm;
function propMult(st, p) {
  let m = (isMonopoly(st, p.city) ? 2 : 1) * (1 + 1.5 * level(st, p.id));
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

// The original's makers aim for about two arrivals a year: keep the goal within reach most of the time.
function pickDestination(st) {
  const B = board(st), from = st.dest || AREAS[st.area].start, d = distances(B, from), mine = B.cities.filter((c) => c !== from && AREAS[st.area].of(REG_AREA(CITY[c].region)));
  const far = rnd(st) < 0.12;
  let pool = mine.filter((c) => (far ? d[c] >= 26 && d[c] <= 45 : d[c] >= 7 && d[c] <= 18));
  if (!pool.length) pool = mine.filter((c) => d[c] >= 5).sort((a, b) => d[a] - d[b] || (a < b ? -1 : 1)).slice(0, 12);
  const c = pick(st, pool);
  st.dest = c;
  st.destBonus = nice((1500 + d[c] * 80) * yearFactor(st));
  log(st, 'newDest', { city: c, bonus: st.destBonus });
}

// In debt: properties go at half price. The player chooses which ones, right away, even in the middle of somebody else's turn.
// st.debt = the players who still have to choose; phase 'sell' interrupts whatever was going on (st.back).
const sellable = (st, pi) => Object.keys(st.owners).filter((id) => st.owners[id] === pi && !isFarm(PROP[id]));
const actor = (st) => (st.phase === 'sell' ? st.debt[0] : st.cur);
const mustSell = (st, pi) => st.players[pi].cash < 0 && sellable(st, pi).length > 0;
function openDebts(st) {
  if (!st.debt || !st.debt.length) return;
  while (st.debt.length && !mustSell(st, st.debt[0])) st.debt.shift();
  if (st.debt.length) { if (st.phase !== 'sell') { st.back = st.phase; st.phase = 'sell'; } } else if (st.phase === 'sell') { st.phase = st.back; st.back = null; }
}
// "leave it to the secretary": towns owned completely go last; what is lost (half the price + this year's profit) should be small
function sellPlan(st, pi) {
  const need = -st.players[pi].cash, loss = (id) => propValue(st, id) / 2 + PROP[id].price * PROP[id].rate / 100 * propMult(st, PROP[id]), half = (id) => propValue(st, id) / 2, sum = (l) => l.reduce((a, id) => a + half(id), 0);
  const cover = (ids, want) => { // the cheapest way to raise `want` out of ids: one that is enough, or many small ones
    if (want <= 0) return []; const one = ids.filter((id) => half(id) >= want).sort((a, b) => loss(a) - loss(b) || (a < b ? -1 : 1))[0], many = []; let got = 0;
    for (const id of ids.slice().sort((a, b) => loss(a) / half(a) - loss(b) / half(b) || half(a) - half(b) || (a < b ? -1 : 1))) { if (got >= want) break; many.push(id); got += half(id); }
    if (got < want) return ids.slice();
    many.slice().sort((a, b) => loss(b) - loss(a)).forEach((id) => { if (got - half(id) >= want) { got -= half(id); many.splice(many.indexOf(id), 1); } });
    return one && loss(one) <= many.reduce((a, id) => a + loss(id), 0) ? [one] : many;
  };
  const all = sellable(st, pi), free = all.filter((id) => !isMonopoly(st, PROP[id].city)), mono = all.filter((id) => !free.includes(id));
  if (sum(free) >= need) return cover(free, need);
  return free.concat(cover(mono, need - sum(free)));
}
function sellProps(st, pi, ids) {
  const p = st.players[pi]; let sum = 0; ids.forEach((id) => { sum += propValue(st, id) / 2; delete st.owners[id]; if (st.lv) delete st.lv[id]; }); p.cash += sum;
  log(st, 'forcedSale', { pl: pi, prop: ids[0], n: ids.length, amt: sum }, true);
}
function coverDebt(st, pi) {
  if (r2(st)) { if (mustSell(st, pi) && !st.debt.includes(pi)) st.debt.push(pi); return; }
  const p = st.players[pi], sold = []; let sum = 0;
  while (p.cash < 0) {
    const mine = Object.keys(st.owners).filter((x) => st.owners[x] === pi).sort((a, b) => propValue(st, a) - propValue(st, b) || (a < b ? -1 : 1)); if (!mine.length) break;
    const id = mine.find((x) => propValue(st, x) / 2 >= -p.cash) || mine[mine.length - 1]; // one sale that is just enough, so that as few towns as possible are lost
    delete st.owners[id]; p.cash += propValue(st, id) / 2; sum += propValue(st, id) / 2; sold.push(id);
  }
  if (sold.length) log(st, 'forcedSale', { pl: pi, prop: sold[0], n: sold.length, amt: sum }, true);
}

function randomCard(st) {
  const p = st.players[st.cur], W = (k) => (st.noTuyul && TUYUL_CARDS.includes(k) ? 0 : CARDS[k].w) * (k === 'putih' && p.cash < 0 ? 5 : (k === 'jamu' || k === 'ruwat') && st.tuyul.holder === st.cur ? 2 : 1); // a little help for whoever is in trouble
  let r = rnd(st) * CARD_KEYS.reduce((s, k) => s + W(k), 0);
  for (const k of CARD_KEYS) { r -= W(k); if (r < 0) return k; }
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
  const out = []; for (let i = 0; out.length < 5 && i < CARD_KEYS.length * 3; i++) { const k = CARD_KEYS[(h + i * 7) % CARD_KEYS.length]; if (!out.includes(k) && !CARDS[k].noshop && !(st.noTuyul && TUYUL_CARDS.includes(k))) out.push(k); }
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
// a snail walks: no extra dice, no motorbike of your choice (flying away is fine)
const slowBlocks = (st, pi, k) => r2(st) && st.players[pi].slow > 0 && (CARDS[k].kind === 'move' || CARDS[k].kind === 'pickN');
// can this card be used right now?
function cardOk(st, k) {
  const pi = st.cur, p = st.players[pi], t = st.tuyul;
  if (CARDS[k].kind === 'passive') return false;
  if (slowBlocks(st, pi, k)) return false;
  if (k === 'jamu') return t.holder === pi;
  if (k === 'ruwat') return t.holder === pi && t.level >= 2;
  if (k === 'menyan') return t.holder >= 0 && t.holder !== pi && t.level < 2;
  if (k === 'putih') return st.players.some((q) => q.cash < 0);
  if (k === 'fotokopi') return p.cards.filter((c) => c !== 'fotokopi').length > 0;
  if (k === 'mudik') return Object.keys(st.owners).some((id) => st.owners[id] === pi && PROP[id].city !== p.pos);
  if (k === 'kambing') return board(st).nodes[p.pos].type !== 'city' && !goats(st)[p.pos];
  if (k === 'diskon') return !p.disc;
  if (CARDS[k].kind === 'target') return st.players.some((_, i) => targetOk(st, k, i));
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
// level: 0 baby, 1 normal, 2 king, 3 whirlwind, 4 road roller, 5 red.
// After a few turns a normal/baby tuyul starts acting strange and may change. Bad forms calm down again later.
const TUYUL_SHOP_N = 6; // number of silly purchase texts in the UI
const ownedBy = (st, pi) => Object.keys(st.owners).filter((id) => st.owners[id] === pi);
const KING = { sum: 40, mul: 5, omi: [0, 800, 2000, 4000], red: 2, stay: [2, 4] }; // how hard the king hits (first-year money)
function tuyulAct(st) {
  const pi = st.tuyul.holder, p = st.players[pi], yf = yearFactor(st) * (st.players[st.tuyul.holder].cash < 0 ? 0.5 : 1), lv = st.tuyul.level, B = board(st);
  const r = rint(st, 0, 5), dice = (n) => Array.from({ length: n }, () => rint(st, 1, 6));
  if (lv === 0) {
    if (r <= 1) { const amt = rint(st, 3, 8) * 10 * yf; p.cash -= amt; log(st, 'bToy', { pl: pi, amt }, true); }
    else if (r === 2) log(st, 'bCry', { pl: pi }, true);
    else if (r === 3) { const amt = rint(st, 5, 20) * 10 * yf; p.cash += amt; log(st, 'bGift', { pl: pi, amt }, true); }
    else if (r === 4) { const c = randomCard(st); if (p.cards.length < HAND_MAX) { p.cards.push(c); log(st, 'bCard', { pl: pi, card: c }, true); } else log(st, 'bCry', { pl: pi }, true); }
    else { const amt = round10(Math.min(Math.max(p.cash, 0), 100 * yf)); p.cash -= amt; log(st, 'bSteal', { pl: pi, amt }, true); }
  } else if (lv === 1) {
    const mine = ownedBy(st, pi).filter((id) => !r2(st) || !isFarm(PROP[id]));
    if (rnd(st) < (p.cash < 0 ? 0.5 : 0.12)) log(st, 'tSleep', { pl: pi, poor: p.cash < 0 }, true); // nothing to take: it sulks and sleeps
    else if (r === 0 && p.cash > 0) { const amt = round10(p.cash * rint(st, 10, 25) / 100); p.cash -= amt; log(st, 'tSteal', { pl: pi, amt }, true); }
    else if (r === 1 && p.cards.length) { const i = rint(st, 0, p.cards.length - 1); const c = p.cards.splice(i, 1)[0]; log(st, 'tCard', { pl: pi, card: c }, true); }
    else if (r === 2) { const amt = 100 * yf; st.players.forEach((q, j) => { if (j !== pi) { q.cash += amt; p.cash -= amt; } }); log(st, 'tTreat', { pl: pi, amt }, true); }
    else if (r === 3 && mine.length) { const id = pick(st, mine), amt = PROP[id].price / 2; delete st.owners[id]; p.cash += amt; log(st, 'tSell', { pl: pi, prop: id, amt }, true); }
    else if (r === 4 && p.cards.length < HAND_MAX) { const c = randomCard(st), amt = cardPrice(st, c) * 2; p.cards.push(c); p.cash -= amt; log(st, 'tBuy', { pl: pi, card: c, amt }, true); }
    else { const amt = rint(st, 2, 7) * 100 * yf; p.cash -= amt; log(st, 'tShop', { pl: pi, amt, v: rint(st, 0, TUYUL_SHOP_N - 1) }, true); }
  } else if (lv === 2) {
    const mine = ownedBy(st, pi);
    if (r === 0) { const d = dice(10), amt = d.reduce((a, b) => a + b, 0) * KING.sum * yf; p.cash -= amt; log(st, 'kDice', { pl: pi, dice: d, amt }, true); }
    else if (r === 1) { const d = dice(4), amt = d.reduce((a, b) => a * b, 1) * KING.mul * yf; p.cash -= amt; log(st, 'kMul', { pl: pi, dice: d, amt }, true); }
    else if (r === 2 && mine.length) { // everything you own in one town
      const by = {}; mine.forEach((id) => { const c = PROP[id].city; (by[c] = by[c] || []).push(id); });
      const c = Object.keys(by).sort((a, b) => by[b].length - by[a].length || (a < b ? -1 : 1))[0]; by[c].forEach((id) => delete st.owners[id]);
      log(st, 'kTown', { pl: pi, city: c, n: by[c].length, amt: by[c].reduce((a, id) => a + PROP[id].price, 0) }, true);
    } else if (r === 3 && p.cards.length) { const n = p.cards.length; p.cards = []; log(st, 'kCards', { pl: pi, n }, true); }
    else if (r === 4 && p.red > 0) { const amt = p.red * KING.red * (p.cash < 0 ? 0.5 : 1); p.cash -= amt; log(st, 'kRed', { pl: pi, amt }, true); }
    else { const v = pick(st, [0, 1, 1, 1, 2, 2, 3]), amt = KING.omi[v] * yf; p.cash -= amt; log(st, 'kOmi', { pl: pi, v, amt }, true); }
  } else if (lv === 3) { // whirlwind: blows properties away, also those of players nearby
    const d = distances(B, p.pos), lost = [];
    st.players.forEach((q, i) => { if (i !== pi && d[q.pos] > 8) return; const m = ownedBy(st, i); for (let k = i === pi ? rint(st, 1, 3) : 1; k > 0 && m.length; k--) { const id = m.splice(rint(st, 0, m.length - 1), 1)[0]; delete st.owners[id]; lost.push([i, id]); } });
    const amt = 300 * yf; p.cash -= amt; log(st, 'aWind', { pl: pi, lost, amt }, true);
  } else if (lv === 4) { // road roller: drives you along and flattens every property on the way
    const dc = dice(3), path = [p.pos], lost = []; let prev = null;
    for (let k = dc.reduce((a, b) => a + b, 0); k > 0; k--) { const here = path[path.length - 1], nb = B.adj[here], o = nb.filter((m) => m !== prev); prev = here; path.push(pick(st, o.length ? o : nb)); }
    path.slice(1).forEach((id) => { if (B.nodes[id].type === 'city') PROPS[id].forEach((_, i) => { const x = id + ':' + i; if (owner(st, x) >= 0) { lost.push([st.owners[x], x]); delete st.owners[x]; } }); });
    p.pos = path[path.length - 1]; log(st, 'gRoll', { pl: pi, path, lost, dice: dc }, true);
  } else { // red tuyul: paints squares red
    const d = distances(B, p.pos), near = Object.keys(B.nodes).filter((id) => ['plus', 'card', 'event'].includes(B.nodes[id].type) && !isRedX(st, id, pi)).sort((a, b) => d[a] - d[b] || (a < b ? -1 : 1)).slice(0, 14);
    if (r2(st)) { const R = (st.redP[pi] = st.redP[pi] || {}); near.forEach((id) => (R[id] = st.monthsPlayed + RED_MONTHS)); } else { st.redSq = st.redSq || {}; near.forEach((id) => (st.redSq[id] = st.monthsPlayed + 9)); }
    log(st, 'mRed', { pl: pi, n: near.length, sq: near, from: p.pos }, true);
  }
  coverDebt(st, pi);
  st.tuyul.turns++;
  if (lv >= 2) { if (st.tuyul.turns >= (st.tuyul.stay || 4)) { st.tuyul = { holder: pi, level: 1, turns: 0 }; log(st, 'tBack', { pl: pi, from: lv }, true); } return; }
  if (st.tuyul.turns >= 3 && rnd(st) < 0.5) {
    const x = rnd(st) * 100, to = lv === 0 ? (x < 60 ? 1 : x < 80 ? 2 : 0) : x < 34 ? 2 : x < 48 ? 0 : x < 61 ? 3 : x < 74 ? 4 : x < 87 ? 5 : 1;
    changeTuyul(st, to);
  }
}
function changeTuyul(st, to) { const from = st.tuyul.level, pl = st.tuyul.holder; st.tuyul = { holder: pl, level: to, turns: 0, stay: to === 2 ? rint(st, KING.stay[0], KING.stay[1]) : 3 }; log(st, 'tChange', { pl, from, to }, true); }

// ---------- Game ----------
function newGame(opts) {
  const n = opts.names.length;
  if (n < 2 || n > 4) throw new Error('players must be 2-4');
  const map = MAPS[opts.map] ? opts.map : 'nusantara', area = AREAS[opts.area] ? opts.area : 'all';
  const st = {
    v: 10, seq: 0, map, area, met: opts.names.map(() => []),
    adult: !!opts.adult, lv: {},
    players: opts.names.map((name, i) => ({ name: name || 'P' + (i + 1), c: (opts.looks && opts.looks[i] ? opts.looks[i].c : i), v: (opts.looks && opts.looks[i] ? opts.looks[i].v : 'kereta'), pos: AREAS[area].start, cash: START_CASH, cards: ['langganan', 'pindah'], skip: 0, slow: 0, red: 0, save: 0, disc: 0 })),
    festNow: [],
    owners: {}, cur: 0, month: 4, year: 1, monthsPlayed: 0,
    years: Math.min(YEARS_MAX, Math.max(1, opts.years || 1)), diceCount: opts.dice || 1,
    phase: 'start', dice: null, options: null, last: null, pending: null, cardUsed: false,
    dest: null, destBonus: 0, settlement: null, settleSeq: 0,
    tuyul: { holder: -1, level: 1, turns: 0 }, goats: {}, redSq: {}, heliTo: null, mods: [], nyepi: null, walk: null, wy: opts.rules !== undefined && opts.rules < 1 ? 0 : 1, r: opts.rules === undefined ? 3 : opts.rules, noTuyul: opts.tuyul === false ? 1 : 0, redP: [], debt: [], back: null, heliM: null,
    history: [{ year: 0, assets: opts.names.map(() => START_CASH), income: opts.names.map(() => 0) }],
    log: [], news: [], rng: (opts.seed >>> 0) || 1,
  };
  log(st, 'start', { city: AREAS[area].start });
  pickDestination(st);
  return st;
}

// forward squares for 1-square-at-a-time moves. Empty when out of steps.
function stepOptions(st) {
  if (st.phase !== 'choose' || !st.walk || mustStop(st)) return [];
  const B = board(st), path = st.walk.path, here = path[path.length - 1], prev = path.length > 1 ? path[path.length - 2] : null;
  const nb = B.adj[here], g = goats(st), fr = nb.filter((m) => !g[m]), use = fr.length ? fr : nb;
  return use.filter((m) => m !== prev || use.length === 1);
}
const mustStop = (st) => !!st.walk && st.walk.left === 0;
const stepBack = (st) => (st.walk && st.walk.path.length > 1 ? st.walk.path[st.walk.path.length - 2] : null);
function startRoll(st, nDice) {
  const p = st.players[st.cur];
  if (p.slow > 0) { nDice = 1; }
  st.dice = Array.from({ length: nDice }, () => rint(st, 1, 6));
  if (p.slow > 0) { if (!r2(st)) p.slow--; st.dice = [Math.ceil(st.dice[0] / 2)]; log(st, 'slowRoll', { pl: st.cur }); }
  const total = st.dice.reduce((s, x) => s + x, 0);
  st.options = waysFor(st, st.cur, total);
  st.walk = { path: [p.pos], left: total };
  st.phase = 'choose';
  log(st, 'roll', { pl: st.cur, dice: st.dice });
}

function land(st, how, path) {
  const pi = st.cur, p = st.players[pi], B = board(st), node = B.nodes[p.pos], yf = yearFactor(st);
  const kind = sqType(st, p.pos); st.last = { kind, how }; st.heliTo = null;
  if (p.gone) { log(st, 'passEnd', { pl: pi, card: p.gone }, true); delete p.gone; }
  // tuyul jumps to whoever the holder passes
  if (path && st.tuyul.holder === pi) {
    for (const sq of path.slice(1)) {
      const other = st.players.findIndex((q, i) => i !== pi && q.pos === sq);
      if (other >= 0) { st.tuyul.holder = other; log(st, 'tPass', { pl: pi, to: other }, true); break; }
    }
  }
  if (p.pos === st.dest) {
    const bonus = st.destBonus;
    p.cash += bonus; st.last.destBonus = bonus; const debt = p.cash < 0; if (debt) p.cash = 0; // the goal clears what is left of a debt
    log(st, 'arrive', { pl: pi, city: p.pos, amt: bonus, debt }, true);
    const poorest = st.players.map((_, i) => i).sort((a, b) => assets(st, a) - assets(st, b))[0];
    if (poorest === pi) { const c = randomCard(st); if (giveCard(st, pi, c)) log(st, 'lastBonus', { pl: pi, card: c }, true); }
    if (!st.noTuyul) {
    const far = farthestFrom(st, p.pos, pi);
    const fresh = st.tuyul.holder < 0;
    st.tuyul = Object.assign({}, st.tuyul, { holder: far, level: fresh ? 1 : st.tuyul.level, turns: fresh ? 0 : st.tuyul.turns });
    log(st, 'tCome', { pl: far, lv: st.tuyul.level }, true);
    }
    pickDestination(st);
  }
  if (kind === 'plus') {
    const amt = rint(st, 2, 6) * 100 * yf * (isRainy(st.month) ? 1 : 2) / 2;
    p.cash += amt; st.last.amt = amt; log(st, 'plus', { pl: pi, amt });
  } else if (kind === 'minus') {
    const x = isRedX(st, p.pos), amt = rint(st, 2, 6) * 100 * yf * (isRainy(st.month) ? 2 : 1) / 2 * (x ? (r2(st) ? RED_X : 4) : 1);
    p.cash -= amt; p.red += x && r2(st) ? amt / RED_X : amt; st.last.amt = -amt; st.last.x = x; log(st, 'minus', { pl: pi, amt });
  } else if (kind === 'event') {
    const ev = rint(st, 0, EVENTS.length - 1);
    const amt = EVENTS[ev][2] * 4 * yf;
    p.cash += amt; st.last.ev = ev; st.last.amt = amt; log(st, 'event', { pl: pi, ev, amt }, true);
  } else if (kind === 'card') {
    const c = randomCard(st);
    if (giveCard(st, pi, c)) { st.last.card = c; log(st, 'cardGet', { pl: pi, card: c }); }
  } else if (kind === 'airport') { // now and then a present for the passengers
    if (rnd(st) < 0.35) { const c = randomCard(st); if (giveCard(st, pi, c)) { st.last.card = c; log(st, 'airGift', { pl: pi, card: c, city: p.pos.slice(3) }, true); } }
  } else if (kind === 'prize') { // prize draw
    const x = rnd(st), v = x < 0.02 ? 0 : x < 0.1 ? 1 : x < 0.3 ? 2 : x < 0.65 ? 3 : 4, amt = [10000, 3000, 1000, 400, 0][v] * yf;
    p.cash += amt; st.last.v = v; st.last.amt = amt; log(st, 'prize', { pl: pi, v, amt }, true);
  } else if (kind === 'heli') {
    if (p.cash < 0 && rnd(st) < 0.5) { p.cash = 0; log(st, 'heliDebt', { pl: pi }, true); }
    if (how !== 'heli') st.heliTo = heliMonth(st, p.pos);
  } else if (kind === 'shop') log(st, 'shopStop', { pl: pi });
  else {
    log(st, 'stop', { pl: pi, city: p.pos });
    if (st.festNow && st.festNow.includes(p.pos)) { const amt = 500 * yf; p.cash += amt; log(st, 'festLand', { pl: pi, city: p.pos, amt }, true); }
    if (!st.last.destBonus) rentOf(st, p.pos, pi).forEach(([o, amt]) => { p.cash -= amt; st.players[o].cash += amt; log(st, 'rent', { pl: pi, to: o, city: p.pos, amt }, true); });
    const L = LOCAL[p.pos];
    if (meet(st, pi)) { /* met someone: no other local event this time */ } else if (L && rnd(st) < 0.3) { const i = rint(st, 0, L.length - 1), amt = round10(L[i][2] * 4 * yf); p.cash += amt; log(st, 'local', { pl: pi, city: p.pos, i, amt }, true); }
  }
  coverDebt(st, pi);
  st.phase = st.heliTo ? 'heli' : 'landed'; st.dice = null; st.options = null;
}
// Meeting the people of the place: each people is met once per player and kept in the player's friends book.
function meet(st, pi) {
  const p = st.players[pi], g = MEET_AT[p.pos]; if (g === undefined || st.noMeet) return false;
  const G = PEOPLE[g], mine = st.met[pi], yf = yearFactor(st);
  if (mine.includes(G.id)) { if (rnd(st) >= 0.3) return false; const amt = 100 * yf; p.cash += amt; log(st, 'meetAgain', { pl: pi, g, amt }, true); return true; }
  mine.push(G.id); const e = { pl: pi, g, n: mine.length }; let amt = 0;
  if (G.g.t) { if (st.tuyul.holder === pi && st.tuyul.level > 0) { st.tuyul = { holder: pi, level: 0, turns: 0 }; e.calm = 1; } else amt = 500 * yf; }
  else if (G.g.k && !(st.noTuyul && TUYUL_CARDS.includes(G.g.k))) { if (p.cards.length < HAND_MAX) { p.cards.push(G.g.k); e.card = G.g.k; } else amt = 500 * yf; }
  else amt = (G.g.c || 500) * yf;
  if (amt) { p.cash += amt; e.amt = amt; }
  log(st, 'meet', e, true);
  if (mine.length % 5 === 0) { const b = 1000 * yf * (mine.length / 5); p.cash += b; log(st, 'meetBonus', { pl: pi, n: mine.length, amt: b }, true); }
  return true;
}
// four heliports to choose from, different every month (not at the other end of the country)
function heliChoices(st, from) { const dd = distances(board(st), st.dest), near = heliports(st).filter((h) => h !== from).sort((a, b) => dd[a] - dd[b] || (a < b ? -1 : 1)), o = near.slice(0, 10), out = []; while (out.length < 4 && o.length) out.push(o.splice(rint(st, 0, o.length - 1), 1)[0]); return out; }

function heliMonth(st, h) { // a heliport offers the same four all month long, to everybody
  if (!r2(st)) return heliChoices(st, h); if (!st.heliM || st.heliM.m !== st.monthsPlayed) st.heliM = { m: st.monthsPlayed, at: {} };
  return (st.heliM.at[h] = st.heliM.at[h] || heliChoices(st, h)).slice();
}

// Every month at most ONE piece of news pops up (and about half of the months are quiet).
function monthEvent(st) {
  const B = board(st), yf = yearFactor(st);
  st.festNow = [];
  SEASONS.forEach((se, i) => { if (se.m === st.month && (!se.city || B.cities.includes(se.city))) { st.mods.push({ city: se.city, tag: se.tag, mult: se.mult, year: st.year, k: 'season' }); log(st, 'season', { i }); } });
  if (st.month === 3 && st.players.some((p) => p.pos === 'bali')) { st.nyepi = st.year + '-3'; log(st, 'nyepi', {}, true); return; }
  if (st.month === 11) { log(st, 'rainy', {}, true); return; }
  if (st.month === 4) { log(st, 'dry', {}, true); return; }
  const x = rnd(st), fests = FESTIVALS.map((f, i) => i).filter((i) => FESTIVALS[i].m === st.month && B.cities.includes(FESTIVALS[i].city));
  if (x < 0.3 && fests.length) {
    const i = pick(st, fests), c = FESTIVALS[i].city; st.festNow = [c]; st.mods.push({ city: c, mult: 1.5, year: st.year, k: 'fest' });
    log(st, 'festMonth', { i, city: c }, true); return;
  }
  if (x > 0.6) return;
  const pool = MONTH_EVENTS.filter((e) => !e.cities || e.cities.some((c) => B.cities.includes(c)));
  const ev = pick(st, pool);
  const city = ev.cities ? pick(st, ev.cities.filter((c) => B.cities.includes(c))) : null, amt = ev.type === 'cash' ? ev.amt * yf : 0;
  if (ev.type === 'cityMult') st.mods.push({ city, mult: ev.mult, year: st.year, k: ev.k });
  if (ev.type === 'tagMult') st.mods.push({ tag: ev.tag, mult: ev.mult, year: st.year, k: ev.k });
  log(st, 'month', { ev: ev.k, city, amt }, true);
  if (ev.type === 'repair') st.players.forEach((p, i) => {
    let v = 0; for (const [id, o] of Object.entries(st.owners)) if (o === i && PROP[id].city === city) v += PROP[id].price;
    if (v) { p.cash -= round10(v * ev.pct / 100); coverDebt(st, i); }
  });
  if (amt) st.players.forEach((p, i) => { p.cash += amt; coverDebt(st, i); });
}

function settleYear(st) {
  const best = st.players.map((_, pi) => { let b = null; for (const [id, o] of Object.entries(st.owners)) if (o === pi) { const p = PROP[id], v = Math.round(p.price * p.rate / 100 * propMult(st, p)); if (!b || v > b[1]) b = [id, v]; } return b; }); // the property that earned the most
  st.settlement = st.players.map((_, pi) => { const amt = yearlyIncome(st, pi); st.players[pi].cash += amt; return amt; });
  st.settleSeq++;
  st.history.push({ year: st.year, assets: st.players.map((_, i) => assets(st, i)), income: st.settlement, best });
  log(st, 'settle', { year: st.year, amts: st.settlement });
  st.mods = st.mods.filter((m) => m.year > st.year);
}

function beginTurn(st) {
  const p = st.players[st.cur];
  st.cardUsed = false; st.pending = null; st.last = null; st.phase = 'start'; st.tuyulDone = false;
  if (p.save > 0) { p.save--; const amt = 200 * yearFactor(st); p.cash += amt; log(st, 'celengan', { pl: st.cur, amt }); }
  if (p.skip > 0) { p.skip--; st.phase = 'skipped'; log(st, 'skipTurn', { pl: st.cur }); return; }
  if (st.nyepi === st.year + '-' + st.month && p.pos === 'bali') { st.phase = 'skipped'; log(st, 'skipNyepi', { pl: st.cur }); }
}

function advance(st) {
  if (r2(st) && st.players[st.cur].slow > 0) st.players[st.cur].slow--; // three turns, however they were spent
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
      if (!cardOk(st, a.card)) throw new Error('cannot use now');
      if (!c.uses || !r2(st)) { if (!c.uses || rnd(st) < 0.3) p.cards.splice(i, 1); }
      else { p.wear = p.wear || {}; p.wear[a.card] = (p.wear[a.card] || 0) + 1; if (p.wear[a.card] > PASS_SAFE && rnd(st) < 0.3) { p.cards.splice(i, 1); delete p.wear[a.card]; p.gone = a.card; } }
      st.cardUsed = true;
      log(st, 'useCard', { pl: pi, card: a.card });
      if (c.kind === 'move') startRoll(st, c.n);
      else if (c.kind === 'fixed') { st.dice = []; st.options = waysFor(st, pi, c.n); st.walk = { path: [p.pos], left: c.n }; st.phase = 'choose'; }
      else if (c.kind === 'fly') { st.phase = 'fly'; st.pending = a.card; }
      else if (c.kind === 'target') { st.phase = 'target'; st.pending = a.card; }
      else if (c.kind === 'pickN') { st.phase = 'pickN'; st.pending = a.card; }
      else if (a.card === 'arisan') {
        const amt = 300 * yearFactor(st);
        st.players.forEach((q, j) => { if (j !== pi) { q.cash -= amt; p.cash += amt; coverDebt(st, j); } });
        log(st, 'arisan', { pl: pi, amt }, true);
      } else if (a.card === 'kopdar') {
        const fly = st.players.map((q, j) => [j, q.pos, p.pos]).filter((f) => f[1] !== f[2]); st.players.forEach((q, j) => { if (j !== pi) q.pos = p.pos; }); log(st, 'kopdar', { pl: pi, city: p.pos, fly }, true);
      } else if (c.kind === 'heli') { st.heliTo = heliChoices(st, p.pos); st.phase = 'heli'; st.pending = a.card;
      } else if (c.kind === 'warp') {
        const B = board(st); let to;
        if (a.card === 'tikus') { const d = distances(B, st.dest), k = rint(st, 1, 9), at = Object.keys(B.nodes).filter((n) => d[n] === k); to = pick(st, at); }
        else to = pick(st, [...new Set(ownedBy(st, pi).map((id) => PROP[id].city))].filter((x) => x !== p.pos));
        const e = { pl: pi, card: a.card, city: to, fly: [[pi, p.pos, to]] }; if (a.card === 'mudik') { e.amt = 500 * yearFactor(st); p.cash += e.amt; } log(st, 'warp', e, true); p.pos = to; land(st, 'warp', null);
      } else if (a.card === 'lampu') { st.players.forEach((q, j) => { if (j !== pi) q.skip = Math.max(q.skip, 1); }); log(st, 'lampu', { pl: pi }, true);
      } else if (a.card === 'kambing') { st.goats[p.pos] = st.monthsPlayed + 3; log(st, 'kambing', { pl: pi, city: p.pos }, true);
      } else if (a.card === 'petasan') { let n = 0; st.players.forEach((q, j) => { if (j !== pi) for (let k = rint(st, 1, 3); k > 0 && q.cards.length; k--) { q.cards.splice(rint(st, 0, q.cards.length - 1), 1); n++; } }); log(st, 'petasan', { pl: pi, n }, true);
      } else if (a.card === 'gotong') { const amt = Math.round(st.players.reduce((v, q) => v + q.cash, 0) / st.players.length); st.players.forEach((q) => (q.cash = amt)); log(st, 'gotong', { pl: pi, amt }, true); st.players.forEach((_, j) => coverDebt(st, j));
      } else if (a.card === 'nekat') { const d = [rint(st, 1, 6), rint(st, 1, 6)], win = d[0] + d[1] >= 9; let amt = 0; if (win) st.players.forEach((q, j) => { if (j !== pi && q.cash > 0) { amt += q.cash; q.cash = 0; } }); p.cash += amt; log(st, 'nekat', { pl: pi, dice: d, win, amt }, true);
      } else if (a.card === 'celengan') { p.save += 12; log(st, 'celOn', { pl: pi }, true);
      } else if (a.card === 'warisan') { const amt = 5000 * yearFactor(st); p.cash += amt; log(st, 'warisan', { pl: pi, amt }, true);
      } else if (a.card === 'diskon') { p.disc = 1; log(st, 'diskon', { pl: pi }, true);
      } else if (a.card === 'fotokopi') { const k = p.cards.filter((x) => x !== 'fotokopi').sort((x, y) => CARDS[y].price - CARDS[x].price)[0]; p.cards.push(k); log(st, 'fotokopi', { pl: pi, card: k }, true);
      } else if (a.card === 'ganti') { pickDestination(st); log(st, 'ganti', { pl: pi, city: st.dest }, true);
      } else if (a.card === 'putih') { const n = st.players.filter((q) => q.cash < 0).length; st.players.forEach((q) => { if (q.cash < 0) q.cash = 0; }); log(st, 'putih', { pl: pi, n }, true);
      } else if (a.card === 'menyan') { log(st, 'menyan', { pl: pi, to: st.tuyul.holder }); changeTuyul(st, 2);
      } else if (a.card === 'ruwat') { const from = st.tuyul.level; st.tuyul = { holder: pi, level: 0, turns: 0 }; log(st, 'ruwat', { pl: pi, from }, true);
      } else if (a.card === 'jamu') {
        const to = nearestTo(st, pi); st.tuyul.holder = to; log(st, 'jamu', { pl: pi, to }, true);
      }
      break;
    }
    case 'PICKN': {
      if (st.phase !== 'pickN' || !(a.n >= 1 && a.n <= 6)) throw new Error('bad number');
      st.pending = null; st.dice = [a.n];
      st.options = waysFor(st, pi, a.n); st.walk = { path: [p.pos], left: a.n }; st.phase = 'choose';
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
      if (st.pending === 'siput') { q.slow = (q.slow || 0) + 3; log(st, 'siput', { pl: pi, to: a.pl }, true); }
      if (st.pending === 'tukar') { const t = p.pos; p.pos = q.pos; q.pos = t; log(st, 'tukar', { pl: pi, to: a.pl, fly: [[pi, t, p.pos], [a.pl, p.pos, t]] }, true); }
      if (st.pending === 'macet') { q.skip++; log(st, 'macet', { pl: pi, to: a.pl }, true); }
      if (st.pending === 'barter') {
        if (!q.cards.length) throw new Error('no cards');
        const c = q.cards.splice(rint(st, 0, q.cards.length - 1), 1)[0];
        if (p.cards.length < HAND_MAX) p.cards.push(c);
        log(st, 'barter', { pl: pi, to: a.pl, card: c }, true);
      }
      if (st.pending === 'pajak') {
        const amt = Math.max(0, round10(q.cash * 0.3)); q.cash -= amt; p.cash += amt;
        log(st, 'pajak', { pl: pi, to: a.pl, amt }, true);
      }
      if (st.pending === 'akuisisi') {
        const id = acquirable(st, pi, a.pl); if (!id) throw new Error('nothing to buy');
        p.cash -= PROP[id].price; q.cash += PROP[id].price; st.owners[id] = pi;
        log(st, 'akuisisi', { pl: pi, to: a.pl, prop: id, amt: PROP[id].price }, true);
      }
      if (st.pending === 'dompet') { const t = p.cash; p.cash = q.cash; q.cash = t; log(st, 'dompet', { pl: pi, to: a.pl, amt: p.cash }, true); coverDebt(st, a.pl); coverDebt(st, pi); }
      if (st.pending === 'angin') { // blown away from the goal
        const B = board(st), dq = distances(B, q.pos), dd = distances(B, st.dest), far = Object.keys(B.nodes).filter((n) => dq[n] <= 15 && dd[n] >= dd[q.pos] + 8), all = Object.keys(B.nodes).filter((n) => dq[n] <= 15).sort((x, y) => dd[y] - dd[x]);
        const was = q.pos; q.pos = far.length ? pick(st, far) : all[0]; log(st, 'angin', { pl: pi, to: a.pl, city: q.pos, fly: [[a.pl, was, q.pos]] }, true);
      }
      if (st.pending === 'pindah') {
        const dd = distances(board(st), st.dest), cs = board(st).cities.filter((c) => c !== st.dest && c !== q.pos && dd[c] >= 8 && dd[c] <= 40);
        const was = q.pos; q.pos = pick(st, cs); log(st, 'pindah', { pl: pi, to: a.pl, city: q.pos, fly: [[a.pl, was, q.pos]] }, true);
      }
      st.pending = null; st.phase = 'start'; break;
    }
    case 'CANCEL':
      if (st.phase !== 'fly' && st.phase !== 'target' && st.phase !== 'pickN') throw new Error('not now');
      if (st.pending) { if (!CARDS[st.pending].uses || !p.cards.includes(st.pending)) p.cards.push(st.pending); st.cardUsed = false; }
      st.pending = null; st.phase = 'start'; break;
    case 'FLY': {
      if (st.phase !== 'fly') throw new Error('not now');
      if (!heliports(st).includes(a.to) || a.to === p.pos) throw new Error('bad flight');
      log(st, 'fly', { pl: pi, from: p.pos, to: a.to }); p.pos = a.to; st.pending = null; land(st, 'heli', null); break;
    }
    case 'HELI': { // choose one of the four, or stay (to: null)
      if (st.phase !== 'heli') throw new Error('not now');
      if (a.to && !st.heliTo.includes(a.to)) throw new Error('bad heliport');
      st.pending = null; st.heliTo = null;
      if (!a.to) { st.phase = st.last ? 'landed' : 'start'; break; }
      log(st, 'fly', { pl: pi, from: p.pos, to: a.to }); p.pos = a.to; land(st, 'heli', null); break;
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
      const cost = buyPrice(st, a.prop); if (p.cash < cost) throw new Error('not enough money');
      p.cash -= cost; p.disc = 0; st.owners[a.prop] = pi; delete st.lv[a.prop];
      const mono = isMonopoly(st, pr.city);
      log(st, 'buy', { pl: pi, prop: a.prop, amt: cost, mono, city: pr.city }, mono);
      break;
    }
    case 'UPGRADE': { // adult rules: extend a property you own (value and profit go up)
      const pr = PROP[a.prop], done = st.last.up || [];
      if (!st.adult || st.phase !== 'landed' || !pr || pr.city !== p.pos || owner(st, a.prop) !== pi || level(st, a.prop) >= UP_MAX || done.includes(a.prop) || p.cash < pr.price) throw new Error('cannot extend');
      p.cash -= pr.price; st.lv[a.prop] = level(st, a.prop) + 1; st.last.up = done.concat(a.prop); log(st, 'upgrade', { pl: pi, prop: a.prop, amt: pr.price, lv: st.lv[a.prop] }, true); break;
    }
    case 'BUY_CARD': {
      if (st.phase !== 'landed' || !isShop(st, p.pos) || !shopCards(st, p.pos).includes(a.card)) throw new Error('no shop');
      const price = cardPrice(st, a.card);
      if (p.cash < price || p.cards.length >= HAND_MAX) throw new Error('cannot buy');
      p.cash -= price; p.cards.push(a.card); log(st, 'buyCard', { pl: pi, card: a.card, amt: price }); break;
    }
    case 'SELL_CARD': {
      if (st.phase !== 'landed' || !isShop(st, p.pos)) throw new Error('no shop');
      const i = p.cards.indexOf(a.card); if (i < 0) throw new Error('no card');
      p.cards.splice(i, 1); const amt = cardPrice(st, a.card) / 2; p.cash += amt; log(st, 'sellCard', { pl: pi, card: a.card, amt }); break;
    }
    case 'END_TURN':
      if (st.phase !== 'landed') throw new Error('not now');
      if (st.tuyul.holder === pi && !st.tuyulDone) { st.tuyulDone = true; tuyulAct(st); st.phase = 'done'; break; } // the tuyul acts when the turn ends
      advance(st); break;
    case 'NEXT':
      if (st.phase !== 'done') throw new Error('not now'); advance(st); break;
    case 'SELL': { // in debt: these go (half price); enough to be out of debt, or everything that can go
      if (st.phase !== 'sell') throw new Error('not now'); const who = actor(st), can = sellable(st, who), ids = [...new Set(a.props || [])];
      if (!ids.length || ids.some((id) => !can.includes(id))) throw new Error('not yours'); if (ids.length < can.length && ids.reduce((v, id) => v + propValue(st, id) / 2, 0) < -st.players[who].cash) throw new Error('not enough');
      sellProps(st, who, ids); break;
    }
    case 'SELL_AUTO': if (st.phase !== 'sell') throw new Error('not now'); sellProps(st, actor(st), sellPlan(st, actor(st))); break;
    case 'PASS':
      if (st.phase !== 'skipped') throw new Error('not now'); advance(st); break;
    default: throw new Error('unknown action ' + a.type);
  }
  openDebts(st);
  st.players.forEach((q) => { for (const k in q.wear || {}) if (!q.cards.includes(k)) delete q.wear[k]; });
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
        if (cardOk(st, c)) return { type: 'USE_CARD', card: c };
      }
      return { type: 'ROLL' };
    }
    case 'choose': { // mostly head for the destination
      if (mustStop(st)) return r() < 0.1 ? { type: 'UNDO' } : { type: 'STOP' };
      if (st.walk.path.length > 1 || r() < 0.2) { if (st.walk.path.length > 1 && r() < 0.05) return { type: 'UNDO' }; const o = stepOptions(st); return { type: 'STEP', to: o[Math.floor(r() * o.length)] }; }
      const k = Object.keys(st.options);
      if (r() < 0.8) { const d = distances(board(st), st.dest); k.sort((a, b) => d[a] - d[b]); return { type: 'MOVE', to: k[0] }; }
      return { type: 'MOVE', to: k[Math.floor(r() * k.length)] };
    }
    case 'fly': { const d = distances(board(st), st.dest), o = heliports(st).filter((c) => c !== p.pos).sort((a, b) => d[a] - d[b]); return { type: 'FLY', to: o[0] }; }
    case 'heli': { const d = distances(board(st), st.dest), o = st.heliTo.slice().sort((a, b) => d[a] - d[b]); return { type: 'HELI', to: d[o[0]] < d[p.pos] ? o[0] : null }; }
    case 'done': return { type: 'NEXT' };
    case 'target': { const t = st.players.map((_, i) => i).filter((i) => targetOk(st, st.pending, i)); return t.length ? { type: 'TARGET', pl: t[Math.floor(r() * t.length)] } : { type: 'CANCEL' }; }
    case 'skipped': return { type: 'PASS' };
    case 'sell': { if (r() < 0.7) return { type: 'SELL_AUTO' }; const w = actor(st), l = sellable(st, w).sort(() => r() - 0.5), o = []; let v = st.players[w].cash; for (const id of l) { if (v >= 0) break; o.push(id); v += propValue(st, id) / 2; } return { type: 'SELL', props: o }; }
    case 'pickN': return { type: 'PICKN', n: 1 + Math.floor(r() * 6) };
    case 'landed': {
      const buy = PROP_LIST.find((x) => x.city === p.pos && owner(st, x.id) < 0 && buyPrice(st, x.id) <= p.cash);
      if (buy && r() < 0.8) return { type: 'BUY', prop: buy.id };
      if (isShop(st, p.pos) && r() < 0.3) { const c = shopCards(st, p.pos)[0]; if (cardPrice(st, c) <= p.cash && p.cards.length < HAND_MAX) return { type: 'BUY_CARD', card: c }; }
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
    let s = newGame({ names: ['A', 'B'], seed: 3 }); s.players[0].cards = ['macet']; s.players[0].cash = 1000;
    s = apply(s, { type: 'USE_CARD', card: 'macet' }); s = apply(s, { type: 'TARGET', pl: 1 }); s = apply(s, { type: 'ROLL' });
    s = apply(s, { type: 'MOVE', to: Object.keys(s.options)[0] }); if (s.phase === 'heli') s = apply(s, { type: 'HELI', to: null }); s = apply(s, { type: 'END_TURN' }); if (s.phase === 'done') s = apply(s, { type: 'NEXT' });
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
    ok(['landed', 'heli'].includes(s.phase) && (k === n || s.log.some((e) => e.k === 'arrive')), 'wrong step count');
  });
  t('奪うカード / Kartu rampas', () => {
    let s = newGame({ names: ['A', 'B'], seed: 2 }); s.players[0].cards = ['pajak']; s.players[1].cash = 1000;
    s = apply(s, { type: 'USE_CARD', card: 'pajak' }); s = apply(s, { type: 'TARGET', pl: 1 });
    ok(s.players[0].cash === 1300 && s.players[1].cash === 700, 'pajak wrong');
    let s2 = newGame({ names: ['A', 'B'], seed: 2 }); s2.players[0].cards = ['akuisisi']; s2.owners['jakarta:0'] = 1; s2.players[0].cash = 5000;
    s2 = apply(s2, { type: 'USE_CARD', card: 'akuisisi' }); s2 = apply(s2, { type: 'TARGET', pl: 1 });
    ok(s2.owners['jakarta:0'] === 0, 'akuisisi wrong');
  });
  t('トゥユルの変身 / Tuyul berubah', () => {
    const seen = new Set();
    for (let k = 0; k < 8; k++) { const [s] = play({ names: ['A', 'B', 'C'], seed: 300 + k, years: 2 }, 20000); s.log.filter((e) => e.k === 'tChange').forEach((e) => seen.add(e.p.to)); }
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
    ok(nf <= 6, 'too many festivals ' + nf); return 'local events ' + nl + ', festival months ' + nf;
  });
  t('全駅にご当地物件 / Semua stasiun punya properti lokal', () => { BOARDS.nusantara.cities.forEach((c) => ok(C.PROPS_NUSANTARA[c], 'no props ' + c)); return BOARDS.nusantara.cities.length + ' stations'; });
  t('コプダルで全員集合 / Kopdar kumpulkan semua', () => {
    let s = newGame({ names: ['A', 'B', 'C'], seed: 6 }); s.players[0].cards = ['kopdar']; s.players[0].pos = 'bali';
    s = apply(s, { type: 'USE_CARD', card: 'kopdar' }); ok(s.players.every((q) => q.pos === 'bali'), 'not gathered');
  });
  t('全駅にご当地イベント / Semua stasiun punya kejadian lokal', () => { BOARDS.nusantara.cities.forEach((c) => ok(LOCAL[c] && LOCAL[c].length, 'no local ' + c)); });
  t('ヘリポート / Helipad', () => {
    const B = BOARDS.nusantara; ok(B.helis.length === HELI_N, 'count'); let s = newGame({ names: ['A', 'B'], seed: 8 }); s.players[0].cards = ['heli'];
    s = apply(s, { type: 'USE_CARD', card: 'heli' }); ok(s.phase === 'heli' && s.heliTo.length === 4, 'no choices'); const c = s.players[0].cash;
    s = apply(s, { type: 'HELI', to: s.heliTo[0] }); ok(B.helis.includes(s.players[0].pos) && s.players[0].cash === c, 'flight should be free'); return B.helis.length + ' helipads';
  });
  t('全カードが使える / Semua kartu bisa dipakai', () => {
    for (const k of CARD_KEYS) { if (CARDS[k].kind === 'passive') continue;
      let s = newGame({ names: ['A', 'B', 'C'], seed: 77 }); const B = BOARDS.nusantara, sq = B.adj.jakarta.find((n) => B.nodes[n].type !== 'city') || Object.keys(B.nodes).find((n) => B.nodes[n].type === 'plus');
      s.players[0].cards = [k, 'ojek']; s.players[0].cash = 5e5; s.players[0].pos = sq; s.players[1].cards = ['becak']; s.owners['bogor:0'] = 0; s.owners['jakarta:0'] = 1;
      s.tuyul = { holder: k === 'menyan' ? 1 : 0, level: k === 'ruwat' ? 2 : 1, turns: 0 }; if (k === 'putih') s.players[2].cash = -500;
      ok(cardOk(s, k), 'not usable: ' + k); s = apply(s, { type: 'USE_CARD', card: k });
      if (s.phase === 'target') s = apply(s, { type: 'TARGET', pl: 1 }); ok(s.players.every((q) => Number.isFinite(q.cash)), 'NaN ' + k); }
    return CARD_KEYS.length + ' cards';
  });
  t('ヤギがいるマスは通れない / Kambing menghalangi', () => { const s = newGame({ names: ['A', 'B'], seed: 1 }), n = BOARDS.nusantara.adj.jakarta[0]; s.goats[n] = 5; const o = reachable(BOARDS.nusantara, 'jakarta', 3, null, goats(s)); ok(Object.values(o).every((q) => !q.includes(n)), 'goat ignored'); });
  t('大人ルール：宿代と増築 / Aturan dewasa', () => {
    let s = newGame({ names: ['A', 'B'], seed: 9, adult: true }); s.owners['bogor:0'] = 0; s.owners['bogor:1'] = 1; s.players[0].pos = 'bogor'; s.players[0].cash = 5000; s.phase = 'landed'; s.last = { kind: 'city' };
    const v = assets(s, 0); s = apply(s, { type: 'UPGRADE', prop: 'bogor:0' }); ok(level(s, 'bogor:0') === 1 && assets(s, 0) === v, 'upgrade value'); ok(rentOf(s, 'bogor', 0).length === 1 && rentOf(s, 'bogor', 0)[0][0] === 1, 'rent');
  });
  t('借金は自分で選んで売る・農業は残る / Pilih properti saat berutang', () => {
    const farm = PROP_LIST.find((p) => p.farm === 1), oth = PROP_LIST.filter((p) => !p.farm && p.price >= 1000 && p.price < 9000).slice(0, 3);
    let s = newGame({ names: ['A', 'B', 'C'], seed: 5 }); s.players[0].cards = ['arisan']; s.players[1].cash = 100; s.players[2].cash = 100; s.owners[farm.id] = 1; oth.forEach((p, i) => (s.owners[p.id] = i < 2 ? 1 : 2));
    s = apply(s, { type: 'USE_CARD', card: 'arisan' }); ok(s.phase === 'sell' && actor(s) === 1 && s.cur === 0, 'B should choose'); let threw = false; try { apply(s, { type: 'SELL', props: [farm.id] }); } catch (e) { threw = true; } ok(threw, 'farm sold');
    s = apply(s, { type: 'SELL', props: [oth[0].id] }); ok(s.players[1].cash >= 0 && s.owners[farm.id] === 1 && actor(s) === 2, 'then C'); s = apply(s, { type: 'SELL_AUTO' }); ok(s.phase === 'start' && actor(s) === 0 && s.players[2].cash >= 0, 'back to A');
    s.players[1].cash = -99999; s.debt = [1]; const f = Object.keys(s.owners).filter((k) => s.owners[k] === 1 && !PROP[k].farm); s.players[0].cards = ['celengan']; s.cardUsed = false; s = apply(s, { type: 'USE_CARD', card: 'celengan' }); ok(s.phase === 'sell', 'phase'); s = apply(s, { type: 'SELL_AUTO' }); ok(s.phase === 'start' && s.owners[farm.id] === 1 && f.every((k) => s.owners[k] === undefined), 'all but the farm');
  });
  t('カタツムリの間は移動カードが使えない / Siput', () => {
    let s = newGame({ names: ['A', 'B'], seed: 3 }); s.players[0].slow = 3; s.players[0].cards = ['ojek', 'ojol', 'argo', 'becak', 'heli', 'arisan']; ok(['ojek', 'ojol', 'argo'].every((k) => !cardOk(s, k)) && ['becak', 'heli', 'arisan'].every((k) => cardOk(s, k)), 'cards');
    for (let i = 3; i > 0; i--) { ok(s.players[0].slow === i, 'left ' + i); let g = 0; do { s = apply(s, s.cur === 0 && s.phase === 'start' ? { type: 'ROLL' } : randomAction(s, r)); s.players[0].cards = []; if (s.phase === 'choose' && s.cur === 0) ok(s.dice.length === 1 && s.dice[0] <= 3, 'dice'); } while (++g < 99 && !(s.cur === 0 && s.phase === 'start' && s.month !== (3 + 3 - i + 1))); }
  });
  t('赤いマスは本人だけ / Petak merah cuma untuk yang ketempelan', () => { let s = newGame({ names: ['A', 'B'], seed: 3 }); s.tuyul = { holder: 0, level: 5, turns: 0, stay: 3 }; s.phase = 'landed'; s.last = { kind: 'plus' }; s = apply(s, { type: 'END_TURN' }); const id = Object.keys(s.redP[0])[0]; ok(isRedX(s, id, 0) && !isRedX(s, id, 1) && redLeft(s, id, 0) === RED_MONTHS, 'red'); s.monthsPlayed += RED_MONTHS; ok(!isRedX(s, id, 0), 'should be over'); });
  t('定期券は3回は必ず使える / Kartu langganan', () => { let gone = 0; for (let k = 0; k < 60; k++) { let s = newGame({ names: ['A', 'B'], seed: 40 + k }), n = 0; s.players[0].cards = ['langganan']; while (s.players[0].cards.includes('langganan') && n < 40) { s = apply(s, { type: 'USE_CARD', card: 'langganan' }); n++; s.phase = 'start'; s.cardUsed = false; } ok(n > PASS_SAFE, 'gone after ' + n); gone += n; } return (gone / 60).toFixed(1) + ' uses'; });
  t('100年目まで増える / Naik sampai tahun 100', () => { const s = newGame({ names: ['A', 'B'], seed: 1, years: 100 }), f = (y, r) => yearFactor({ year: y, r }); ok(s.years === 100 && s.r === 3, 'years'); for (let y = 2; y <= 100; y++) ok(f(y, 3) > f(y - 1, 3), 'year ' + y); ok(f(5, 3) === 50 && f(10, 3) === 100 && f(100, 3) === 1000, 'curve'); ok(f(50, 2) === 50, 'old rooms'); const l = clone(s); l.year = 100; l.month = 3; l.monthsPlayed = 1199; l.cur = 1; l.phase = 'landed'; l.last = { kind: 'plus' }; l.tuyulDone = true; const z = apply(l, { type: 'END_TURN' }); ok(z.phase === 'over', 'end'); });
  t('トゥユルなし / Tanpa tuyul', () => { const [s] = play({ names: ['A', 'B', 'C'], seed: 12, years: 2, tuyul: false }, 20000); ok(s.tuyul.holder < 0 && !s.log.some((e) => /^t[A-Z]|^k[A-Z]/.test(e.k)), 'tuyul came'); });
  t('ヘリポートの行き先は1か月同じ / Helipad tetap sebulan', () => { const s = newGame({ names: ['A', 'B'], seed: 8 }), h = BOARDS.nusantara.helis[3], a = heliMonth(s, h).join(); ok(a === heliMonth(s, h).join(), 'changed'); const b = []; for (let i = 0; i < 6; i++) { s.monthsPlayed++; b.push(heliMonth(s, h).join()); } ok(b.some((x) => x !== a), 'never changes'); });
  t('不正な操作は拒否 / Aksi ilegal ditolak', () => {
    const s = newGame({ names: ['A', 'B'], seed: 1 }); let threw = false;
    try { apply(s, { type: 'END_TURN' }); } catch (e) { threw = true; } ok(threw, 'END_TURN at start should fail');
  });
  t('土地の人との出会い / Bertemu warga setempat', () => {
    PEOPLE.forEach((g) => { g.at.forEach((c) => ok(CITY[c], 'no station ' + c)); ok(!g.g.k || CARDS[g.g.k], 'no card ' + g.g.k); ok(g.f[0] && g.f[1] && g.gt[0] && g.gt[1], 'text ' + g.id); });
    let met = 0; for (const c of Object.keys(MEET_AT)) { let s = newGame({ names: ['A', 'B'], seed: 4 }); if (s.dest === c) continue; const h = BOARDS.nusantara.adj[c][0]; s.players[0].pos = h; s.players[0].cards = ['becak']; s = apply(s, { type: 'USE_CARD', card: 'becak' }); if (!s.options[c]) continue; s = apply(s, { type: 'MOVE', to: c }); met += s.met[0].length; ok(!s.met[1].length, 'wrong player'); } ok(met > 20, 'too few met: ' + met); return met + ' peoples';
  });
  t('目的地の範囲 / Wilayah tujuan', () => { ['jawa', 'barat', 'timur'].forEach((ar) => { let s = newGame({ names: ['A', 'B'], seed: 5, area: ar }); for (let i = 0; i < 40; i++) { ok(AREAS[ar].of(REG_AREA(CITY[s.dest].region)), ar + ' ' + s.dest); s.phase = 'start'; s.cardUsed = false; s.players[0].cards = ['ganti']; s = apply(s, { type: 'USE_CARD', card: 'ganti' }); } }); });
  return R;
}

const Engine = { CITIES, PROPS, EVENTS, CARDS, CARD_KEYS, MONTH_EVENTS, MAPS, BOARDS, CITY, PROP, PROP_LIST, START_CASH, HAND_MAX,
  YEARS_MAX, actor, sellable, sellPlan, isFarm, redLeft, slowBlocks, r2, PASS_SAFE, TUYUL_CARDS,
  board, newGame, apply, waysFor, reachable, heliports, sqType, isRedX, goats, cardOk, cardPrice, buyPrice, yearFactor, AIRPORTS, level, propValue, rentOf, UP_MAX, owner, isMonopoly, assets, yearlyIncome, propMult, ranking, randomAction,
  selfTest, distances, mustStop, LOCAL, FESTIVALS, SEASONS, ISLANDS, PEOPLE, PEOPLE_AT, RARE, MEET_AT, AREAS, REG_AREA, NEW_ST: NEW.NEW_ST, stepBack, isShop, shopCards, isRainy, stepOptions, targetOk, acquirable, TUYUL_SHOP_N, KING };
if (typeof module !== 'undefined') module.exports = Engine; else global.Engine = Engine;
})(this);
