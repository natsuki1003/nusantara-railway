// ===== Hands-on tutorial (about 2-3 minutes, optional): a small prepared game with a guide =====
// It uses the real rules and the real screen; only the dice, the goal and the second scene are prepared.
let TUT = null;
Object.assign(TX.ja, { tutBtn: '🔰 遊び方を体験する（2〜3分）', tutSkip: 'はじめての人向け。見なくても遊べます', tutQuit: 'やめる', tutGo: 'ゲームを始める', tutAgain: 'もう一度', tutMenu: '🔰 遊び方を体験' });
Object.assign(TX.id, { tutBtn: '🔰 Belajar sambil main (2–3 menit)', tutSkip: 'Untuk yang baru pertama kali. Boleh dilewati', tutQuit: 'Keluar', tutGo: 'Mulai main', tutAgain: 'Ulangi', tutMenu: '🔰 Belajar main' });
// the scene is found on the map itself: a goal three squares from Jakarta, and a rival standing right next to it
const tutGoal = (() => { let g = null; return () => { if (g) return g; const B = E.BOARDS.nusantara, d = E.distances(B, 'jakarta'), ok = (c) => d[c] === 3 && E.PROPS[c].some((_, i) => E.PROP[c + ':' + i].price <= 1000); g = ['puncak', 'bogor', 'depok', 'bekasi', 'karawang'].find(ok) || B.cities.filter(ok).sort()[0]; return g; }; })();
const tutNeighbour = () => { const B = E.BOARDS.nusantara, a = B.adj[tutGoal()].filter((n) => !B.nodes[n].air && B.adj[n].length > 1); return a.find((n) => B.nodes[n].type === 'city') || a[0]; };
const tutDest2 = () => { const B = E.BOARDS.nusantara, d = E.distances(B, tutGoal()); return d.bandung >= 4 ? 'bandung' : B.cities.filter((c) => d[c] >= 6 && d[c] <= 9).sort()[0]; };
const tutRival = () => (lang === 'id' ? 'Ayu' : 'アユ');
function tutSeed(sum, n) { for (let r = 1; r < 4000; r++) { const q = E.newGame({ names: ['a', 'b'], seed: 5, dice: n }); q.rng = r; const t = E.apply(q, { type: 'ROLL' }); if (t.dice.reduce((a, b) => a + b, 0) === sum && (n === 1 || t.dice[0] !== t.dice[1])) return r; } return 1; }
const tutLegend = () => `<div class="tl">${[['plus', '💰'], ['minus', '💸'], ['card', '🃏'], ['event', '❓'], ['shop', '🛒'], ['heli', '🚁'], ['prize', '🎁']].map(([k, ic]) => `<div><i style="background:${SQ[k]}">${ic}</i><span>${esc(txt('lg.' + k).replace(/^.*?[＝=] ?/, ''))}</span></div>`).join('')}<div><i style="background:#2d66c4">🏠</i><span>${lang === 'id' ? 'stasiun, bisa beli usaha' : '駅。お店を買える'}</span></div></div>`;
const vis = (q) => { const e = document.querySelector(q); return e && e.offsetParent !== null ? e : null; };
const tutSteps = () => { const T = (ja, id) => (lang === 'id' ? id : ja), idle = () => $('modal').hidden && !busy && !newsQ.length, at = () => S.players[0].pos, ayu = () => S.players[1].pos; return [
  { next: 1, when: idle, pic: 'guide', t: T('やあ、ぼくはコモドドラゴンの<b>コモ</b>！<br>インドネシアを旅してお店を買い、<b>一番お金持ちになった人の勝ち</b>だよ。', 'Halo, aku <b>Komo</b> si komodo!<br>Keliling Indonesia, beli usaha, dan jadilah <b>pemain paling kaya</b>.') },
  { next: 1, when: idle, sel: '#dest', t: T('ここが<b>目的地</b>。一番乗りすると大きなボーナス！ 右の数字は、目的地までの近さだよ。', 'Ini <b>tujuan</b>. Yang pertama sampai dapat bonus besar! Angka di kanan: jarak ke tujuan.') },
  { when: () => idle() && S.phase === 'start', sel: '#bRoll', ok: (a) => a.type === 'ROLL', done: () => S.phase === 'choose', t: T('まずは<b>サイコロ</b>を振ろう。', 'Ayo lempar <b>dadu</b>.') },
  { when: () => idle() && S.phase === 'choose', sel: '.dirs', ok: (a) => a.type === 'STEP', done: () => S.walk && S.walk.path.length > 1, t: T('<b>矢印</b>を押すと1マス進むよ。どれか押してみて！', 'Tekan <b>panah</b> untuk maju 1 petak. Coba salah satu!') },
  { when: () => idle() && S.phase === 'choose', sel: '#bCan', done: () => canMode, t: T('迷ったら<b>「いけるかな」</b>。止まれる場所が全部光るよ。', 'Bingung? Tekan <b>"Bisa ke mana?"</b>. Semua tempat berhenti akan menyala.') },
  { when: () => idle() && S.phase === 'choose' && canMode, rect: () => { const w = wpos(S.dest), p = toScreen(w[0], w[1]); return { left: p[0] - 46, top: p[1] - 62, width: 92, height: 100 }; }, done: () => pickTo === S.dest || S.phase === 'landed', t: T('<b>赤い⭐の駅</b>をタップ！<br>目的地には、ぴったりの数で止まるのがルール。', 'Ketuk <b>stasiun merah ⭐</b>!<br>Kamu harus berhenti pas di tujuan.') },
  { when: () => idle() && S.phase === 'choose' && pickTo === S.dest, sel: '#bGoTo', ok: (a) => a.type === 'RESTART' || (a.type === 'MOVE' && a.to === tutGoal()), done: () => S.phase === 'landed', t: T('行き先と道すじを確かめたら、<b>「ここへ行く」</b>。', 'Sudah cocok? Tekan <b>"Pergi ke sini"</b>.') },
  { when: () => idle() && S.phase === 'landed', sel: '[data-buy]:not([disabled])', ok: (a) => a.type === 'BUY', done: () => Object.keys(S.owners).length > 0, t: T('一番乗り、おめでとう！<br>駅に止まると、その町の<b>お店を買える</b>。ひとつ買ってみよう。', 'Selamat, kamu yang pertama!<br>Di stasiun kamu bisa <b>beli usaha</b>. Coba beli satu.') },
  { next: 1, when: () => idle() && S.phase === 'landed', sel: '#act .sheet .item.own', t: T('お店は毎年3月に<b>利益</b>をくれるよ。同じ町のお店を全部買うと<b>「独占」で利益2倍</b>！', 'Tiap Maret usaha memberi <b>untung</b>. Beli semua usaha di satu kota = <b>monopoli, untung 2x</b>!') },
  { when: () => idle() && S.phase === 'landed', sel: '#bEnd', ok: (a) => a.type === 'END_TURN', done: () => S.phase !== 'landed', t: T('買い物が終わったら、ここを押して次の人の番へ。', 'Selesai belanja? Tekan ini, lalu giliran pemain lain.') },
  { enter: tutScene2, next: 1, when: idle, t: T('<b>マスの色</b>には意味があるよ。', '<b>Warna petak</b> ada artinya.') + tutLegend() },
  { when: () => idle() && S.phase === 'start', sel: '#bMore', done: () => vis('#mRules'), t: T('忘れても大丈夫。<b>「その他」</b>を押してみて。', 'Lupa? Tenang. Tekan <b>"Lainnya"</b>.') },
  { when: () => vis('#mRules'), sel: '#mRules', done: () => vis('#lgd'), skip: () => $('modal').hidden, t: T('<b>「遊び方」</b>に、マスの色も全部書いてあるよ。', 'Semua arti petak ada di <b>"Cara main"</b>.') },
  { next: 1, when: () => vis('#lgd'), enter: () => { const l = $('lgd'); if (l) l.scrollIntoView({ block: 'center' }); }, leave: closeModal, sel: '#lgd', skip: () => $('modal').hidden, t: T('困ったら、いつでもここを見てね。', 'Kalau bingung, lihat di sini kapan saja.') },
  { next: 1, when: idle, sel: '#players [data-pi="0"]', pic: 1, enter: () => { S.tuyul = { ...S.tuyul, holder: 0, level: 1, turns: 0 }; render(); }, t: T('大変、<b>トゥユル</b>が取りついた！<br>目的地から一番遠い人につく妖怪で、毎ターンお金やカードを取っていくんだ。', 'Gawat, ada <b>tuyul</b>!<br>Dia ikut pemain yang paling jauh dari tujuan, dan tiap giliran mengambil uang atau kartu.') },
  { when: () => idle() && S.phase === 'start', sel: '#bCards', done: () => vis('[data-card]'), t: T(`でも、<b>他の人を通りすぎると押しつけられる</b>！ 近くに${tutRival()}がいるよ。<br><b>カード</b>を使おう。サイコロの前に1枚使えるんだ。`, `Tapi kalau kamu <b>melewati pemain lain, tuyul pindah ke dia</b>! ${tutRival()} ada di dekat sini.<br>Pakai <b>kartu</b>: 1 kartu sebelum lempar dadu.`) },
  { when: () => vis('[data-card]'), sel: '[data-card="langganan"]', ok: (a) => a.type === 'USE_CARD' && a.card === 'langganan', done: () => S.phase === 'choose', skip: () => $('modal').hidden && S.phase === 'start', back: 1, t: T('これは<b>サイコロを2個</b>振れるカード。「使う」を押そう。', 'Kartu ini membuatmu melempar <b>2 dadu</b>. Tekan "Pakai".') },
  { when: () => idle() && S.phase === 'choose', sel: () => `.dirs [data-go="${S.players[1].pos}"]`, ok: (a) => a.type === 'STEP' && a.to === ayu(), done: () => S.walk && S.walk.path.length > 1, t: T(`${tutRival()}がいる方へ進もう！`, `Jalan ke arah ${tutRival()}!`) },
  { when: () => idle() && S.phase === 'choose', sel: () => (E.mustStop(S) ? '#bStop' : '.dirs'), ok: (a) => a.type === 'STEP' || a.type === 'STOP' || a.type === 'MOVE', done: () => S.phase !== 'choose', t: T('通りすぎた！ 残りは好きな方へ進んで、止まろう。', 'Sudah lewat! Sisa langkahnya bebas, lalu berhenti.') },
  { next: 1, when: idle, pic: 2, t: T('押しつけ成功！<br>トゥユルは長くいると<b>「トゥユル王」</b>に変身することも。大金やお店を奪う、とても怖いやつだよ。', 'Berhasil!<br>Kalau lama dibiarkan, tuyul bisa jadi <b>Raja Tuyul</b>. Dia merampas banyak uang dan usaha!') },
  { end: 1, when: idle, pic: 'guide', t: T('最後の年が終わったとき、<b>お金とお店の合計</b>が一番多い人の勝ち。<br>駅では土地の人たちにも出会えるよ。さあ、本番だ！', 'Saat tahun terakhir selesai, pemain dengan <b>total uang + usaha</b> terbanyak menang.<br>Di stasiun kamu juga bisa bertemu warga setempat. Sekarang main sungguhan!') },
]; };
function tutScene2() { // second scene: standing at Puncak, a rival next door
  const s = E.newGame({ names: [txt('you') || 'P1', tutRival()], seed: 5, looks: TUT.looks, years: 1 }); s.owners = { ...S.owners }; s.players[0].pos = tutGoal(); s.players[0].cash = 3600; s.players[0].cards = ['langganan', 'pindah']; s.players[1].pos = tutNeighbour(); s.dest = tutDest2(); s.noMeet = true; s.month = 5; s.news = [];
  s.rng = tutSeed2(s); S = s; newsQ = []; canMode = false; $('modal').hidden = true; $('stage').hidden = true; render(); follow(tutGoal());
}
function tutSeed2(s) { for (let r = 1; r < 4000; r++) { const q = { ...s, rng: r }; const t = E.apply(q, { type: 'USE_CARD', card: 'langganan' }); const n = t.dice.reduce((a, b) => a + b, 0); if (n === 4 && t.dice[0] !== t.dice[1]) return r; } return 1; }
TX.ja.you = 'きみ'; TX.id.you = 'Kamu';
function startTutorial() {
  TUT = { i: 0, looks: [{ ...looks[0] }, { c: looks[0].c === 5 ? 2 : 5, v: 'angkot' }], shown: -1, t0: 0 };
  S = E.newGame({ map: 'nusantara', names: [txt('you'), tutRival()], years: 1, dice: 1, seed: 5, looks: TUT.looks }); S.noMeet = true; S.dest = tutGoal(); S.rng = tutSeed(3, 1);
  shownSettle = 0; newsQ = []; $('modal').hidden = true; document.body.classList.add('tut'); TUT.steps = tutSteps(); TUT.lang = lang; begin(); TUT.iv = setInterval(tutTick, 90);
}
function endTutorial(again) {
  if (!TUT) return; clearInterval(TUT.iv); TUT = null; $('coach').hidden = true; document.body.classList.remove('tut'); clearTimeout(autoT); chgT.forEach(clearTimeout); newsQ = []; nowId = 0; canMode = false; queue.length = 0; busy = false; anim = null; $('modal').hidden = true; $('stage').hidden = true; $('act').style.visibility = ''; $('turnFx').hidden = true; $('diceFx').hidden = true; S = null;
  if (again) return startTutorial(); $('game').hidden = true; $('setup').hidden = false; renderSetup();
}
const tutAllow = (a) => { const st = TUT.steps[TUT.i]; const ok = st.ok && st.ok(a); if (!ok) { const b = $('coachBox'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = 'nudge .3s'; } return ok; };
function tutNext() { const st = TUT.steps[TUT.i]; if (st.leave) st.leave(); tutGo(1); }
function tutGo(d) { TUT.i += d; TUT.entered = false; $('coach').hidden = true; TUT.shown = -1; tutTick(); }
function tutTick() {
  if (!TUT || !S) return; if (TUT.lang !== lang) { TUT.steps = tutSteps(); TUT.lang = lang; TUT.shown = -1; S.players[0].name = txt('you'); S.players[1].name = tutRival(); render(); }
  const st = TUT.steps[TUT.i], co = $('coach');
  if (st.enter && !TUT.entered) { TUT.entered = true; st.enter(); }
  if (st.done && st.done()) return tutGo(1); if (st.skip && st.skip() && TUT.shown === TUT.i) return tutGo(st.back ? -1 : st.next ? 1 : -1);
  if (!st.when()) { co.hidden = true; return; }
  const box = $('coachBox'), sp = $('spot'), sel = typeof st.sel === 'function' ? st.sel() : st.sel, el = sel && vis(sel); if (sel && !el) { co.hidden = true; return; }
  if (TUT.shown !== TUT.i) { TUT.shown = TUT.i; const im = st.pic === 'guide' || st.pic === undefined ? pic(Art.komo(), '-32 -82 74 94', 80) : tuyulPic(st.pic);
    box.innerHTML = `<div class="cg ${typeof st.pic === 'number' ? 'big' : ''}">${im}</div><div class="ct">${st.t}<div class="cb"><button id="tQuit" class="quiet" ${st.end ? 'style="display:none"' : ''}>${esc(txt('tutQuit'))}</button><span class="sub">${TUT.i + 1}/${TUT.steps.length}</span>${st.next ? `<button id="tNext" class="main">${esc(txt('nextT'))} ▶</button>` : st.end ? `<button id="tAgain">${esc(txt('tutAgain'))}</button><button id="tNext" class="main">${esc(txt('tutGo'))}</button>` : ''}</div></div>`;
    $('tQuit').onclick = () => endTutorial(); if ($('tNext')) $('tNext').onclick = () => (st.end ? endTutorial() : tutNext()); if ($('tAgain')) $('tAgain').onclick = () => endTutorial(true); }
  co.hidden = false; co.className = st.next || st.end ? 'block' : '';
  const r = st.rect ? st.rect() : el ? el.getBoundingClientRect() : null, H = window.innerHeight;
  if (r) { sp.style.cssText = `left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px`; sp.hidden = false; } else sp.hidden = true;
  const h = box.offsetHeight, top = !r ? Math.max(8, H * 0.42 - h / 2) : r.top + r.height / 2 > H * 0.5 ? Math.max(8, r.top - h - 18) : Math.min(H - h - 8, r.top + r.height + 18); box.style.top = top + 'px';
}
