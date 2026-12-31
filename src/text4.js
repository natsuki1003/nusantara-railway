// ===== Text added after the feedback of 31 December 2026 =====
Object.assign(TX.ja, {
  goGoal: '目的地にちょうど着ける！', goW: '行く', infoSt: '駅の情報', infoSq: 'くわしく', getW: 'もらえるお金', destsL: '行ける場所',
  sqInfo: { heli: '止まると、4か所のヘリポートから1つ選んで無料で飛べます。飛ばずに残ってもかまいません。どこへ飛べるかは、止まってからのお楽しみ！', airport: '飛行機の路線の入り口です。海の上を、少ないマスで遠くまで行けます。止まるとカードがもらえることもあります。', event: '止まると何かが起きます。いいことも、こまったこともあります。', prize: '止まると福引きができます。大当たりは大金です！' },
});
Object.assign(TX.id, {
  goGoal: 'Pas sampai di tujuan!', goW: 'Ke sana', infoSt: 'Info stasiun', infoSq: 'Info', getW: 'Hadiah', destsL: 'Bisa ke',
  sqInfo: { heli: 'Kalau berhenti di sini, kamu bisa terbang gratis ke 1 dari 4 helipad. Boleh juga tidak terbang. Tujuannya baru ketahuan setelah berhenti!', airport: 'Pintu masuk jalur udara. Lewat laut jadi jauh lebih dekat karena petaknya sedikit. Kadang dapat kartu juga.', event: 'Kalau berhenti di sini, sesuatu terjadi. Bisa untung, bisa juga apes.', prize: 'Kalau berhenti di sini, kamu ikut undian. Hadiah utamanya besar!' },
});
TX.ja.sq.event = '「？」マス'; TX.id.sq.event = 'Petak "?"';
TX.ja.lg.event = '「？」マス＝何かが起きる'; TX.id.lg.event = 'Petak ? = kejadian';
Object.assign(TX.ja, {
  fresh: 'はじめから', resumeS: (n, y, m) => `${n}人・${y}年目の${m}月`, freshQ: 'はじめから遊びますか？', freshW: '途中のゲームは消えます。', freshY: 'はじめから', keepIt: 'やめる',
  roomQ: (c) => `新しい部屋を作りますか？`, roomW: (c) => `途中の部屋 ${c} に戻るボタンは消えます。コード「${c}」を覚えておけば、あとで入れます。`, roomY: '新しく作る', backRoom: (c) => `🌐 部屋 ${c} に戻る`, backSub: 'オンラインの続き',
  watchT: (n) => `${n} の番`, mineB: '自分のカードと物件', secret: 'どんなカードかは、ひみつです', looks: (w) => `${w} を見ています`,
});
Object.assign(TX.id, {
  fresh: 'Mulai baru', resumeS: (n, y, m) => `${n} pemain, tahun ${y} bulan ${m}`, freshQ: 'Mulai dari awal?', freshW: 'Permainan yang belum selesai akan hilang.', freshY: 'Mulai baru', keepIt: 'Batal',
  roomQ: (c) => 'Buat room baru?', roomW: (c) => `Tombol kembali ke room ${c} akan hilang. Ingat kodenya "${c}" kalau mau masuk lagi.`, roomY: 'Buat baru', backRoom: (c) => `🌐 Kembali ke room ${c}`, backSub: 'Lanjutan online',
  watchT: (n) => `Giliran ${n}`, mineB: 'Kartu & properti saya', secret: 'Isinya rahasia', looks: (w) => `Melihat ${w}`,
});
TX.ja.tuneN = { jawa: 'ジャワの曲', bali: 'バリの曲', sumatra: 'スマトラの曲', kalimantan: 'カリマンタンの曲', sulawesi: 'スラウェシの曲', nusa: '東の島々の曲', papua: 'マルク・パプアの曲' };
TX.id.tuneN = { jawa: 'Lagu Jawa', bali: 'Lagu Bali', sumatra: 'Lagu Sumatra', kalimantan: 'Lagu Kalimantan', sulawesi: 'Lagu Sulawesi', nusa: 'Lagu Nusa Tenggara', papua: 'Lagu Maluku & Papua' };
TX.ja.tooOld = 'この部屋は前の版で作ったので、続きを遊べません。新しい部屋を作ってね'; TX.id.tooOld = 'Room ini dibuat di versi lama, jadi tidak bisa dilanjutkan. Buat room baru ya';
