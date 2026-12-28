// ===== Texts added with the map of all Indonesia: meetings, friends book, area setting =====
Object.assign(TX.ja.news, {
  meet: (p) => ['🤝', `「${p.hi}」 ${p.who}に出会った！`, `${p.fact}`],
  meetAgain: (p) => ['🤝', `「${p.hi}」 また会えたね！`, `${p.who}と再会。${p.pl} はおみやげをもらった（+${p.amt}）${p.thx ? '　' + p.thx : ''}`],
  meetBonus: (p) => ['📖', `であい帳が ${p.n} 組になった！`, `友だちがふえた ${p.pl} に、お祝い +${p.amt}`],
});
Object.assign(TX.id.news, {
  meet: (p) => ['🤝', `"${p.hi}" Bertemu ${p.who}!`, `${p.fact}`],
  meetAgain: (p) => ['🤝', `"${p.hi}" Ketemu lagi!`, `Bertemu lagi dengan ${p.who}. ${p.pl} dapat oleh-oleh (+${p.amt})${p.thx ? '. ' + p.thx : ''}`],
  meetBonus: (p) => ['📖', `Buku teman sudah ${p.n} suku!`, `Teman ${p.pl} makin banyak. Hadiah +${p.amt}`],
});
Object.assign(TX.ja, { bookT: '📖 であい帳', bookSub: 'めずらしい人たちが、ふるさとの駅で待っています。5組ごとにお祝い金！', bookNo: 'まだ出会っていない', bookN: (n, m) => `${n} / ${m} 組`, folkHere: 'この土地の人たち', gift: 'おくりもの', charm: 'お守りをもらった。いいことがありそう', calmed: 'トゥユルが赤ちゃんに戻った！', area: '目的地の範囲', areaD: '地図はいつも全国を走れます。短い年数なら「ジャワ・バリ」が集まりやすくておすすめ', ar: { all: 'インドネシア全国', jawa: 'ジャワ・バリ・ロンボク', barat: '西側（スマトラ〜カリマンタン〜バリ）', timur: '東側（スラウェシ〜パプア）' } });
Object.assign(TX.id, { bookT: '📖 Buku teman', bookSub: 'Suku-suku yang unik menunggu di kampung halamannya. Setiap 5 suku ada hadiah!', bookNo: 'Belum bertemu', bookN: (n, m) => `${n} / ${m} suku`, folkHere: 'Warga di sini', gift: 'Hadiah', charm: 'Dapat jimat pembawa rezeki', calmed: 'Tuyul jadi bayi lagi!', area: 'Wilayah tujuan', areaD: 'Seluruh peta selalu bisa dilalui. Untuk main singkat, "Jawa–Bali" paling pas', ar: { all: 'Seluruh Indonesia', jawa: 'Jawa–Bali–Lombok', barat: 'Barat (Sumatra–Kalimantan–Bali)', timur: 'Timur (Sulawesi–Papua)' } });
Object.assign(FEAT_ID, Object.fromEntries(Object.entries(NUSA_NEW.NEW_ST).map(([k, v]) => [k, v.fi])));
Object.assign(REGION_ID, { 'スマトラ北部': 'Sumatra Utara & Aceh', 'スマトラ中部': 'Sumatra Tengah & Kepri', 'カリマンタン西・中部': 'Kalimantan Barat & Tengah', 'カリマンタン南・東部': 'Kalimantan Selatan, Timur & Utara', 'スラウェシ南部': 'Sulawesi Selatan', 'スラウェシ中・西部': 'Sulawesi Tengah & Barat', 'スラウェシ北部': 'Sulawesi Utara & Gorontalo', 'スラウェシ南東部': 'Sulawesi Tenggara', 'ソロール・アロール': 'Flores Timur, Lembata & Alor', 'スンバ': 'Sumba', '東ヌサトゥンガラ・ティモール': 'Timor, Rote & Sabu', '北マルク': 'Maluku Utara', 'マルク': 'Maluku', '西パプア': 'Papua Barat', 'パプア北部・島': 'Papua Utara', 'パプア高地・南部': 'Papua Tengah & Selatan' });

