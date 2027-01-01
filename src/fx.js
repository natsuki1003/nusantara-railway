// ===== Show effects: tumbling dice, card cut-in, bursts on the map, the final ceremony =====
Object.assign(TX.ja, { sumIs: (n) => `合計 ${n}`, usedCard: (n) => `${n} がカードを使った！`, arrived: 'とうちゃく！', champ: (n) => `優勝は ${n}！`, champSub: (a) => `資産 ${a}`, bStamp: 'お買い上げ！', uStamp: '増築！' });
Object.assign(TX.id, { sumIs: (n) => `Total ${n}`, usedCard: (n) => `${n} memakai kartu!`, arrived: 'Sampai!', champ: (n) => `Juaranya ${n}!`, champSub: (a) => `Aset ${a}`, bStamp: 'Terbeli!', uStamp: 'Dibangun!' });
function rollFx(wait = 0) {
  if (reduced()) return; busy = true; const el = $('diceFx'), fin = S.dice.slice(), n = fin.length;
  setTimeout(() => {
    el.hidden = false; el.className = 'fx'; el.innerHTML = `<div class="d3sum">${n > 1 ? esc(txt('sumIs', [fin.reduce((a, b) => a + b, 0)])) : ''}</div>`;
    let end = DICE3.roll(el, fin); if (!end) { el.insertAdjacentHTML('afterbegin', `<div class="d3row">${fin.map((v) => I.die(v)).join('')}</div>`); end = 700; }
    let over = 0; const fin1 = () => { if (over) return; over = 1; el.style.pointerEvents = ''; el.onpointerdown = null; el.hidden = true; el.innerHTML = ''; busy = false; render(); }; setTimeout(() => el.classList.add('done'), end); setTimeout(fin1, end + (n > 1 ? 620 : 400)); el.style.pointerEvents = 'auto'; const born = performance.now(); el.onpointerdown = (e) => { e.preventDefault(); if (performance.now() - born > 450) fin1(); }; // a tap goes on at once
  }, wait);
}
// the card that is used flies in front of everybody
let cutT = 0;
function cutin(k, who, pi = S.cur) {
  if (reduced() || !k || (ON && (ON.replaying || ON.late > 2))) return 0; const el = $('cutFx'); clearTimeout(cutT);
  el.classList.remove('bye'); el.innerHTML = `<div class="cutb g2-${CARD_GROUP[k]}"></div><div class="cuts">${esc(txt('usedCard', [who]))}</div><div class="cutc g-${CARD_GROUP[k]}"><span>${cardPic(k, 124)}</span><b>${esc(cardName(k))}</b></div><div class="cutw">${SHOW.html('solo', { boss: pi, m: 'use' })}</div>`; el.hidden = false; cutT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 980); return 860;
}
// a property was bought: its picture pops up with a red stamp (does not stop the game)
let buyT = 0, buyN = 0, buyAt = 0;
function buyFx(id, pi, up) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT); buyN = performance.now() - buyAt < 700 ? buyN + 1 : 1; buyAt = performance.now();
  SND.play('buy'); el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp">${propIcon(id, 92)}</div><div class="bft"><b>${esc(propName(id))}</b><span>${esc(S.players[pi].name)}</span></div><i>${LETTER.pop(up ? 'built' : 'bought', up ? 'blue' : 'red', { w: 150, step: 0.05, d: 0.16 })}${buyN > 1 ? `<em>×${buyN}</em>` : ''}</i>`;
  el.hidden = false; el.classList.remove('go', 'bye'); void el.offsetWidth; el.classList.add('go'); buyT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1500);
}
// blue, red and card squares: the president pops up; the amount spins like a slot and stops digit by digit
let cashT = 0, cashI = 0, cashAt = 0;
// one picture at a time: when the next thing opens, what is still on the screen leaves quickly
function fxOff(only) { for (const id of only ? [only] : ['cashFx', 'buyFx', 'cutFx']) { const el = $(id); if (!el || el.hidden || el.classList.contains('bye')) continue; el.classList.add('bye'); if (id === 'cashFx') { clearTimeout(cashT); clearInterval(cashI); } else clearTimeout(id === 'buyFx' ? buyT : cutT); setTimeout(() => { if (!el.classList.contains('bye')) return; el.hidden = true; el.innerHTML = ''; el.classList.remove('bye'); }, 130); } }
const fxWait = () => { const el = $('cashFx'); return el && !el.hidden && !el.classList.contains('bye') ? Math.max(0, 1250 - (performance.now() - cashAt)) : 0; };
function cashFx(pi, kind, amt, card) {
  const el = $('cashFx'); if (!el || reduced() || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(cashT); clearInterval(cashI); cashAt = performance.now(); fxOff('buyFx'); const up = kind !== 'minus', str = card ? '' : (up ? '+' : '−') + money(Math.abs(amt)), n = str.length, w = 112, h = 150;
  if (card) SND.play('card'); else { for (let i = 0; i < 9; i++) SND.play('tick', { at: 0.1 + i * 0.07, v: 0.5, r: 1 + i * 0.03, gap: 20 }); SND.play(up ? 'plus' : 'minus', { at: 0.62 }); }
  el.className = up ? 'up' : 'dn'; el.innerHTML = `<div class="cfb" style="width:${w}px;height:${h}px">${SHOW.html('solo', { boss: pi, m: card ? 'card' : (up ? ['joy1', 'joy2', 'joy3'] : ['cry1', 'cry2', 'cry3'])[Math.floor(Math.random() * 3)] })}</div>` + (card ? `<div class="cfc g-${CARD_GROUP[card]}">${cardPic(card, 78, 98)}</div>` : `<b class="cfn" style="font-size:${Math.min(46, (Math.min(innerWidth, 560) - 138) / [...str].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : c === ' ' ? 0.3 : 0.64), 0)).toFixed(0)}px"></b>`) + (card ? '' : up ? COINS.gush(9, 50, { wait: 0.2, bill: 0.1, flat: 1 }) : COINS.pass(26, 110, 9, { wait: 0.1 }));
  el.style.animation = 'none'; el.hidden = false; void el.offsetWidth; el.style.animation = ''; const b = el.querySelector('.cfn'), t0 = performance.now(); if (b) { const f = () => { const k = Math.floor((performance.now() - t0 - 260) / (460 / n)); b.textContent = [...str].map((c, i) => (i <= k || !/\d/.test(c) ? c : Math.floor(Math.random() * 10))).join(''); if (k >= n) { clearInterval(cashI); b.classList.add('ok'); } }; f(); cashI = setInterval(f, 45); }
  cashT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1900);
}
function cardFx(k, pi, sell, n) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT);
  SND.play(sell ? 'ok' : 'buy'); el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp cfp g-${CARD_GROUP[k]}">${cardPic(k, 72, 90)}</div><div class="bft"><b>${esc(cardName(k))}</b><span>${esc(txt('handN', [n, E.HAND_MAX]))}</span></div><i>${LETTER.pop(sell ? 'sold' : 'bought', sell ? 'green' : 'red', { w: 150, step: 0.05, d: 0.16 })}</i>`;
  el.hidden = false; el.classList.remove('go', 'bye'); void el.offsetWidth; el.classList.add('go'); buyT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1500);
}
// bursts on the map: coins, stars, red puffs
const bursts = []; const burst = (id, kind, n = 14) => { if (reduced()) return; const p = wpos(id); if (p) { bursts.push({ x: p[0], y: p[1], t: performance.now(), kind, n, s: Math.random() * 99 }); redraw(); } };
function drawBursts(g, now) {
  for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i], t = (now - b.t) / 950; if (t > 1) { bursts.splice(i, 1); continue; } if (t < 0) continue;
    g.globalAlpha = Math.max(0, 0.8 - t * 1.3); g.strokeStyle = b.kind === 'red' ? '#ff6a4a' : '#ffe27a'; g.lineWidth = 7 * (1 - t); g.beginPath(); g.ellipse(b.x, b.y + 4, 20 + t * 90, 12 + t * 46, 0, 0, 7); g.stroke(); g.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
    for (let k = 0; k < b.n; k++) { const a = rndAt(k + b.s, 3) * 6.283, v = 50 + rndAt(k, b.s) * 80, x = b.x + Math.cos(a) * v * t, y = b.y - 20 + Math.sin(a) * v * 0.45 * t - (115 + rndAt(b.s, k) * 60) * t + 190 * t * t, r = 7;
      if (b.kind === 'star') { g.fillStyle = ['#ffe27a', '#fff', '#ff9ab0', '#8fdcee'][k % 4]; star4(g, x, y, 10); } else if (b.kind === 'red') { g.fillStyle = k % 2 ? '#e2503f' : '#8f2417'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      else { const w = Math.abs(Math.cos(t * 14 + k)); g.fillStyle = '#c98d10'; g.beginPath(); g.ellipse(x, y + 1.6, r * (0.25 + w * 0.75), r, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, y, r * (0.2 + w * 0.7), r * 0.92, 0, 0, 7); g.fill(); g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(x - w * 1.5, y - 2, r * 0.25 * w, r * 0.4, 0, 0, 7); g.fill(); } }
    g.globalAlpha = 1; }
}
