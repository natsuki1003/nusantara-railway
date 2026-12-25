// ===== Show effects: tumbling dice, card cut-in, bursts on the map, the final ceremony =====
Object.assign(TX.ja, { sumIs: (n) => `合計 ${n}`, usedCard: (n) => `${n} がカードを使った！`, arrived: 'とうちゃく！', champ: (n) => `優勝は ${n}！`, champSub: (a) => `資産 ${a}`, bStamp: 'お買い上げ！', uStamp: '増築！' });
Object.assign(TX.id, { sumIs: (n) => `Total ${n}`, usedCard: (n) => `${n} memakai kartu!`, arrived: 'Sampai!', champ: (n) => `Juaranya ${n}!`, champSub: (a) => `Aset ${a}`, bStamp: 'Terbeli!', uStamp: 'Dibangun!' });
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE = { 1: [0, 0], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0], 6: [0, 180] }; // how to turn the cube so that this number looks at you
const cube3 = () => `<div class="d3"><div class="d3s"></div><div class="d3b"><div class="d3t"><div class="d3c">${[1, 2, 3, 4, 5, 6].map((n) => `<b class="f${n}">${Array.from({ length: 9 }, (_, i) => `<i${PIPS[n].includes(i) ? ' class="p"' : ''}></i>`).join('')}</b>`).join('')}</div></div></div></div>`;
function rollFx(wait = 0) {
  if (reduced()) return; busy = true; const el = $('diceFx'), fin = S.dice.slice(), n = fin.length;
  setTimeout(() => {
    el.hidden = false; el.className = 'fx n' + Math.min(n, 5); el.innerHTML = `<div class="d3row">${fin.map(cube3).join('')}</div><div class="d3sum">${n > 1 ? esc(txt('sumIs', [fin.reduce((a, b) => a + b, 0)])) : ''}</div>`;
    [...el.querySelectorAll('.d3')].forEach((d, i) => {
      const [fx, fy] = FACE[fin[i]], sx = Math.random() < 0.5 ? -1 : 1, o = { duration: 860 + i * 90, fill: 'both' }, from = (i - (n - 1) / 2) * 60 + sx * 170;
      d.querySelector('.d3c').animate([{ transform: `rotateX(${fx + 720 + Math.random() * 200}deg) rotateY(${fy - sx * (640 + Math.random() * 200)}deg)` }, { transform: `rotateX(${fx}deg) rotateY(${fy}deg)` }], { ...o, easing: 'cubic-bezier(.12,.62,.3,1)' });
      d.querySelector('.d3b').animate([{ transform: 'translateY(-420px)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(0)', offset: 0.38, easing: 'cubic-bezier(.2,.5,.5,1)' }, { transform: 'translateY(-92px)', offset: 0.58, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: 'translateY(0)', offset: 0.76, easing: 'cubic-bezier(.2,.5,.5,1)' }, { transform: 'translateY(-20px)', offset: 0.88, easing: 'ease-in' }, { transform: 'translateY(0)' }], o);
      d.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { ...o, easing: 'cubic-bezier(.2,.6,.3,1)' });
      d.querySelector('.d3s').animate([{ opacity: 0, transform: 'scale(2.2)' }, { opacity: 0.3, transform: 'scale(1)', offset: 0.38 }, { opacity: 0.12, transform: 'scale(1.5)', offset: 0.58 }, { opacity: 0.3, transform: 'scale(1)', offset: 0.76 }, { opacity: 0.3, transform: 'scale(1)' }], o);
    });
    const end = 860 + (n - 1) * 90; setTimeout(() => el.classList.add('done'), end); setTimeout(() => { el.hidden = true; el.innerHTML = ''; busy = false; render(); }, end + (n > 1 ? 700 : 520));
  }, wait);
}
// the card that is used flies in front of everybody
let cutT = 0;
function cutin(k, who) {
  if (reduced() || !k || (ON && (ON.replaying || ON.late > 2))) return 0; const el = $('cutFx'); clearTimeout(cutT);
  el.innerHTML = `<div class="cutb g2-${CARD_GROUP[k]}"></div><div class="cuts">${esc(txt('usedCard', [who]))}</div><div class="cutc g-${CARD_GROUP[k]}"><span>${cardPic(k, 124)}</span><b>${esc(cardName(k))}</b></div>`; el.hidden = false; cutT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 980); return 860;
}
// a property was bought: its picture pops up with a red stamp (does not stop the game)
let buyT = 0, buyN = 0, buyAt = 0;
function buyFx(id, pi, up) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT); buyN = performance.now() - buyAt < 700 ? buyN + 1 : 1; buyAt = performance.now();
  el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp">${propIcon(id, 92)}</div><div class="bft"><b>${esc(propName(id))}</b><span>${esc(S.players[pi].name)}</span></div><i class="${lang === 'id' ? 'w' : ''}">${esc(txt(up ? 'uStamp' : 'bStamp'))}${buyN > 1 ? ` ×${buyN}` : ''}</i>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); buyT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1500);
}
function cardFx(k, pi, sell, n) {
  const el = $('buyFx'); if (!el || (ON && (ON.replaying || ON.late > 2))) return; clearTimeout(buyT);
  el.style.setProperty('--c', pcol(pi)); el.innerHTML = `<div class="bfp cfp g-${CARD_GROUP[k]}">${cardPic(k, 72, 90)}</div><div class="bft"><b>${esc(cardName(k))}</b><span>${esc(txt('handN', [n, E.HAND_MAX]))}</span></div><i class="${lang === 'id' ? 'w' : ''}">${esc(txt(sell ? 'sStamp' : 'cStamp'))}</i>`;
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
