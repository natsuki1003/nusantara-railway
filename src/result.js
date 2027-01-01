// ===== Yearly settlement and final result: columns rise with the vehicles on top, numbers count up, a small line chart of all years =====
const RT = { ja: { best: '稼ぎ頭', none: 'まだ物件がない', chart: '資産のうつりかわり', props: (n) => `物件${n}件`, meets: (n) => `であい${n}組`, start: 'はじめ', yr: (y) => `${y}年目` }, id: { best: 'Penghasil terbesar', none: 'Belum punya properti', chart: 'Perjalanan aset', props: (n) => `${n} properti`, meets: (n) => `${n} suku`, start: 'Awal', yr: (y) => `Thn ${y}` } };
const rt = (k, n) => { const v = RT[lang === 'id' ? 'id' : 'ja'][k]; return typeof v === 'function' ? v(n) : v; };
function countUp() { // every [data-num] runs from 0 to its number
  document.querySelectorAll('[data-num]').forEach((el) => { const to = +el.dataset.num, fm = el.dataset.sh ? moneyS : money, sg = el.dataset.sg || '', d = +el.dataset.d || 0, ms = 1100; el.removeAttribute('data-num'); if (reduced()) { el.textContent = sg + fm(to); return; } const t0 = performance.now() + d; el.textContent = sg + fm(0);
    const f = (t) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3; const m = Math.abs(to) > 20 ? 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(to) * Math.max(e, 0.01))) - 1) : 1; el.textContent = sg + fm(k >= 1 ? to : Math.round(to * e / m) * m); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
const MED = ['#f6c93f', '#c9d2d8', '#d9925a', '#8fa3a8'];
// the president on top of his column: glad, or in tears when last
const bossOn = (i, mood, w, crown) => `<div style="position:relative;width:${w}px;height:${Math.round(w * 0.98)}px">${man({ ...boss(i), ...(crown ? { over: Art._.G(0, -129, 0.62, Art.prop.crown()) } : {}) }, mood, 50, 0, w)}</div>`;
function columns(vals, order) { // order = players from first to last; the last one rises first
  const max = Math.max(1, ...vals), n = order.length, seat = n < 3 ? order : [order[1], order[0], ...order.slice(2)];
  return `<div class="cols">${seat.map((i) => { const k = order.indexOf(i), h = Math.max(34, Math.max(0, vals[i]) / max * 100), d = (n - 1 - k) * 260;
    return `<div class="rcol" style="--c:${pcol(i)};--d:${d}ms"><div class="rnum" data-sh="1" data-num="${vals[i]}" data-d="${d}"></div><div class="rarea"><div class="rin"><div class="rv" style="bottom:calc(${h}% - 13px)"><div>${bossOn(i, k === 0 ? 'joy' : k === n - 1 && n > 2 ? 'cry' : 'glad', 66, k === 0)}</div></div><div class="rbar" style="height:${h}%"><b style="background:${MED[k]}">${k + 1}</b></div></div></div><div class="rname">${esc(S.players[i].name)}</div></div>`; }).join('')}</div>`;
}
function lineChart(H) {
  if (H.length < 2) return ''; const W = 320, h = 104, all = H.flatMap((x) => x.assets), max = Math.max(1, ...all), min = Math.min(0, ...all), X = (i) => 14 + i * (W - 28) / (H.length - 1), Y = (v) => 10 + (1 - (v - min) / (max - min)) * (h - 34);
  const step = H.length < 7 ? 1 : Math.ceil(H.length / 5 / 5) * 5; // long games: only some years get a label and no dots
  let o = [0, 0.5, 1].map((k) => `<path d="M8 ${10 + k * (h - 34)}H${W - 8}" stroke="#dfe6df" stroke-width="1.200"/>`).join('') + H.map((x, i) => (i && i !== H.length - 1 && (i % step || H.length - 1 - i < step * 0.6) ? '' : `<text x="${X(i)}" y="${h - 6}" font-size="11" font-weight="700" fill="#66807a" text-anchor="${i === 0 ? 'start' : i === H.length - 1 ? 'end' : 'middle'}">${i ? rt('yr', x.year) : rt('start')}</text>`)).join('');
  S.players.forEach((_, p) => { const d = H.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.assets[p]).toFixed(1)}`).join(''); o += `<path d="${d}" fill="none" stroke="#fff" stroke-width="6.500" stroke-linejoin="round" stroke-linecap="round"/><path class="ln" pathLength="1" d="${d}" fill="none" stroke="${pcol(p)}" stroke-width="3.800" stroke-linejoin="round" stroke-linecap="round"/>` + (H.length > 16 ? [] : H).map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.assets[p]).toFixed(1)}" r="4" fill="#fff" stroke="${pcol(p)}" stroke-width="2.600"/>`).join(''); });
  return `<div class="sec">${rt('chart')}</div><svg class="lc" viewBox="0 0 ${W} ${h}" width="100%" role="img" aria-label="${rt('chart')}">${o}</svg>`;
}
const partyTop = (title) => `<div class="cut c-fest rtop">${backdrop('fest') || ''}${confetti(26)}${coinRain(14)}<div class="rtitle"><span${title.length > 14 ? ' style="font-size:20px;padding:7px 18px 9px"' : ''}>${esc(title)}</span></div></div>`;
function showSettlement() {
  SND.calm(1); SND.play('settle'); SND.play('cheer', { at: 1.3, v: 0.7 });
  const H = S.history, now = H[H.length - 1], prev = H[H.length - 2] || H[0], order = S.players.map((_, i) => i).sort((a, b) => now.assets[b] - now.assets[a]);
  openModal(`<div class="rs">${partyTop(tx('settleTitle', [now.year]))}${columns(now.assets, order)}<div class="rrows">` + order.map((i, k) => { const p = S.players[i], d = now.assets[i] - prev.assets[i], b = now.best && now.best[i];
    return `<div class="rrow" style="--c:${pcol(i)}"><div class="rl"><b>${esc(p.name)}</b><span class="sub">${tx('vsLast')} <b style="color:var(--${d >= 0 ? 'blue' : 'red'})">${d >= 0 ? '+' : ''}${money(d)}</b></span></div><div class="ri"><span class="sub">${tx('income')}</span><b data-num="${now.income[i]}" data-sg="+" data-d="${500 + k * 160}"></b></div>${now.best ? `<div class="rb">${b ? `${propIcon(b[0], 38)}<span><i>${rt('best')}</i>${esc(propName(b[0]))} <b>+${money(b[1])}</b></span>` : `<span>${rt('none')}</span>`}</div>` : ''}</div>`; }).join('') + `</div>${H.length > 2 ? lineChart(H) : ''}<button class="main" id="mOk" style="width:100%">OK</button></div>`, 'result');
  countUp();
}
function overPanel() {
  const r = E.ranking(S), v = S.players.map((_, i) => r.find((x) => x.i === i).assets);
  return `<div class="panel sheet rs"><h2 style="margin:0;text-align:center;font-size:20px">${tx('overTitle')} ・ <span style="color:var(--red)">${tx('winner', [esc(r[0].name)])}</span></h2><div class="scroll">${columns(v, r.map((x) => x.i))}${lineChart(S.history)}<div class="rrows">${r.map((x) => `<div class="rrow" style="--c:${pcol(x.i)}"><div class="rl"><b>${esc(x.name)}</b><span class="sub">${rt('props', Object.values(S.owners).filter((o) => o === x.i).length)} ・ ${rt('meets', (S.met[x.i] || []).length)}</span></div></div>`).join('')}</div></div><button class="main" id="bNew">${tx('newGame')}</button></div>`;
}