// one more rule: meeting people
TX.ja.rulesBody.push('バドゥイやトラジャなど、めずらしい人たちがくらす駅がある。止まると出会えて、おみやげがもらえる。5組ごとにお祝い金。「であい帳」に残る。');
TX.id.rulesBody.push('Ada stasiun tempat tinggal suku yang unik, seperti Baduy atau Toraja. Berhenti di sana untuk bertemu dan dapat oleh-oleh. Ada hadiah setiap 5 suku, tersimpan di Buku Teman.');

// "thank you" in the language of the place (only the ones found in a source; the others keep their greeting)
const THANKS = { aceh: 'Teurimong geunaseh', gayo: 'Berijin', batak: 'Mauliate', mandailing: 'Mauliate', karo: 'Bujur', nias: 'Saohagölö', minang: 'Tarimo kasih', lampung: 'Nerima nihan', sunda: 'Hatur nuhun', baduy: 'Hatur nuhun', jawa: 'Matur nuwun', reog: 'Matur nuwun', samin: 'Matur nuwun', tengger: 'Matur nuwun', madura: 'Mator sakalangkong', bali: 'Matur suksma', baliaga: 'Matur suksma', sasak: 'Tampi asih', manggarai: 'Tiba teing', ngaju: 'Tarima kasih', kenyah: 'Tarima kasih', banjar: 'Tarima kasih', bugis: "Kurru sumange'", makassar: "Tarima kasi'", luwu: "Kurru sumanga'", toraja: "Kurre sumanga'", mandar: "Tarima kasi'", buton: 'Tarima kasi', gorontalo: "Odu'olo", minahasa: 'Makase', banggai: 'Tinatauan', ternate: 'Sukur dofu', ambon: 'Dangke', biak: 'Kasumasa' };
Object.assign(TX.ja, { thx: (t) => `「${t}」は、この土地の言葉で「ありがとう」。` });
Object.assign(TX.id, { thx: (t) => `"${t}" = terima kasih dalam bahasa setempat.` });

Object.assign(TX.ja.sq, { airport: '空港' }); Object.assign(TX.id.sq, { airport: 'Bandara' });
Object.assign(TX.ja.lg, { airport: '飛行機のマス＝空港。海の上を少ないマスで遠くへ行ける' }); Object.assign(TX.id.lg, { airport: 'Petak pesawat = bandara. Lewat udara, jauh tapi petaknya sedikit' });

Object.assign(TX.ja, { goThere: 'ここへ行く', handN: (a, b) => `手札 ${a} / ${b}枚`, handFull: '手札がいっぱい', noCash: 'お金が足りない', sellW: '売る', sellFor: '売ると', priceL: 'ねだん', cashL: '所持金', handL: '手札', sellYes: '売る', buyYes: '買う', cStamp: '買った！', sStamp: '売った！' });
Object.assign(TX.id, { goThere: 'Pergi ke sini', handN: (a, b) => `Kartu ${a} / ${b}`, handFull: 'Kartu penuh', noCash: 'Uang kurang', sellW: 'Jual', sellFor: 'Dijual', priceL: 'Harga', cashL: 'Uang', handL: 'Kartu', sellYes: 'Jual', buyYes: 'Beli', cStamp: 'Dibeli!', sStamp: 'Dijual!' });

TX.ja.news.airGift = (p) => ['✈', '空港のくじ引きに当たった！', `${p.pl} は ${p.card} をもらった`];
TX.id.news.airGift = (p) => ['✈', 'Menang undian di bandara!', `${p.pl} dapat ${p.card}`];

Object.assign(TX.ja, { shopLook: 'この売り場で買えるカード。止まると買えます。' });
Object.assign(TX.id, { shopLook: 'Kartu yang dijual di sini. Berhenti di petak ini untuk membeli.' });
