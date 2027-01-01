// ===== Text added after the play memos of 31 December 2026 (evening) =====
Object.assign(TX.ja, {
  tuyulL: 'トゥユル', tuyulD: 'だれかが目的地に着くと、一番遠い人に取りつく、いたずら妖怪。「なし」にすると、のんびり遊べる',
  farm1: '農業', farm2: '漁業', farmSafe: '借金になっても売られない', farmKeep: '売られません', monoT: '独占',
  debtT: '借金になった！', debtWho: (n) => `${n} が選んでね`, debtNeed: (a) => `あと <b>${a}</b> 足りない`, debtOk: (a) => `足りた！ 残りは ${a}`, debtAll: '全部売っても借金が残ります', debtSub: '手放す物件をえらんでください。値段の半分になります',
  sellAuto: 'おまかせ', sellGo: (a) => `手放す<small>+${a}</small>`, sellEvery: (a) => `全部手放す<small>+${a}</small>`, sellHelp: 'おまかせで進める', sellWait: (n) => `${n} が、手放す物件をえらんでいます`,
  slowNo: 'カタツムリ中は使えない', slowNow: (n) => `カタツムリ中：あと${n}回（サイコロ1個・出目は半分）`, squaresN: (n) => `${n}マス！`,
  redT: '10倍の赤マス', redInfo: (n, m) => `まっかトゥユルが赤くしたマスです。止まると、いつもの10倍のお金を払います。${n} の番だけ赤くなり、あと${m}か月で元に戻ります。`, redL: '赤マス',
});
Object.assign(TX.id, {
  tuyulL: 'Tuyul', tuyulD: 'Makhluk jahil yang menempel ke pemain paling jauh saat ada yang sampai tujuan. Pilih "Tidak" untuk main santai',
  farm1: 'Tani', farm2: 'Laut', farmSafe: 'Tidak dijual walau berutang', farmKeep: 'Tidak dijual', monoT: 'Monopoli',
  debtT: 'Uangmu minus!', debtWho: (n) => `${n}, pilih ya`, debtNeed: (a) => `Kurang <b>${a}</b>`, debtOk: (a) => `Cukup! Sisa ${a}`, debtAll: 'Semua dijual pun utang masih sisa', debtSub: 'Pilih properti yang dilepas. Harganya jadi setengah',
  sellAuto: 'Pilihkan', sellGo: (a) => `Lepas<small>+${a}</small>`, sellEvery: (a) => `Lepas semua<small>+${a}</small>`, sellHelp: 'Pilihkan saja', sellWait: (n) => `${n} sedang memilih properti yang dilepas`,
  slowNo: 'Tidak bisa saat jadi siput', slowNow: (n) => `Jadi siput: ${n} giliran lagi (1 dadu, angka dibagi dua)`, squaresN: (n) => `${n} petak!`,
  redT: 'Petak merah 10x', redInfo: (n, m) => `Petak ini dimerahkan Tuyul Merah. Kalau berhenti di sini, bayarnya 10x lipat. Hanya merah di giliran ${n}, dan kembali normal ${m} bulan lagi.`, redL: 'Petak merah',
});
TX.ja.sqInfo.heli = '止まると、4か所のヘリポートから1つ選んで無料で飛べます。飛ばずに残ってもかまいません。どこへ飛べるかは毎月変わり、止まってからのお楽しみ！';
TX.id.sqInfo.heli = 'Kalau berhenti di sini, kamu bisa terbang gratis ke 1 dari 4 helipad. Boleh juga tidak terbang. Pilihannya berubah tiap bulan dan baru ketahuan setelah berhenti!';
Object.assign(TX.ja.news, {
  passEnd: (p) => ['', `${p.card}の期限が切れた…`, 'たくさん使ったね。おつかれさま！'],
  mRed: (p) => ['', 'まわりのマスが真っ赤に！', `${p.pl} だけ、6か月のあいだ10倍払い`],
});
Object.assign(TX.id.news, {
  passEnd: (p) => ['', `Masa berlaku ${p.card} habis…`, 'Sudah sering dipakai. Terima kasih!'],
  mRed: (p) => ['', 'Petak di sekitar jadi merah semua!', `Khusus ${p.pl}: bayar 10x lipat selama 6 bulan`],
});
// how long a game takes
const hm = (ja) => (m) => { const r = m < 60 ? m : Math.round(m / 10) * 10, h = Math.floor(r / 60), q = r % 60; return ja ? (h >= 10 ? `${Math.round(m / 60)}時間` : (h ? `${h}時間` : '') + (q ? `${q}分` : '')) : h >= 10 ? `${Math.round(m / 60)} jam` : [h && `${h} jam`, q && `${q} menit`].filter(Boolean).join(' '); };
Object.assign(TX.ja, { hm: hm(true), yrT: (t) => `およその時間：${t}`, yrTo: (a, b) => `およその時間：2人で${a}、4人で${b}`, yrKeep: '途中でやめても「続きから」で再開できます', yrKeepO: '途中でやめても、同じ部屋にもどれます' });
Object.assign(TX.id, { hm: hm(false), yrT: (t) => `Kira-kira ${t}`, yrTo: (a, b) => `Kira-kira ${a} (2 pemain), ${b} (4 pemain)`, yrKeep: 'Boleh berhenti kapan saja, lalu tekan "Lanjutkan"', yrKeepO: 'Boleh berhenti kapan saja, lalu kembali ke room yang sama' });
{ // the rules in the book
  const J = TX.ja.rulesBody, I = TX.id.rulesBody;
  J[2] = '金額は毎年どんどん大きくなる（2年目は3倍、3年目は8倍、5年目は50倍。10年目は100倍、100年目は1000倍）。お金がマイナスになると、手放す物件を自分で選んで、半額で売る。🌾農業と🎣漁業の物件は売られない。';
  I[2] = 'Semua angka makin besar tiap tahun (tahun ke-2 3x, ke-3 8x, ke-5 50x, ke-10 100x, ke-100 1000x). Kalau uangmu minus, pilih sendiri properti yang dilepas dengan setengah harga. Properti 🌾 tani dan 🎣 laut tidak dijual.';
}
