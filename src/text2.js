// a picture drawn by the art file, finished by PAINT, as an <img>
const pkey = (t) => { let h = 5381, k = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = (h * 33) ^ c; k = (k * 33) ^ c; } return (h >>> 0).toString(36) + (k >>> 0).toString(36) + t.length; };
const pimg = (svg, b, w, h, style = '', cls = '') => PAINT.tag(pkey(svg) + b.join(), () => [svg, ...b], w, h, style, cls);
// ===== Texts added with rule set 8: heliports, air routes, new cards, tuyul forms, bigger money =====
// Money: 1 unit = 1 juta (one million rupiah). Japanese shows 万/億/兆, Indonesian jt / M (miliar) / T (triliun).
const money = (n, l) => {
  const v = Math.abs(Math.round(n)), s = n < 0 ? '−' : '';
  if ((l || lang) === 'ja') {
    if (!v) return 'Rp 0'; const yen = v * 100, cho = Math.floor(yen / 1e8), oku = Math.floor(yen / 1e4) % 1e4, man = yen % 1e4; // in 万
    return `${s}Rp ${cho ? cho + '兆' : ''}${oku ? oku + '億' : ''}${!cho && oku < 100 && man ? man + '万' : ''}`;
  }
  const f = (x) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('id-ID');
  return `${s}Rp ${v >= 1e6 ? f(v / 1e6) + ' T' : v >= 1000 ? f(v / 1000) + ' M' : v + ' jt'}`;
};
// narrow places: 103.1兆 instead of 103兆823億
const moneyS = (n) => { const v = Math.abs(Math.round(n)); return lang === 'id' || v < 1e6 ? money(n) : `${n < 0 ? '−' : ''}Rp ${Math.round(v / 1e5) / 10}兆`; };
const TN = { ja: ['トゥユル・ベイビー', 'トゥユル', 'トゥユル王', 'たつまきトゥユル', 'ローラートゥユル', 'まっかトゥユル'], id: ['Bayi Tuyul', 'Tuyul', 'Raja Tuyul', 'Tuyul Puting Beliung', 'Tuyul Setum', 'Tuyul Merah'] };
Object.assign(CARD_IC, { langganan: '🎫', cepatpass: '🎟️', argo: '🚂', heli: '🚁', tikus: '🐭', mudik: '🏡', lampu: '💡', angin: '💨', kambing: '🐐', petasan: '🧨', dompet: '👛', gotong: '🙌', nekat: '🎲', celengan: '🐷', warisan: '📜', diskon: '🏷️', fotokopi: '🖨️', ganti: '🎯', putih: '🕊️', menyan: '🕯️', ruwat: '🙏' });
Object.assign(CARD_GROUP, { langganan: 'move', cepatpass: 'move', argo: 'move', heli: 'move', tikus: 'move', mudik: 'move', lampu: 'attack', angin: 'attack', kambing: 'attack', kopdar: 'attack', petasan: 'attack', dompet: 'attack', gotong: 'money', nekat: 'money', celengan: 'money', warisan: 'money', diskon: 'money', fotokopi: 'move', ganti: 'move', putih: 'money', menyan: 'tuyul', ruwat: 'tuyul' });
const PRZ = { ja: ['特賞！', '1等！', '2等！', '3等', 'ハズレ…'], id: ['Hadiah utama!', 'Hadiah 1!', 'Hadiah 2!', 'Hadiah 3', 'Belum beruntung…'] };
const OMI = { ja: ['大吉！ おとがめなし', '凶', '大凶', '超・大凶'], id: ['Mujur! Tidak kena apa-apa', 'Sial', 'Sial besar', 'Sial luar biasa'] };
Object.assign(TX.ja, {
  heliTitle: '🚁 ヘリポート：どこへ飛ぶ？', heliSub: '無料で飛べます。行き先は毎月変わります', stay: '飛ばない', flyTitle: '好きなヘリポートへ飛べます', yield: (r) => `年${r}%`,
  color: '色', vehicle: '乗り物', taken: '使用中', watching: (n) => `👀 ${n}の画面`, tapWait: (n) => `${n}が進めます…`, oldVer: '版が違います。ページを読み込み直してから、もう一度試してね', doneT: 'つぎの人へ', disc: '90%オフ中！', noPick: '乗り物と色をえらんでね',
  strange: ['あれ…？', 'トゥユルの様子が…おかしい！', 'ブルブルふるえている…！', 'どうなる…！？'], became: (n) => `${n}に変身した！`, calm: 'なーんだ、くしゃみだった！', calmed: (n) => `${n}は、ふつうのトゥユルに戻った`,
  what: ['おこづかいをねだるだけ。かわいい', 'お金やカードをちょこちょこ取る', '毎ターンとんでもない悪さをする！', '物件を吹き飛ばす！ 近くの人も巻きぞえ', '勝手に走って、通った駅の物件をペシャンコに！', 'まわりのマスを、4倍払いの赤マスに変える！'],
  look: { kereta: '電車', uap: '蒸気機関車', cepat: '高速鉄道', angkot: 'アンコット', bajaj: 'バジャイ', becak: 'ベチャ', ojol: 'オジョル', gerobak: '屋台の手押し車', delman: '馬車デルマン' },
  isl: { land: '陸路', sea: '航路＝フェリー', air: '空路＝飛行機' },
});
Object.assign(TX.id, {
  heliTitle: '🚁 Helipad: mau ke mana?', heliSub: 'Gratis! Pilihan berubah tiap bulan', stay: 'Tidak terbang', flyTitle: 'Bebas pilih helipad mana saja', yield: (r) => `${r}%/thn`,
  color: 'Warna', vehicle: 'Kendaraan', taken: 'Dipakai', watching: (n) => `👀 Layar ${n}`, tapWait: (n) => `Menunggu ${n}…`, oldVer: 'Versi berbeda. Muat ulang halaman lalu coba lagi', doneT: 'Pemain berikutnya', disc: 'Diskon 90%!', noPick: 'Pilih kendaraan dan warna',
  strange: ['Lho…?', 'Tuyulnya aneh…!', 'Badannya gemetaran…!', 'Jadi apa ya…!?'], became: (n) => `Berubah jadi ${n}!`, calm: 'Oh, ternyata cuma bersin!', calmed: (n) => `${n} kembali jadi tuyul biasa`,
  what: ['Cuma minta uang jajan. Lucu', 'Suka ambil uang dan kartu', 'Tiap giliran berbuat jahat luar biasa!', 'Menerbangkan properti! Pemain di dekatnya ikut kena', 'Jalan sendiri dan melindas properti di stasiun yang dilewati!', 'Mengubah petak sekitar jadi merah, bayar 4x lipat!'],
  look: { kereta: 'Kereta', uap: 'Lokomotif uap', cepat: 'Kereta cepat', angkot: 'Angkot', bajaj: 'Bajaj', becak: 'Becak', ojol: 'Ojol', gerobak: 'Gerobak', delman: 'Delman' },
  isl: { land: 'Jalur darat', sea: 'Jalur laut = feri', air: 'Jalur udara = pesawat' },
});
Object.assign(TX.ja.sq, { heli: 'ヘリポート', prize: '福引きマス' }); Object.assign(TX.id.sq, { heli: 'Helipad', prize: 'Petak undian' });
Object.assign(TX.ja.lg, { heli: 'Ｈマス＝ヘリポート。4か所から選んで無料で飛べる', prize: 'プレゼントのマス＝福引き' }); Object.assign(TX.id.lg, { heli: 'Petak H = helipad, gratis terbang ke 1 dari 4 tempat', prize: 'Petak kado = undian berhadiah' });
TX.ja.skipped = (r) => (r === 'nyepi' ? 'ニュピ（バリの静寂の日）なので今月はお休み' : '今回はお休み…'); TX.id.skipped = (r) => (r === 'nyepi' ? 'Hari Nyepi di Bali, bulan ini istirahat' : 'Giliran ini istirahat…');
TX.ja.rulesBody = ['サイコロを振って、十字ボタンで1マスずつ進む。「いけるかな」で行ける場所がわかる。目的地⭐にぴったり止まった一番乗りの人に、大きなボーナス。借金もそこで帳消しになる。', '駅に止まったら物件を買える。毎年3月の決算で利益が入る。同じ駅の物件を全部買うと独占で利益2倍。安い店ほど利益率が高い。', '金額は毎年どんどん大きくなる（2年目は3倍、3年目は8倍）。お金がマイナスになると、物件が半額で売られてしまう。', 'だれかが目的地に着くと、一番遠い人にトゥユル（お金を盗む妖怪）が取りつく。他の人がいるマスを通ると押し付けられる。しばらくすると変身することがあり、王・たつまき・ローラー・まっかは要注意！', 'Ｈマスはヘリポート。4つの行き先から選んで、無料で飛べる。海はフェリー、雲の道は飛行機で進む。', 'カードは1ターン1枚。黄マスや紫のカード売り場で手に入る。', '雨季（11〜3月）は青マスが少なく赤マスが多い。乾季はその逆。'];
TX.id.rulesBody = ['Lempar dadu lalu jalan per petak dengan tombol arah. Tombol "Bisa ke mana?" menunjukkan semua tujuan. Yang pertama berhenti pas di tujuan ⭐ dapat bonus besar, utangnya pun lunas.', 'Berhenti di stasiun untuk beli properti. Untung masuk tiap tutup buku Maret. Beli semua properti satu kota = monopoli, untung 2x. Toko murah untungnya paling besar.', 'Semua angka makin besar tiap tahun (tahun ke-2 3x, tahun ke-3 8x). Kalau uangmu minus, propertimu dijual setengah harga.', 'Saat ada yang sampai tujuan, tuyul ikut pemain yang paling jauh. Kalau dia lewat petak pemain lain, tuyul pindah. Lama-lama tuyul bisa berubah: awas Raja, Puting Beliung, Setum, dan Merah!', 'Petak H = helipad: pilih 1 dari 4 tujuan, gratis. Laut naik feri, jalur awan naik pesawat.', '1 kartu per giliran. Dapat dari petak kuning dan toko kartu ungu.', 'Musim hujan (Nov–Mar): petak biru sedikit, petak merah besar. Musim kemarau sebaliknya.'];
Object.assign(TX.ja.news, {
  arrive: (p) => ['🎉', `${p.pl} が目的地 ${p.city} に一番乗り！`, `ボーナス ${p.amt}${p.debt ? '　残りの借金も帳消し！' : ''}`],
  tCome: (p) => ['', `${TN.ja[p.lv]}が ${p.pl} に取りついた！`, '目的地から一番遠い人のところへ…'],
  tSell: (p) => ['', 'トゥユルが物件を勝手に半額で売った！', `${p.prop}（+${p.amt}）`], tBuy: (p) => ['', 'トゥユルがカードを2倍の値段で買ってきた！', `${p.card}（−${p.amt}）`],
  bCard: (p) => ['', 'トゥユル・ベイビーがカードを拾ってきた！', p.card],
  kDice: (p) => ['', 'トゥユル王「サイコロ10個ぶん、捨ててやる！」', `合計 ${p.sum} … −${p.amt}`], kMul: (p) => ['', 'トゥユル王「出た目を、ぜんぶ掛け算だ！」', `${p.dstr}＝${p.prod} … −${p.amt}`],
  kTown: (p) => ['', `トゥユル王が ${p.city} の物件を全部つぶした！`, `${p.n}件、${p.amt} ぶんが消えた…`], kCards: (p) => ['', 'トゥユル王がカードを全部燃やした！', `${p.n}枚が灰に…`],
  kRed: (p) => ['', 'トゥユル王「今までの赤マス、2倍返しだ！」', `−${p.amt}`], kOmi: (p) => ['', `トゥユル王のおみくじ：${OMI.ja[p.v]}`, p.v ? `−${p.amt}` : `${p.pl} は助かった！`],
  aWind: (p) => ['', 'たつまきが物件を吹き飛ばした！', p.list || `飛ばす物件がなくて、修理代だけ取られた −${p.amt}`], gRoll: (p) => ['', `ローラートゥユルが ${p.steps}マス大暴走！`, p.list ? `ペシャンコ：${p.list}` : '運よく、つぶされた物件はなかった'],
  mRed: (p) => ['', 'まわりのマスが真っ赤に！', `${p.n}マスが、9か月のあいだ4倍払いの赤マスに…`], tBack: (p) => ['', `${TN.ja[p.lvFrom]}の気がすんだ`, 'ふつうのトゥユルに戻った'],
  warp: (p) => ['', `${p.pl} の ${p.card}！`, `${p.city} へワープ！${p.amt ? ` おこづかい +${p.amt}` : ''}`], lampu: (p) => ['', `${p.pl} の停電カード！`, '町じゅう真っ暗。他のみんなは1回休み'],
  kambing: () => ['', 'ヤギが線路で昼寝を始めた！', '3か月、だれも通れない…'], petasan: (p) => ['', `${p.pl} の爆竹カード！`, `みんなのカードが ${p.n}枚 燃えた！`],
  gotong: (p) => ['', `${p.pl} のゴトン・ロヨン（助け合い）！`, `所持金はみんな同じ ${p.amt} に`], nekat: (p) => ['', `${p.pl} のいちかばちか！ ${p.dstr}`, p.win ? `成功！ 全員から ${p.amt} を総取り！` : '失敗…10に届かなかった'],
  celOn: (p) => ['', `${p.pl} は貯金箱を手に入れた`, '1年間、毎月お金が増える'], warisan: (p) => ['', `${p.pl} に遺産が入った！`, `+${p.amt}`], diskon: (p) => ['', '90%オフ！', `${p.pl} が次に買う物件は10分の1の値段`],
  fotokopi: (p) => ['', 'コピー屋でカードをコピー！', `${p.card} が2枚に`], ganti: (p) => ['', `${p.pl} が目的地を変えた！`, ''], putih: (p) => ['', '借金、帳消し！', `${p.n}人の借金がゼロに`], ruwat: (p) => ['', '厄払い成功！', 'トゥユルは赤ちゃんに戻った'],
  dompet: (p) => ['', `${p.pl} と ${p.to} がお財布を交換！`, `${p.pl} の所持金は ${p.amt} に`], angin: (p) => ['', `${p.pl} のおならカード！ プゥ〜！`, `${p.to} は ${p.city} の方へ吹き飛んだ`],
  prize: (p) => ['', `福引き：${PRZ.ja[p.v]}`, p.v < 4 ? `${p.pl} +${p.amt}` : 'ティッシュをもらった'], heliDebt: (p) => ['', 'ヘリの操縦士は、お金持ちの石油王だった！', `${p.pl} の借金を払ってくれた`],
  event: (p) => ['', p.ev, `${p.neg ? '' : '+'}${p.amt}`], festMonth: (p) => ['', `${p.city}：${p.fest}`, 'この町の物件は今年の利益1.5倍。今月止まるとご祝儀！'],
  month: (p) => ['', p.text, p.amt0 ? p.amt : ''], forcedSale: (p) => ['', `${p.pl} は借金を返すため、物件を手放した…`, p.n > 1 ? `${p.prop} など${p.n}件 +${p.amt}` : `${p.prop} +${p.amt}`],
  siput: (p) => ['', `${p.pl} のカタツムリカード！`, `${p.to} は3回のあいだサイコロ1個・出目半分`], rainy: () => ['', '雨季に入った', '3月まで、青マスは少なめ、赤マスは多めに'], dry: () => ['', '乾季に入った', '10月まで、青マスでたくさんもらえる'],
});
Object.assign(TX.id.news, {
  arrive: (p) => ['🎉', `${p.pl} pertama sampai di ${p.city}!`, `Bonus ${p.amt}${p.debt ? '. Sisa utang pun lunas!' : ''}`],
  tCome: (p) => ['', `${TN.id[p.lv]} menempel ke ${p.pl}!`, 'Datang ke pemain yang paling jauh dari tujuan…'],
  tSell: (p) => ['', 'Tuyul seenaknya menjual propertimu setengah harga!', `${p.prop} (+${p.amt})`], tBuy: (p) => ['', 'Tuyul membeli kartu dengan harga 2x lipat!', `${p.card} (−${p.amt})`],
  bCard: (p) => ['', 'Bayi tuyul menemukan kartu!', p.card],
  kDice: (p) => ['', 'Raja Tuyul: "Kubuang uangmu, 10 dadu!"', `Total ${p.sum} … −${p.amt}`], kMul: (p) => ['', 'Raja Tuyul: "Semua dadu dikalikan!"', `${p.dstr} = ${p.prod} … −${p.amt}`],
  kTown: (p) => ['', `Raja Tuyul menghancurkan semua propertimu di ${p.city}!`, `${p.n} properti senilai ${p.amt} lenyap…`], kCards: (p) => ['', 'Raja Tuyul membakar semua kartu!', `${p.n} kartu jadi abu…`],
  kRed: (p) => ['', 'Raja Tuyul: "Petak merah selama ini, bayar 2x lipat!"', `−${p.amt}`], kOmi: (p) => ['', `Ramalan Raja Tuyul: ${OMI.id[p.v]}`, p.v ? `−${p.amt}` : `${p.pl} selamat!`],
  aWind: (p) => ['', 'Puting beliung menerbangkan properti!', p.list || `Tidak ada properti, cuma bayar perbaikan −${p.amt}`], gRoll: (p) => ['', `Tuyul Setum mengamuk ${p.steps} petak!`, p.list ? `Rata dengan tanah: ${p.list}` : 'Untung tidak ada properti yang terlindas'],
  mRed: (p) => ['', 'Petak di sekitar jadi merah semua!', `${p.n} petak jadi merah 4x lipat selama 9 bulan…`], tBack: (p) => ['', `${TN.id[p.lvFrom]} sudah puas`, 'Kembali jadi tuyul biasa'],
  warp: (p) => ['', `${p.card} dari ${p.pl}!`, `Langsung ke ${p.city}!${p.amt ? ` Uang saku +${p.amt}` : ''}`], lampu: (p) => ['', `${p.pl} pakai Kartu Mati Lampu!`, 'Gelap gulita. Semua lawan istirahat 1 giliran'],
  kambing: () => ['', 'Kambing tidur siang di rel!', '3 bulan tidak bisa dilewati…'], petasan: (p) => ['', `${p.pl} menyalakan petasan!`, `${p.n} kartu lawan terbakar!`],
  gotong: (p) => ['', `${p.pl} mengajak gotong royong!`, `Uang semua orang jadi sama: ${p.amt}`], nekat: (p) => ['', `${p.pl} nekat! ${p.dstr}`, p.win ? `Berhasil! Menyapu ${p.amt} dari semua lawan!` : 'Gagal… kurang dari 10'],
  celOn: (p) => ['', `${p.pl} dapat celengan`, 'Selama 1 tahun uangnya bertambah tiap bulan'], warisan: (p) => ['', `${p.pl} dapat warisan!`, `+${p.amt}`], diskon: (p) => ['', 'Diskon 90%!', `Properti berikutnya untuk ${p.pl} hanya sepersepuluh harga`],
  fotokopi: (p) => ['', 'Kartu difotokopi!', `${p.card} jadi 2`], ganti: (p) => ['', `${p.pl} mengganti tujuan!`, ''], putih: (p) => ['', 'Utang diputihkan!', `Utang ${p.n} pemain jadi nol`], ruwat: (p) => ['', 'Ruwatan berhasil!', 'Tuyul kembali jadi bayi'],
  dompet: (p) => ['', `${p.pl} dan ${p.to} tukar dompet!`, `Uang ${p.pl} sekarang ${p.amt}`], angin: (p) => ['', `${p.pl} kentut! Bruuut~!`, `${p.to} terpental ke arah ${p.city}`],
  prize: (p) => ['', `Undian: ${PRZ.id[p.v]}`, p.v < 4 ? `${p.pl} +${p.amt}` : 'Cuma dapat tisu'], heliDebt: (p) => ['', 'Pilot helikopternya ternyata juragan minyak!', `Utang ${p.pl} dibayarkan semua`],
  event: (p) => ['', p.ev, `${p.neg ? '' : '+'}${p.amt}`], festMonth: (p) => ['', `${p.city}: ${p.fest}`, 'Properti kota ini untung 1,5x tahun ini. Mampir bulan ini dapat angpau!'],
  month: (p) => ['', p.text, p.amt0 ? p.amt : ''], forcedSale: (p) => ['', `${p.pl} melepas properti untuk bayar utang…`, p.n > 1 ? `${p.prop} dan lainnya, ${p.n} properti +${p.amt}` : `${p.prop} +${p.amt}`],
  siput: (p) => ['', `Kartu Siput ${p.pl}!`, `${p.to} 3 giliran cuma 1 dadu, angka dibagi dua`], rainy: () => ['', 'Musim hujan mulai', 'Sampai Maret petak biru sedikit, petak merah besar'], dry: () => ['', 'Musim kemarau mulai', 'Sampai Oktober petak biru memberi banyak uang'],
});
Object.assign(TX.ja.log, { fly: (p) => `${p.pl} がヘリで ${p.from}→${p.to}`, celengan: (p) => `${p.pl} の貯金箱 +${p.amt}`, menyan: (p) => `${p.pl} がお香をたいた`, tChange: (p) => `${p.pl} のトゥユルが ${TN.ja[p.lvTo]} に`, skipTurn: (p) => `${p.pl} はお休み` });
Object.assign(TX.id.log, { fly: (p) => `${p.pl} naik helikopter ${p.from}→${p.to}`, celengan: (p) => `Celengan ${p.pl} +${p.amt}`, menyan: (p) => `${p.pl} membakar kemenyan`, tChange: (p) => `Tuyul ${p.pl} jadi ${TN.id[p.lvTo]}`, skipTurn: (p) => `${p.pl} istirahat` });
Object.assign(TX.ja, { adult: '大人ルール（試験）', adultD: '人の物件がある駅に止まると宿代を払う。自分の物件は2回まで増築できる', up: '増築', on: 'あり', off: 'なし' }); Object.assign(TX.id, { adult: 'Aturan dewasa (uji coba)', adultD: 'Berhenti di kota milik lawan bayar sewa. Properti sendiri bisa diperluas 2x', up: 'Perluas', on: 'Ya', off: 'Tidak' });
Object.assign(TX.ja.news, { rent: (p) => ['', `${p.city}で宿代！`, `${p.pl} が ${p.to} に ${p.amt} を支払った`], upgrade: (p) => ['', `${p.prop} を増築！`, '価値も利益もアップ'] }); Object.assign(TX.id.news, { rent: (p) => ['', `Bayar sewa di ${p.city}!`, `${p.pl} membayar ${p.amt} ke ${p.to}`], upgrade: (p) => ['', `${p.prop} diperluas!`, 'Nilai dan untungnya naik'] });
