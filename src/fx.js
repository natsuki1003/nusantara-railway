// ===== Show effects: tumbling dice, card cut-in, bursts on the map, the final ceremony =====
Object.assign(TX.ja, { sumIs: (n) => `合計 ${n}`, usedCard: (n) => `${n} がカードを使った！`, arrived: 'とうちゃく！', champ: (n) => `優勝は ${n}！`, champSub: (a) => `資産 ${a}`, bStamp: 'お買い上げ！', uStamp: '増築！' });
Object.assign(TX.id, { sumIs: (n) => `Total ${n}`, usedCard: (n) => `${n} memakai kartu!`, arrived: 'Sampai!', champ: (n) => `Juaranya ${n}!`, champSub: (a) => `Aset ${a}`, bStamp: 'Terbeli!', uStamp: 'Dibangun!' });
function rollFx(wait = 0) {
  if (reduced()) return; busy = true; const el = $('diceFx'), fin = S.dice.slice(), n = fin.length;
  setTimeout(() => {
    el.hidden = false; el.className = 'fx'; el.innerHTML = `<div class="d3sum">${n > 1 ? esc(txt('sumIs', [fin.reduce((a, b) => a + b, 0)])) : ''}</div>`;
    let end = DICE3.roll(el, fin); if (!end) { el.insertAdjacentHTML('afterbegin', `<div class="d3row">${fin.map((v) => I.die(v)).join('')}</div>`); end = 700; }
    setTimeout(() => el.classList.add('done'), end); setTimeout(() => { el.hidden = true; el.innerHTML = ''; busy = false; render(); }, end + (n > 1 ? 760 : 560));
  }, wait);
}
// the card that is used flies in front of everybody
let cutT = 0;
function cutin(k, who, pi = S.cur) {
  if (reduced() || !k || (ON && (ON.replaying || ON.late > 2))) return 0; const el = $('cutFx'); clearTimeout(cutT);
  el.innerHTML = `<div class="cutb g2-${CARD_GROUP[k]}"></div><div class="cuts">${esc(txt('usedCard', [who]))}</div><div class="cutc g-${CARD_GROUP[k]}"><span>${cardPic(k, 124)}</span><b>${esc(cardName(k))}</b></div><div class="cutw">${pimg(PERSON.draw({ ...boss(pi), ar: [150, 0], al: [40, 110], e: 'open', m: 'yell', b: 6 }), PERSON.LOW, 150, 184, 'display:block')}</div>`; el.hidden = false; cutT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 980); return 860;
}
// a property was bought: its picture pops up with a red stamp (does not stop the game)
let buyT = 0, buyN = 0, buyAt = 0;
function buyFx(id, pi, up) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT); buyN = performance.now() - buyAt < 700 ? buyN + 1 : 1; buyAt = performance.now();
  el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp">${propIcon(id, 92)}</div><div class="bft"><b>${esc(propName(id))}</b><span>${esc(S.players[pi].name)}</span></div><i>${LETTER.pop(up ? 'built' : 'bought', up ? 'blue' : 'red', { w: 150, step: 0.05, d: 0.16 })}${buyN > 1 ? `<em>×${buyN}</em>` : ''}</i>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); buyT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1500);
}
// blue, red and card squares: the president pops up; the amount spins like a slot and stops digit by digit
let cashT = 0, cashI = 0;
function cashFx(pi, kind, amt, card) {
  const el = $('cashFx'); if (!el || reduced() || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(cashT); clearInterval(cashI); const up = kind !== 'minus', str = card ? '' : (up ? '+' : '−') + money(Math.abs(amt)), n = str.length, [q, dur] = MOOD[up ? 'joy' : 'cry'], w = 112, h = Math.round(w * PERSON.BOX[3] / PERSON.BOX[2]);
  el.className = up ? 'up' : 'dn'; el.innerHTML = `<div class="cfb" style="width:${w}px;height:${h}px">${q.map((z, j) => `<div style="position:absolute;inset:0;animation:fl2 ${dur}s ${(j * dur / 2 - dur).toFixed(2)}s infinite">${pimg(PERSON.draw({ ...boss(pi), ...z }), PERSON.BOX, w, h, 'display:block')}</div>`).join('')}</div>` + (card ? `<div class="cfc g-${CARD_GROUP[card]}">${cardPic(card, 78, 98)}</div>` : `<b class="cfn" style="font-size:${Math.min(46, (Math.min(innerWidth, 560) - 138) / [...str].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : c === ' ' ? 0.3 : 0.64), 0)).toFixed(0)}px"></b>`) + (up && !card ? Array.from({ length: 12 }, (_, i) => `<i style="--x:${(rndAt(i, 3) * 200 - 60).toFixed(0)}px;--h:${(-70 - rndAt(i, 7) * 90).toFixed(0)}px;animation-delay:${(0.35 + rndAt(i, 9) * 0.5).toFixed(2)}s"></i>`).join('') : '');
  el.style.animation = 'none'; el.hidden = false; void el.offsetWidth; el.style.animation = ''; const b = el.querySelector('.cfn'), t0 = performance.now(); if (b) { const f = () => { const k = Math.floor((performance.now() - t0 - 260) / (460 / n)); b.textContent = [...str].map((c, i) => (i <= k || !/\d/.test(c) ? c : Math.floor(Math.random() * 10))).join(''); if (k >= n) { clearInterval(cashI); b.classList.add('ok'); } }; f(); cashI = setInterval(f, 45); }
  cashT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1900);
}
function cardFx(k, pi, sell, n) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT);
  el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp cfp g-${CARD_GROUP[k]}">${cardPic(k, 72, 90)}</div><div class="bft"><b>${esc(cardName(k))}</b><span>${esc(txt('handN', [n, E.HAND_MAX]))}</span></div><i>${LETTER.pop(sell ? 'sold' : 'bought', sell ? 'green' : 'red', { w: 150, step: 0.05, d: 0.16 })}</i>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); buyT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1500);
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
