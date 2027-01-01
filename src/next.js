// ===== Screen for phones: Momotetsu-like commands (card / dice / more), direction pad, message window =====
Object.assign(TX.ja, { cCard: 'カード', cDice: 'サイコロ', cMore: 'その他', cFly: '飛行機に乗る', all: '全体', here: '現在地', left: 'あと', sqs: 'マス', can: 'いけるかな', bk: '戻る', stopHere: 'ここに止まる', bulk: (a) => `まとめ買い ${a}`, fin: '買い物を終える', nextT: 'つぎへ', wait: (n) => `${n} の番です`, nextDest: 'つぎの目的地は…', destIs: (c) => `${c}！`, myInfo: '社長の情報', hist: 'できごと', walkQ: '進む方向を選んでね', canQ: '光っている駅やマスをタップ', myCards: '手持ちカード', cardRule: 'サイコロの前に1枚だけ使えます', used: 'このターンはもう使いました', bought: (n) => `${n}が買い物中…`, rolling: 'サイコロを振っています…', boss: (n) => `${n}社長の番です！`, farL: 'あと', noMoney: 'お金が足りません', legend: 'マスの見方', view: 'この駅の物件' });
Object.assign(TX.id, { cCard: 'Kartu', cDice: 'Dadu', cMore: 'Lainnya', cFly: 'Naik pesawat', all: 'Peta', here: 'Posisi', left: 'Sisa', sqs: 'petak', can: 'Bisa ke mana?', bk: 'Mundur', stopHere: 'Berhenti di sini', bulk: (a) => `Borong ${a}`, fin: 'Selesai belanja', nextT: 'Lanjut', wait: (n) => `Giliran ${n}`, nextDest: 'Tujuan berikutnya…', destIs: (c) => `${c}!`, myInfo: 'Info pemain', hist: 'Kejadian', walkQ: 'Pilih arah jalan', canQ: 'Ketuk petak yang menyala', myCards: 'Kartumu', cardRule: 'Pakai 1 kartu sebelum lempar dadu', used: 'Giliran ini sudah pakai kartu', bought: (n) => `${n} sedang belanja…`, rolling: 'Dadu dilempar…', boss: (n) => `Giliran Bos ${n}!`, farL: 'Sisa', noMoney: 'Uang tidak cukup', legend: 'Arti petak', view: 'Properti di sini' });
const t2 = (k, a) => `<span>${tx(k, a)}</span>`;
function txt(k, a = [], l = L1()) { const v = k.split('.').reduce((o, q) => o && o[q], TX[l]); return typeof v === 'function' ? v(...a) : v; }
const pic = (svg, box = '-60 -98 120 122', w = 120) => { const b = box.split(' ').map(Number); return pimg(svg, b, w, Math.round(w * b[3] / b[2]), '', 'pi'); };
const tuyulPic = (lv) => `<img class="pi tuy" width="110" height="110" alt="" src="${(tuyulPic[lv] = tuyulPic[lv] || TUY.icon(lv).url())}">`;
const vehPic = (v, c) => pic(Art.vehicle(v, c), '-46 -52 92 70');
let talkLock = false;
const I = { // small line icons
  card: '<svg viewBox="0 0 32 32"><rect x="5" y="7" width="15" height="20" rx="3" fill="#f0b52c" transform="rotate(-10 12 17)"/><rect x="12" y="5" width="15" height="20" rx="3" fill="#fff" stroke="#22413c" stroke-width="2.4" transform="rotate(8 19 15)"/><path d="M20 10l1.700 3.400 3.700.5-2.700 2.600.7 3.700-3.400-1.700-3.300 1.700.6-3.700-2.700-2.600 3.700-.5z" fill="#cf4231"/></svg>',
  more: '<svg viewBox="0 0 32 32" fill="#22413c"><rect x="4" y="6" width="24" height="4.500" rx="2.200"/><rect x="4" y="14" width="24" height="4.500" rx="2.200"/><rect x="4" y="22" width="24" height="4.500" rx="2.200"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="#1f6f66" stroke-width="2.300" stroke-linejoin="round"><path d="M3 6l6-2.500 6 2.500 6-2.500v14.500l-6 2.500-6-2.500-6 2.500zM9 3.500v14.500M15 6v14.500"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="#cf4231" stroke-width="2.400" stroke-linecap="round"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.500" fill="#cf4231"/></svg>',
  up: (r) => `<svg viewBox="0 0 24 24" style="transform:rotate(${r}deg)"><path d="M12 4L20.500 14.500H15V20H9V14.500H3.500Z" fill="#cf4231" stroke="#cf4231" stroke-width="1.500" stroke-linejoin="round"/></svg>`,
  die: (n, c = '#fff') => { const p = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; return `<svg viewBox="0 0 40 40"><rect x="3" y="5" width="34" height="33" rx="8" fill="#cfc4b0"/><rect x="3" y="2" width="34" height="33" rx="8" fill="${c}"/>${p.map(([x, y]) => `<circle cx="${20 + x * 9}" cy="${18.5 + y * 9}" r="${n === 1 ? 6 : 3.7}" fill="${n === 1 ? '#cf4231' : '#22413c'}"/>`).join('')}</svg>`; },
};
const nameOf = (i) => S.players[i].name;

// ---------- applying actions ----------
function save() { if (TUT) return; if (ON) keepRoom(); else store.set('game', S); }
const watching = () => !!(ON && ON.started && S && S.phase !== 'over' && !canAct());
const mySeat = () => (ON && ON.order ? ON.order.indexOf(myCid) : S.cur);
const queue = []; // several actions in a row (buy everything); waits for the network
function acts(list) { queue.push(...list); pumpQ(); }
function pumpQ() { if (!queue.length) return; if (busy || (ON && (ON.sending || ON.pumping)) || !canAct()) return setTimeout(pumpQ, 60); const a = queue.shift(); try { E.apply(S, a); } catch (e) { return pumpQ(); } act(a); setTimeout(pumpQ, 40); }
function applyLocal(a) {
  const old = S, pc = S.cur, pp = S.phase, pd = S.dest;
  try { S = E.apply(S, a); } catch (e) { console.warn(e.message); return; }
  save(); canMode = false; pickTo = null; if (mirror) { mirror = null; $('modal').hidden = true; $('modal').classList.remove('mir'); } // whoever acted has closed the sheet we were watching
  const fe = !(ON && (ON.replaying || ON.late > 2)) && !reduced() && cam ? S.news.find((e) => e.p && e.p.fly && e.p.fly.length) : null; if (fe) holdTokens(fe.p.fly); // they stay where they were until the flight begins
  const cut = a.type === 'USE_CARD' ? cutin(a.card, old.players[pc].name, pc) : 0; if (cut) { SND.play('whoosh'); SND.play('card', { at: 0.16, v: 0.7 }); } const land = S.players[pc].pos;
  if (pp !== 'choose' && S.phase === 'choose' && S.dice && S.dice.length) rollFx(cut);
  if (a.type === 'BUY' || a.type === 'UPGRADE') { if (a.type === 'BUY') buyFx(a.prop, pc); burst(land, 'coin', 10); if (E.isMonopoly(S, land)) burst(land, 'star', 18); }
  if (a.type === 'BUY_CARD' || a.type === 'SELL_CARD') cardFx(a.card, pc, a.type === 'SELL_CARD', S.players[pc].cards.length);
  if (['MOVE', 'STOP'].includes(a.type) && S.last) burst(land, { plus: 'coin', minus: 'red', card: 'star', prize: 'star' }[S.last.kind] || '', { plus: 16, minus: 12, card: 10, prize: 14 }[S.last.kind] || 0);
  if (['MOVE', 'STOP'].includes(a.type) && S.last && ['plus', 'minus'].includes(S.last.kind) && S.players[pc].cash !== old.players[pc].cash) { const d = S.players[pc].cash - old.players[pc].cash; cashFx(pc, d > 0 ? 'plus' : 'minus', d); }
  if (['MOVE', 'STOP'].includes(a.type) && S.last && S.last.kind === 'card' && S.last.card) cashFx(pc, 'card', 0, S.last.card);
  S.players.forEach((p, i) => { const d = p.cash - old.players[i].cash; if (d && a.type !== 'BUY' && a.type !== 'BUY_CARD' && !(i === pc && $('cashFx') && !$('cashFx').hidden)) floatText(i, (d > 0 ? '+' : '−') + money(Math.abs(d)).replace('Rp ', ''), d > 0 ? '#2d66c4' : '#cf4231'); });
  if (S.cur !== pc || a.type === 'END_TURN') fxOff('cashFx');
  const q = S.news.map((e) => ({ ...e }));
  if (S.settleSeq > shownSettle) { shownSettle = S.settleSeq; q.push({ k: '_settle' }); }
  if (S.dest !== pd && S.phase !== 'over') q.push({ k: '_dest', city: S.dest });
  if (S.cur !== pc && S.phase !== 'over') { if (q.length || newsQ.length) q.push({ k: '_turn' }); else turnFx(); }
  if (S.phase === 'over' && pp !== 'over') q.push({ k: '_over' });
  q.forEach((e, i) => { e.id = S.seq * 100 + i; }); newsQ.push(...q);
  if (mineOpen && (newsQ.length || S.cur !== pc)) closeMine(); // something happens, or it is my turn: my own sheet makes room
  const air = (a.type === 'FLY' || (a.type === 'HELI' && a.to)) && !(ON && (ON.replaying || ON.late > 2)) ? flight(pc, S.players[pc].pos) : 0; // the helicopter flies over the map with the camera
  if (fe) { busy = fxHold = true; $('act').style.visibility = 'hidden'; render(); const end = () => { fxHold = false; busy = false; $('act').style.visibility = ''; render(); showNews(); }; setTimeout(() => throwOff(fe.p.fly, fe.k, end), cut || 200); return; }
  if (air) { busy = true; const end = () => { if (flying()) return setTimeout(end, 60); busy = false; render(); if (cut && newsQ.length) setTimeout(showNews, cut); else showNews(); }; setTimeout(end, 200); render(); return; }
  render();
  if (S.cur !== pc || a.type === 'STEP' || a.type === 'UNDO' || a.type === 'RESTART' || a.type === 'FLY' || a.type === 'HELI' || S.phase === 'landed' || S.phase === 'done') follow(S.players[S.cur].pos, a.type === 'STEP');
  if (a.type === 'TARGET') follow(S.players[a.pl].pos);
  if (cut && newsQ.length) setTimeout(showNews, cut); else showNews();
}

// ---------- moving ----------
let canMode = false, pickTo = null; // "いけるかな": show every square you can finish on; pickTo = the one tapped, waiting for a yes
const myMove = () => S && S.phase === 'choose' && !busy && canAct() && !(ON && ON.sending) && !queue.length;
function mapHints() { if (!S || S.phase !== 'choose') return {}; const path = S.walk && S.walk.path; if (pickTo && S.options[pickTo]) return { path: S.options[pickTo], pick: pickTo, ring: myMove() || watching() ? Object.keys(S.options) : [] }; if (!myMove()) return { path, ring: canMode && watching() ? Object.keys(S.options) : [] }; return { path, ring: canMode ? Object.keys(S.options) : E.stepOptions(S) }; }
function go(id) { if (!myMove()) return; if (E.stepBack(S) === id && !E.stepOptions(S).includes(id)) return act({ type: 'UNDO' }); if (E.stepOptions(S).includes(id)) act({ type: 'STEP', to: id }); }
function jump(to) { // walk there by itself
  if (S.walk.path.length > 1) { acts([{ type: 'RESTART' }]); return setTimeout(function w() { if (queue.length || (ON && ON.sending) || busy) return setTimeout(w, 60); jump(to); }, 60); }
  const path = S.options[to]; if (!path) return; canMode = false; pickTo = null; busy = true; let i = 0;
  const step = () => { anim = { pi: S.cur, pos: path[i] }; renderMap(); follow(path[i], true); const a = wpos(path[Math.max(0, i - 1)]), b = wpos(path[i]), ms = reduced() ? 0 : i ? stepMs(...a, ...b) + 12 : 20; if (++i < path.length) setTimeout(step, ms); else setTimeout(() => { anim = null; busy = false; act({ type: 'MOVE', to }); }, ms); };
  step(); renderAct();
}
function dirMap() { // direction -> neighbour square, choosing the best overall fit
  const here = S.players[S.cur].pos, p = wpos(here), back = E.stepBack(S), fw = E.stepOptions(S), ids = [...new Set([...fw, ...(back ? [back] : [])])], ang = ids.length > 4 ? [-90, 0, 90, 180, -135, -45, 45, 135] : [-90, 0, 90, 180];
  const cost = ids.map((id) => { const q = wpos(id), a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; return ang.map((d) => { const x = Math.abs(((a - d) % 360 + 540) % 360 - 180); return x * x; }); });
  let best = [], bc = 1e18; const used = []; const rec = (i, c) => { if (c >= bc) return; if (i === ids.length) { bc = c; best = used.slice(); return; } for (let d = 0; d < ang.length; d++) if (used[d] === undefined) { used[d] = ids[i]; rec(i + 1, c + cost[i][d]); used[d] = undefined; } };
  rec(0, 0); return { m: best, back: back && !fw.includes(back) ? back : null };
}
function choosePick(id) { pickTo = id; uiSend({ k: 'pick', id }); fitPick(); renderAct(); redraw(); }
function fitPick() { fitAllOf(S.options[pickTo]); }
function fitAllOf(ids) { // everything inside the free part of the screen, with room for the rings
  const ps = ids.map(wpos), xs = ps.map((q) => q[0]), ys = ps.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z = Math.max(zMin(), Math.min(1.1, (view.w - 96) / Math.max(1, x1 - x0), (view.h - view.top - view.bottom - 120) / Math.max(1, y1 - y0)));
  moveCam({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + offY() / z, z });
}
function onTap(x, y) {
  if (!S) return; if (myMove() && canMode) { let best = null, bd = 27; for (const k in S.options) { const p = wpos(k), q = toScreen(p[0], p[1]), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = k; } } if (best) return choosePick(best); }
  const id = nodeAt(x, y); if (!id) return;
  if (myMove()) { if (canMode) { if (S.options[id]) return choosePick(id); } else if (E.stepOptions(S).includes(id) || E.stepBack(S) === id) return go(id); }
  if (E.CITY[id] && !TUT) openView('st:' + id); else if (E.isShop(S, id) && !TUT) openView('sh:' + id); else if (!TUT && (E.isRedX(S, id) || ['heli', 'airport', 'event', 'prize'].includes(E.sqType(S, id)))) openView('sq:' + id);
}
document.addEventListener('keydown', (e) => {
  if (!S || $('game').hidden || !$('setup').hidden || /INPUT|SELECT/.test(document.activeElement.tagName)) return; const k = e.key;
  if (!$('modal').hidden) { if (['Enter', ' ', 'Escape'].includes(k) && /talk|change/.test($('modal').className)) { e.preventDefault(); talkNext(); } else if (k === 'Escape' && $('mOk') && !mirror) closeModal(); return; }
  const d = { ArrowUp: 'u', ArrowRight: 'r', ArrowDown: 'd', ArrowLeft: 'l' }[k]; if (d) { const b = document.querySelector('.dirs .' + d); if (b) { e.preventDefault(); if (!b.disabled) b.click(); } }
  if ((k === 'Enter' || k === ' ') && document.activeElement.tagName !== 'BUTTON') { const b = document.querySelector('#act button.main'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  if (k === 'Backspace' || k === 'Escape') { const b = $('bBack') || $('bCancel'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
});

// ---------- bottom panel ----------
const stripTags = (h) => h.replace(/<[^>]*>/g, '');
function posName(pos, l) { const n = E.board(S).nodes[pos]; const T = TX[l || lang]; return n.type === 'city' ? cityName(pos, l) : n.type === 'heli' ? ((l || lang) === 'id' ? `Helipad ${cityName(n.near, l)}` : `${cityName(n.near, l)}のヘリポート`) : n.type === 'airport' ? ((l || lang) === 'id' ? `Bandara ${cityName(n.near, l)}` : `${cityName(n.near, l)}空港`) : T.near(cityName(n.near, l)); }
const say = (h, r = '', c) => `<div class="panel say" style="--c:${c || pcol(S.cur)}"><span class="dot"></span><span>${h}</span>${r ? `<span class="r">${r}</span>` : ''}</div>`;
const cardPic = (k, w, h = Math.round(w * 1.25)) => pimg(Art.card[k](), [-40, -50, 80, 100], w, h, 'display:block', 'cpic');
const cIcon = (k) => `<span class="cic g-${CARD_GROUP[k]}">${cardPic(k, 44, 55)}</span>`;
function cardItem(k, btn) { return `<div class="item"><span class="ic" style="width:auto">${cIcon(k)}</span><b>${esc(cardName(k))}</b><span class="sub">${cardDesc(k)}</span>${btn}</div>`; }
const cityHead = (id, sub) => { const g = E.MEET_AT[id], K = g !== undefined && !S.noMeet ? E.PEOPLE[g].lk : null; // the town as a small landscape: backdrop, its picture, its people
  return `<div class="hd town">${placeBg(placeKind(id))}${clouds('day')}${ssp(id, 21, 3, 128)}${K ? SOFT.folk(K, id.length % 2, 46, 43.5, 6, '', '', 'hai') : S.players[S.cur].pos === id && S.phase === 'landed' ? vsp(S.cur, 42, 4, 62) : ''}<div class="nm"><h2>${esc(cityName(id))}</h2><div class="sub">${sub}</div></div></div>`; };
const cityFeat = (id) => { const s = STATION[id]; return esc(lang === 'id' ? FEAT_ID[id] : s.feat); };
function propRow(id, btn) { const pr = E.PROP[id], o = E.owner(S, id), mono = E.isMonopoly(S, pr.city), lv = E.level(S, id), m = E.propMult(S, pr) / (mono ? 2 : 1) / (1 + 1.5 * lv), p = S.players[S.cur], pay = E.buyPrice(S, id), here = S.phase === 'landed' && S.players[S.cur].pos === pr.city && btn !== undefined;
  const up = here && S.adult && o === S.cur && lv < E.UP_MAX && !((S.last && S.last.up) || []).includes(id) ? `<button data-up="${id}" ${p.cash < pr.price ? 'disabled' : ''}>${tx('up')}<small>${money(pr.price)}</small></button>` : '';
  return `<div class="item ${o >= 0 ? 'own' : ''}" style="${o >= 0 ? `--c:${pcol(o)}` : ''}"><span class="ic pic">${propPic(id, lv)}</span><b>${both(pr.ja, pr.idn)}${farmTag(id)}${lv ? ` <span style="color:var(--gold2)">${'★'.repeat(lv)}</span>` : ''}</b><span class="sub">${here && pay !== pr.price && o < 0 ? `<s>${money(pr.price)}</s> <b style="color:var(--red)">${money(pay)}</b>` : money(E.propValue(S, id))} ・ ${tx('yield', [pr.rate * (1 + 1.5 * lv)])}${m !== 1 ? ` ・ <b style="color:var(--red)">${tx('boost', [m])}</b>` : ''}${here && o < 0 && pr.farm ? `<br><span class="fsafe">${tx('farmSafe')}</span>` : ''}</span>${up || (o >= 0 ? `<span class="end" style="color:${pcol(o)}">${esc(nameOf(o))}</span>` : btn || '<span class="end sub">—</span>')}</div>`; }
let hitSeq = '';
function renderAct() {
  const p = S.players[S.cur], el = $('act'), on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => (b.onclick = () => fn(b.dataset))), B = E.board(S), mine = canAct(), lock = ON && ON.sending;
  const net = ON ? `🌐 <b>${esc(ON.code)}</b>${ON.conn ? '' : `<br><b style="color:var(--red)">${tx('offline')}</b>`}` : '';
  el.className = ''; $('game').classList.toggle('can', canMode && S.phase === 'choose');
  if (S.phase === 'over') {
    if (ON) { store.set('online', null); store.set('room', null); } // a finished room needs no way back
    el.innerHTML = overPanel(); countUp();
    $('bNew').onclick = () => { if (ON) return leaveRoom(); $('setup').hidden = false; $('game').hidden = true; S = null; renderSetup(); }; return;
  }
  const watch = !mine && ['landed', 'target', 'fly', 'heli', 'pickN', 'sell'].includes(S.phase);
  $('game').classList.toggle('watching', watching());
  const wbar = (sub) => `<div class="panel say wbar"><span class="wt"><b>👀 ${tx('watchT', [p.name])}</b><small>${sub || net.replace('<br>', ' ')}</small></span><button id="bMine">${I.card}${tx('mineB')}</button></div>`, bar = watching() ? (S.phase === 'sell' ? wbar('').replace(tx('watchT', [p.name]), tx('watchT', [nameOf(E.actor(S))])) : wbar('')) : '', barOn = () => { if ($('bMine')) $('bMine').onclick = openMine; };
  if (!mine && !watch) { // someone else is moving: their map and steps are shown live
    const what = S.phase === 'choose' && S.walk ? `${tx('left')} <b style="font-size:20px;color:var(--red)">${S.walk.left}</b> ${tx('sqs')}` : net;
    el.className = ''; el.innerHTML = watching() ? wbar(S.phase === 'choose' && pickTo && S.options[pickTo] ? tx('looks', [stripTags(posName(pickTo))]) : what) : say(tx('waitTurn', [p.name]), what); barOn(); return;
  }
  el.className = watch ? 'mirror' : '';
  if (S.phase === 'sell') { renderSell(el, mine); if (watch) { el.insertAdjacentHTML('afterbegin', bar); barOn(); } else if (lock) el.querySelectorAll('button').forEach((b) => { b.disabled = true; }); return; }
  if (S.phase === 'skipped') {
    const ny = S.log.length && S.log[S.log.length - 1].k === 'skipNyepi';
    el.innerHTML = say(`${ny ? '🕯️' : '🚗'} ${tx('skipped', [ny ? 'nyepi' : 'macet'], true)}`, net) + `<button class="main" id="bPass">${tx('next')}</button>`; $('bPass').onclick = () => act({ type: 'PASS' });
  } else if (S.phase === 'done') {
    el.innerHTML = say(tx('wait', [p.name]), net) + `<button class="main" id="bNext">${tx('doneT')} ▶</button>`; $('bNext').onclick = () => act({ type: 'NEXT' });
  } else if (S.phase === 'heli' || S.phase === 'fly') {
    const dd = E.distances(B, S.dest), list = (S.phase === 'heli' ? S.heliTo : E.heliports(S).filter((c) => c !== p.pos)).slice().sort((a, b) => dd[a] - dd[b]), t = S.phase === 'heli' ? 'HELI' : 'FLY';
    el.innerHTML = `<div class="panel sheet"><div class="hd">${pic(Art.heli(pcol(S.cur)), '-46 -40 96 66')}<div><h2 style="font-size:18px">${tx(t === 'HELI' ? 'heliTitle' : 'flyTitle')}</h2><div class="sub">${t === 'HELI' ? tx('heliSub') : ''}</div></div></div><div class="scroll opts">` + list.map((c) => `<button data-fly="${c}" class="flyb">${E.CITY[c] ? pic(Art.station(c), '-60 -98 120 122', 50) : ''}<b>${esc(posName(c))}</b><span class="r" style="font-weight:900;color:${dd[c] < dd[p.pos] ? 'var(--blue)' : 'var(--mute)'}">${tx('flyDist', [dd[c]])}</span></button>`).join('') + `</div>${t === 'HELI' ? `<button id="bStay">${tx('stay')} <span class="sub">（${tx('flyDist', [dd[p.pos]])}）</span></button>` : `<button id="bCancel">${tx('cancel')}</button>`}</div>`;
    on('[data-fly]', (d) => act({ type: t, to: d.fly })); if ($('bStay')) $('bStay').onclick = () => act({ type: 'HELI', to: null });
  } else if (S.phase === 'pickN') {
    el.innerHTML = `<div class="panel sheet"><b>📱 ${tx('pickN')}</b><div class="nums">` + [1, 2, 3, 4, 5, 6].map((n) => `<button data-n="${n}">${n}${E.reachable(B, p.pos, n, S.dest)[S.dest] ? '⭐' : ''}</button>`).join('') + `</div><button id="bCancel">${tx('cancel')}</button></div>`;
    on('[data-n]', (d) => act({ type: 'PICKN', n: +d.n }));
  } else if (S.phase === 'target') {
    el.innerHTML = `<div class="panel sheet"><div style="display:flex;gap:10px;align-items:center;font-weight:800">${cIcon(S.pending)}<span>${tx('targetTitle', [cardName(S.pending)])}</span></div><div class="opts">` + S.players.map((q, i) => i === S.cur ? '' : `<button data-pl="${i}" ${E.targetOk(S, S.pending, i) ? '' : 'disabled'}><span style="width:14px;height:14px;border-radius:50%;background:${pcol(i)}"></span><b>${esc(q.name)}</b><span class="r">${esc(posName(q.pos))}<br>${money(q.cash)}</span></button>`).join('') + `</div><button id="bCancel">${tx('cancel')}</button></div>`;
    on('[data-pl]', (d) => act({ type: 'TARGET', pl: +d.pl }));
  } else if (S.phase === 'start') {
    el.innerHTML = (p.cash < 0 ? `<div class="panel dtip">${tx('debtTip')}</div>` : '') + (p.slow ? `<div class="panel dtip snl">🐌 ${tx('slowNow', [p.slow])}</div>` : '') + say(tx('wait', [p.name]), net) +
      `<div class="cmd"><button id="bCards">${I.card}${t2('cCard')}<span class="badge">${p.cards.length}</span></button><button class="main" id="bRoll">${I.die(5)}${t2('cDice')}</button><button id="bMore">${I.more}${t2('cMore')}</button></div>`;
    $('bRoll').onclick = () => act({ type: 'ROLL' }); $('bCards').onclick = () => openCards();
  } else if (S.phase === 'choose') {
    if (busy) { el.innerHTML = say(S.dice.length ? tx('rolling') : '…', net); return; }
    if (E.mustStop(S)) {
      const c = B.nodes[p.pos].type === 'city';
      el.innerHTML = say(`${tx('stopQ', [stripTags(c ? cityName(p.pos) : txt('sq.' + B.nodes[p.pos].type))])}${p.pos === S.dest ? ' ⭐' : ''}`, net) + `<div class="cmd" style="grid-template-columns:1fr 1.7fr"><button id="bBack">${t2('bk')}</button><button class="main" id="bStop">${t2('stopHere')}</button></div>`;
      $('bStop').onclick = () => act({ type: 'STOP' });
    } else if (canMode && pickTo && S.options[pickTo]) { // tapped a square: say what it is, then go or not
      const c = B.nodes[pickTo].type === 'city', ty = E.sqType(S, pickTo), d = E.distances(B, S.dest)[pickTo];
      el.innerHTML = `<div class="panel pickb"><div class="pkp">${c ? pimg(Art.station(pickTo), [-62, -88, 124, 112], 92, 83) : sqBig(E.isRedX(S, pickTo) ? 'redx' : ty)}</div><div class="pkt"><b>${esc(stripTags(posName(pickTo)))}</b><span class="sub">${c ? esc(stripTags(cityFeat(pickTo))) : esc(txt('sq.' + ty))}</span><span class="sub">${pickTo === S.dest ? `<b style="color:var(--red)">⭐ ${tx('dest')} +${money(S.destBonus)}</b>` : `${tx('farL')} ${d} ${tx('sqs')}`}</span></div>${c || E.isRedX(S, pickTo) || ['heli', 'airport', 'event', 'prize', 'shop'].includes(ty) ? `<button id="bInfo">${tx(c ? 'infoSt' : 'infoSq')}</button>` : ''}</div><div class="cmd" style="grid-template-columns:1fr 1.7fr"><button id="bNo">${tx('cancel')}</button><button class="main" id="bGoTo">${tx('goThere')}</button></div>`;
      $('bNo').onclick = () => { pickTo = null; uiSend({ k: 'can', on: true }); fitOptions(); renderAct(); redraw(); }; $('bGoTo').onclick = () => jump(pickTo); if ($('bInfo')) $('bInfo').onclick = () => openView((c ? 'st:' : ty === 'shop' ? 'sh:' : 'sq:') + pickTo);
    } else {
      const D = dirMap(), names = ['u', 'r', 'd', 'l', ...(D.m.length > 4 ? ['ul', 'ur', 'dr', 'dl'] : [])], rot = [0, 90, 180, 270, -45, 45, 135, 225];
      const hit = !!S.options[S.dest]; if (hit && hitSeq !== S.cur + '-' + S.monthsPlayed) { hitSeq = S.cur + '-' + S.monthsPlayed; SND.play('quiz', { r: 1.2 }); }
      el.innerHTML = (hit ? `<button id="bGoal" class="goalb"><i>⭐</i><span>${tx('goGoal')}</span><b>${tx('goW')} ▶</b></button>` : '') + (hit ? '' : say(canMode ? tx('canQ') : tx('walkQ'), net)) + `<div class="pad"><div class="left"><span>${esc(txt('left'))}</span><b>${S.walk.left}</b><span>${esc(txt('sqs'))}</span></div><div class="dirs">` + names.map((n, i) => (i > 3 && !D.m[i] ? '' : `<button class="${n} ${D.m[i] && D.m[i] === D.back ? 'back' : ''} ${D.m[i] === S.dest ? 'goal' : ''}" data-go="${D.m[i] || ''}" ${D.m[i] ? '' : 'disabled'} aria-label="${n}">${I.up(rot[i])}</button>`)).join('') + `<div class="mid">${padVeh()}</div></div><div class="padr"><button id="bCan" aria-pressed="${canMode}">${t2('can')}</button><button id="bBack" ${E.stepBack(S) ? '' : 'disabled'}>${t2('bk')}</button></div></div>`;
      if ($('bGoal')) $('bGoal').onclick = () => { canMode = true; choosePick(S.dest); };
      on('[data-go]', (d) => d.go && go(d.go)); $('bCan').onclick = () => { canMode = !canMode; pickTo = null; uiSend({ k: 'can', on: canMode }); if (canMode) fitOptions(); else follow(p.pos); renderAct(); redraw(); };
    }
    if ($('bBack')) $('bBack').onclick = () => act({ type: 'UNDO' });
  } else { // landed
    const last = S.last || {}, n = B.nodes[p.pos];
    if (n.type === 'city') {
      const ids = E.PROPS[p.pos].map((_, i) => p.pos + ':' + i), free = ids.filter((id) => E.owner(S, id) < 0), sum = free.reduce((s, id) => s + E.PROP[id].price, 0), mono = E.isMonopoly(S, p.pos);
      el.innerHTML = `<div class="panel sheet">${cityHead(p.pos, mono ? `<b style="color:var(--red)">🏆 ${tx('mono')}</b>` : cityFeat(p.pos))}<div class="scroll">` + ids.map((id) => propRow(id, `<button data-buy="${id}" ${E.buyPrice(S, id) > p.cash ? 'disabled' : ''}>${t2('buy')}</button>`)).join('') + shopHtml(p) + `</div><div class="foot">${free.length > 1 && sum <= p.cash && !p.disc ? `<button id="bBulk">${t2('bulk', [money(sum)])}</button>` : ''}<button class="main" id="bEnd">${free.length && free.some((id) => E.buyPrice(S, id) <= p.cash) ? t2('fin') : t2('endTurn')}</button></div></div>`;
      if ($('bBulk')) $('bBulk').onclick = () => acts(free.map((id) => ({ type: 'BUY', prop: id })));
    } else if (E.isShop(S, p.pos)) {
      el.innerHTML = `<div class="panel sheet">${shopFront()}<div class="scroll">${shopHtml(p)}</div><div class="foot"><button class="main" id="bEnd">${tx('fin')}</button></div></div>`; newCard = -1;
    } else {
      let m = '';
      if (last.kind === 'plus') m = `<span style="color:var(--blue)">${tx('landed.plus', [money(last.amt)])}</span>`; if (last.kind === 'minus') m = `<span style="color:var(--red)">${tx('landed.minus', [money(-last.amt)])}</span>`;
      if (last.kind === 'card') m = last.card ? `<div class="gotc">${cIcon(last.card)}<div>${tx('landed.card', [cardName(last.card)])}<div class="sub">${cardDesc(last.card)}</div></div></div>` : tx('sq.card');
      if (last.kind === 'airport') m = last.card ? `<div class="gotc">${cIcon(last.card)}<div>${tx('landed.card', [cardName(last.card)])}<div class="sub">${cardDesc(last.card)}</div></div></div>` : '✈️ ' + esc(posName(p.pos)); if (last.kind === 'prize') m = esc(PRZ[L1()][last.v]); if (last.kind === 'heli') m = '🚁 ' + esc(posName(p.pos));
      if (last.kind === 'event') { m = `${tx('landed.event')} <b style="color:var(--${last.amt >= 0 ? 'blue' : 'red'})">${last.amt >= 0 ? '+' : ''}${money(last.amt)}</b>`; }
      el.innerHTML = say(m || esc(posName(p.pos)), net, last.x ? SQ.redx : SQ[n.type]) + `<button class="main" id="bEnd">${tx('endTurn')}</button>`;
    }
    on('[data-buy]', (d) => act({ type: 'BUY', prop: d.buy })); on('[data-up]', (d) => act({ type: 'UPGRADE', prop: d.up })); on('[data-bc]', (d) => askCard(d.bc, false)); on('[data-sc]', (d) => askCard(d.sc, true)); $('bEnd').onclick = () => { if (!queue.length) act({ type: 'END_TURN' }); };
  }
  if ($('bCancel')) $('bCancel').onclick = () => act({ type: 'CANCEL' });
  if ($('bMore')) $('bMore').onclick = openMenu;
  if (watch) { el.insertAdjacentHTML('afterbegin', bar); barOn(); return; }
  if (lock) el.querySelectorAll('button').forEach((b) => { if (!['bMore'].includes(b.id)) b.disabled = true; });
}
const padVeh = () => { const t = tokens[S.cur], N = world().B.nodes[S.players[S.cur].pos], k = N.air ? 'plane' : world().seaN.has(S.players[S.cur].pos) ? 'ship' : pveh(S.cur), v = Art.view(k, k === pveh(S.cur) ? 'r' : 'r', pcol(S.cur)); return pimg(v[0], v.slice(1), 120, Math.round(120 * v[4] / v[3]), '', 'pi'); };
let newCard = -1; // the slot that has just been filled: it pops
const handSlots = (p) => `<div class="slots" aria-label="${esc(txt('handN', [p.cards.length, E.HAND_MAX]))}"><b>${esc(txt('handN', [p.cards.length, E.HAND_MAX]))}</b>${Array.from({ length: E.HAND_MAX }, (_, i) => `<i class="${p.cards[i] ? 'g-' + CARD_GROUP[p.cards[i]] : 'no'} ${i === newCard ? 'new' : ''}">${p.cards[i] ? cardPic(p.cards[i], 26, 33) : ''}</i>`).join('')}</div>`;
function shopHtml(p) {
  if (!E.isShop(S, p.pos)) return ''; const full = p.cards.length >= E.HAND_MAX;
  return handSlots(p) + E.shopCards(S, p.pos).map((k) => { const pr = E.cardPrice(S, k), n = p.cards.filter((x) => x === k).length, no = pr > p.cash || full;
    return `<div class="item shopi"><span class="ic" style="width:auto">${cIcon(k)}${n ? `<em>×${n}</em>` : ''}</span><b>${esc(cardName(k))}</b><span class="sub">${cardDesc(k)}</span><button data-bc="${k}" ${no ? 'disabled' : ''}><small>${money(pr)}</small>${full ? tx('handFull') : pr > p.cash ? tx('noCash') : t2('buy')}</button></div>`; }).join('') +
    (p.cards.length ? `<div class="sec">${tx('shopSell')}</div>` + p.cards.map((k) => `<div class="item shopi"><span class="ic" style="width:auto">${cIcon(k)}</span><b>${esc(cardName(k))}</b><span class="sub">${cardDesc(k)}</span><button data-sc="${k}"><small>+${money(E.cardPrice(S, k) / 2)}</small>${tx('sellW')}</button></div>`).join('') : '');
}
function shopSheet(id) { // a card shop seen from far away: only looking
  const d = E.distances(E.board(S), id)[S.players[S.cur].pos], p = S.players[S.cur];
  return `<div class="sheet" style="padding:0;max-height:none">${shopFront(`${esc(posName(id))} ・ ${tx('farL')} ${d} ${tx('sqs')}`)}<p class="sub" style="margin:8px 2px">${tx('shopLook')}</p><div class="list">${E.shopCards(S, id).map((k) => { const n = p.cards.filter((c) => c === k).length; return `<div class="item shopi"><span class="ic" style="width:auto">${cIcon(k)}${n ? `<em>×${n}</em>` : ''}</span><b>${esc(cardName(k))}</b><span class="sub">${cardDesc(k)}</span><span class="end"><b>${money(E.cardPrice(S, k))}</b></span></div>`; }).join('')}</div></div>${okBtn()}`;
}
function squareSheet(id) { // what a special square does
  const red = E.isRedX(S, id), ty = red ? 'redx' : E.sqType(S, id), d = E.distances(E.board(S), S.dest)[id];
  return `<div class="hd sqs">${ty === 'heli' ? pic(Art.heli(pcol(S.cur)), '-46 -40 96 66', 92) : sqBig(ty)}<div><h2 style="margin:0">${esc(txt(red ? 'redT' : 'sq.' + ty))}</h2><div class="sub">${esc(stripTags(posName(id)))}<br>${tx('dest')} ⭐ ${tx('farL')} ${d} ${tx('sqs')}</div></div></div><p style="margin:12px 2px 4px;font-weight:700;line-height:1.7">${red ? tx('redInfo', [nameOf(S.cur), E.redLeft(S, id)]) : tx('sqInfo.' + ty)}</p>${okBtn()}`;
}
function askSheet(x) { // "buy this card?" — nothing happens before the yes
  const sell = x[0] === 's', k = x.slice(1), p = S.players[S.cur], pr = sell ? E.cardPrice(S, k) / 2 : E.cardPrice(S, k), after = p.cash + (sell ? pr : -pr), n = p.cards.length;
  return `<div class="askc"><div class="askp g-${CARD_GROUP[k]}">${cardPic(k, 104, 130)}</div><h2>${esc(cardName(k))}</h2><p class="sub">${cardDesc(k)}</p><div class="askr"><span>${tx(sell ? 'sellFor' : 'priceL')}</span><b>${money(pr)}</b></div><div class="askr"><span>${tx('cashL')}</span><b>${money(p.cash)} → <u>${money(after)}</u></b></div><div class="askr"><span>${tx('handL')}</span><b>${n} → <u>${n + (sell ? -1 : 1)}</u> / ${E.HAND_MAX}</b></div><div class="cmd" style="grid-template-columns:1fr 1.7fr;margin-top:12px"><button id="aNo">${tx('cancel')}</button><button class="main" id="aYes">${tx(sell ? 'sellYes' : 'buyYes')}</button></div></div>`;
}
function askCard(k, sell) {
  if (!canAct() || S.phase !== 'landed') return; const n = S.players[S.cur].cards.length; openView('ask:' + (sell ? 's' : 'b') + k);
  $('aNo').onclick = closeModal; $('aYes').onclick = () => { closeModal(); newCard = sell ? -1 : n; act({ type: sell ? 'SELL_CARD' : 'BUY_CARD', card: k }); };
}
function fitOptions() { if (!S || !S.options) return; fitAllOf([S.players[S.cur].pos, ...Object.keys(S.options)]); } // every square you can reach is on the screen

// ---------- top panel ----------
const STATION = Object.fromEntries(NUSA_MAP.stations.map((s) => [s.id, s]));
function renderSide() {
  const rainy = E.isRainy(S.month), n = S.players.length;
  $('when').innerHTML = `<b>${S.month}${lang === 'id' ? '<span> bln</span>' : '月'}</b><span>${lang === 'id' ? `Tahun ${S.year}/${S.years}` : `${S.year}年目/${S.years}年`} ${rainy ? '🌧' : '☀'}</span>`;
  flipMonth();
  const left = E.distances(E.board(S), S.dest)[S.players[S.cur].pos];
  $('dest').innerHTML = `${pic(Art.station(S.dest))}<div><div class="lb">${esc(txt('dest'))} ・ <span>${money(S.destBonus)}</span></div><div class="nm">${esc(cityName(S.dest))}</div></div><div class="far">${esc(txt('farL'))}<br><b>${left}</b> ${esc(txt('sqs'))}</div>`;
  $('players').style.gridTemplateColumns = `repeat(${n},1fr)`;
  $('players').innerHTML = S.players.map((p, i) => `<button class="pl ${i === S.cur && S.phase !== 'over' ? 'cur' : ''}" data-pi="${i}" style="--c:${pcol(i)}"><span class="n">${S.tuyul.holder === i ? tuyulPic(S.tuyul.level) : ''}<i>${esc(p.name)}</i>${p.skip ? '🚗' : ''}${p.slow ? `🐌<b class="sn">${p.slow}</b>` : ''}</span><span class="m ${p.cash < 0 ? 'neg' : ''}" style="${n > 3 ? 'font-size:12.5px' : ''}">${n > 3 ? moneyS(p.cash).replace('Rp ', '') : n > 2 ? moneyS(p.cash) : money(p.cash)}</span></button>`).join('');
  $('players').querySelectorAll('[data-pi]').forEach((d) => (d.onclick = () => openView('pl:' + d.dataset.pi)));
  $('zAll').innerHTML = I.map + tx('all'); $('zMe').innerHTML = I.me + tx('here');
}
$('dest').onclick = () => { if (S && !watching()) { follow(S.dest); sendCam(); } };
let wide = 0; // whole-map button: 1) everyone and the destination  2) all of Indonesia  3) back
$('zAll').onclick = () => { if (!cam || cam.z > 0.62) wide = 0; wide = (wide + 1) % 3; if (!wide) return follow(S.players[S.cur].pos);
  if (wide === 1) { const ps = [...S.players.map((p) => p.pos), S.dest].map(wpos), xs = ps.map((q) => q[0]), ys = ps.map((q) => q[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)]; const z = Math.min(view.w / (b[0] - a[0] + 180), (view.h - view.top - view.bottom) / (b[1] - a[1] + 240)); if (z > zMin() * 1.4) return moveCam({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + offY() / Math.min(z, 0.48), z: Math.min(z, 0.48) }); wide = 2; } fitAll(); };
$('mini').onclick = () => { if (watching()) return; wide = 2; fitAll(); sendCam(); };
$('zMe').onclick = () => { wide = 0; follow(S.players[S.cur].pos); sendCam(); };
$('zAll').addEventListener('click', () => sendCam());
function render() {
  document.querySelectorAll('#langs2 button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === lang));
  if (!S || $('game').hidden) return;
  renderMap(); renderAct(); renderSide(); tuneNow(); setTimeout(planEnd, 0);
}
new ResizeObserver(() => { const h = $('act').offsetHeight, t = $('hud').offsetHeight; if (!h) return; document.documentElement.style.setProperty('--dock', h + 'px'); const ch = Math.abs(h - view.bottom) > 30; view.bottom = h; view.top = t; if (ch && S && !busy && S.phase === 'landed') follow(S.players[S.cur].pos, true); redraw(); }).observe($('act'));

// ---------- setup ----------
const okLook = (l) => l && COLS[l.c] && Art.VEH.includes(l.v);
let looks = (store.get('looks') || []).filter(okLook); if (looks.length !== 4 || new Set(looks.map((l) => l.c)).size !== 4) looks = [{ c: 0, v: 'kereta' }, { c: 2, v: 'angkot' }, { c: 1, v: 'bajaj' }, { c: 4, v: 'gerobak' }];
// colour + vehicle picker: a colour someone else has cannot be chosen
function pickLook(cur, taken, cb) {
  let l = { ...cur }, picked = false; const draw = () => { openModal(`<h2>${tx('noPick')}</h2><div class="sec">${tx('color')}</div><div class="swatches">${COLS.map((c, i) => `<button data-c="${i}" style="--c:${c}" aria-pressed="${l.c === i}" ${taken.includes(i) ? 'disabled' : ''}>${taken.includes(i) ? '×' : ''}</button>`).join('')}</div><div class="sec">${tx('vehicle')}</div><div class="vehs">${Art.VEH.map((v) => `<button data-v="${v}" aria-pressed="${l.v === v}">${vehPic(v, COLS[l.c])}${esc(txt('look.' + v))}</button>`).join('')}</div><button class="main" id="mOk" style="width:100%;margin-top:12px">OK</button>`, 'bottom');
    $('modalBody').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { picked = true; l.c = +b.dataset.c; cb({ ...l }); draw(); })); $('modalBody').querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { l.v = b.dataset.v; const typ = { angkot: 2, bajaj: 1 }[l.v]; if (!picked && typ !== undefined && !taken.includes(typ)) l.c = typ; cb({ ...l }); draw(); })); };
  draw();
}
let newOpen = false; $('newBtn').onclick = () => { newOpen = true; renderSetup(); };
const savedGame = () => { const v = store.get('game'); return v && v.v === 10 && v.phase !== 'over' && E.BOARDS[v.map] ? v : null; };
function sure(q, w, y, fn) { openModal(`<h2>${q}</h2><p style="font-weight:700;line-height:1.7;margin:6px 0 4px">${w}</p><div class="cmd" style="grid-template-columns:1fr 1.3fr;margin-top:14px"><button id="mOk">${tx('keepIt')}</button><button class="main" id="sureY">${y}</button></div>`, 'bottom'); $('sureY').onclick = () => { $('modal').hidden = true; fn(); }; }
function renderSetup() {
  if ($('setup') && !$('setup').hidden) { drawSnd(); tuneNow(); }
  if ($('titleArt').dataset.l !== lang) { $('titleArt').dataset.l = lang; $('titleArt').innerHTML = titleScene(); }
  $('lPlayers').innerHTML = tx('players'); $('lNames').innerHTML = tx('names'); $('lYears').innerHTML = lang === 'id' ? 'Tahun' : '年数'; $('lDice').innerHTML = tx('dice');  $('tutBtn').innerHTML = tx('tutBtn'); $('tutNote').innerHTML = tx('tutSkip'); 
  document.querySelectorAll('.lAdult').forEach((x) => (x.innerHTML = tx('adult'))); document.querySelectorAll('.lTuyul').forEach((x) => (x.innerHTML = tx('tuyulL'))); document.querySelectorAll('.tuyulD').forEach((x) => (x.innerHTML = tx('tuyulD'))); document.querySelectorAll('.lArea').forEach((x) => (x.innerHTML = tx('area'))); document.querySelectorAll('.areaD').forEach((x) => (x.innerHTML = tx('areaD'))); document.querySelectorAll('.area').forEach((x) => [...x.options].forEach((o) => (o.text = txt('ar.' + o.value)))); document.querySelectorAll('.adultD').forEach((x) => (x.innerHTML = tx('adultD'))); document.querySelectorAll('.onoff').forEach((x) => { x.options[0].text = txt('on'); x.options[1].text = txt('off'); });
  const n = +$('nPlayers').value, box = $('names'), old = [...box.querySelectorAll('input')].map((i) => (/^(プレイヤー|Pemain )\d$/.test(i.value) ? '' : i.value));
  box.innerHTML = Array.from({ length: n }, (_, i) => `<div class="prow"><button class="lookbtn" data-look="${i}" style="--c:${COLS[looks[i].c]}" aria-label="${esc(txt('vehicle'))}">${vehPic(looks[i].v, COLS[looks[i].c])}</button><input id="name${i}" maxlength="10" value="${esc(old[i] || (lang === 'id' ? 'Pemain ' : 'プレイヤー') + (i + 1))}"></div>`).join('');
  box.querySelectorAll('[data-look]').forEach((b) => (b.onclick = () => { const i = +b.dataset.look; pickLook(looks[i], looks.slice(0, n).filter((_, j) => j !== i).map((x) => x.c), (l) => { looks[i] = l; store.set('looks', looks); renderSetup(); }); }));
  const sv = savedGame(); $('resumeBtn').hidden = !sv; $('startBtn').innerHTML = tx('start'); $('newBtn').hidden = !sv || newOpen; $('newBtn').innerHTML = tx('fresh'); $('newForm').hidden = !!sv && !newOpen;
  if (sv) $('resumeBtn').innerHTML = `${tx('resume')}<small>${tx('resumeS', [sv.players.length, sv.year, sv.month])}</small>`;
  document.querySelectorAll('#langs2 button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === lang)); yearTime(); renderOnlineSetup();
}
// 1 to 100 years, with the time it takes (30 seconds a turn, as the original counts it)
['nYears', 'oYears'].forEach((id) => { const el = $(id); el.innerHTML = Array.from({ length: E.YEARS_MAX }, (_, i) => `<option${i === 1 ? ' selected' : ''}>${i + 1}</option>`).join(''); el.addEventListener('change', yearTime); });
function yearTime() { const t = (n, y) => tx('hm', [n * y * 6]), n = +$('nPlayers').value, a = +$('nYears').value, b = +$('oYears').value; const [x, y] = document.querySelectorAll('.yrT'); x.innerHTML = tx('yrT', [t(n, a)]) + (a > 5 ? '<br>' + tx('yrKeep') : ''); y.innerHTML = tx('yrTo', [t(2, b), t(4, b)]) + (b > 5 ? '<br>' + tx('yrKeepO') : ''); }
$('nPlayers').addEventListener('change', renderSetup); $('tutBtn').addEventListener('click', () => startTutorial());
function begin() { warmVehicles(); $('setup').hidden = true; $('game').hidden = false; cam = null; tokens = []; queue.length = 0; busy = false; anim = null; resize(); render(); requestAnimationFrame(() => { view.top = $('hud').offsetHeight; view.bottom = $('act').offsetHeight; fitAll(); if ($('modal').hidden) setTimeout(() => S && $('modal').hidden && follow(S.players[S.cur].pos), 600); }); }
$('startBtn').addEventListener('click', () => (savedGame() ? sure(tx('freshQ'), tx('freshW'), tx('freshY'), startNew) : startNew()));
function startNew() { newOpen = false;
  S = E.newGame({ map: 'nusantara', names: Array.from({ length: +$('nPlayers').value }, (_, i) => $('name' + i).value.trim() || 'P' + (i + 1)), years: +$('nYears').value, dice: +$('nDice').value, looks: looks.slice(0, +$('nPlayers').value), adult: $('nAdult').value === '1', tuyul: $('nTuyul').value === '1', area: $('nArea').value, seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0 });
  shownSettle = 0; save(); if (S.years > 5) try { navigator.storage.persist().catch(() => {}); } catch (e) { /* old browser */ } begin(); intro();
}
function intro() { newsQ = [{ k: '_dest', city: S.dest, id: 1 }, { k: '_turn', id: 2 }]; if (ON) ON.ctrl = ON.order[0]; setTimeout(showNews, 30); }
$('resumeBtn').addEventListener('click', () => { S = store.get('game'); if (S.r === 2) S.r = 3; /* the same rules, only the years from 6 on go on growing */ shownSettle = S.settleSeq; newsQ = []; begin(); });

// ---------- effects ----------
let turnT = 0;
function turnFx() { SND.play('turn'); fxOff(); const el = $('turnFx'); const c = pcol(S.cur); el.innerHTML = `<div class="tb" style="--c:${c};--d:${Art.sh(c, 0.62)};--l:${Art.sh(c, 1.25)}"><i></i><i></i><i></i><i></i><i></i><span class="tv">${pimg(Art.vehicle(pveh(S.cur), c), [-46, -52, 92, 70], 124, 94, 'display:block')}</span><span class="tw2">${SHOW.html('solo', { boss: S.cur, m: 'go' + (1 + (S.seq + S.cur) % 3) })}</span><b>${ON && canAct() ? tx('yourTurn', [], true) : tx('boss', [nameOf(S.cur)], true)}</b></div>`; el.hidden = false; clearTimeout(turnT); turnT = setTimeout(() => { el.hidden = true; }, reduced() ? 700 : 1330); }

// ---------- windows & messages ----------
// Online, everybody looks at the screen of the player who is acting: that player's taps move the messages on for all.
const ctrlMe = () => !ON || !ON.ctrl || ON.ctrl === myCid;
const uiSend = (u) => { if (ON && ON.started && !ON.replaying && typeof sendUi === 'function') sendUi(u); };
let nowId = 0, autoT = 0, helpT = 0;
function openModal(html, cls = '') { fxOff(); $('modal').className = 'overlay ' + cls; $('act').style.visibility = cls === 'talk' || cls === 'change' ? 'hidden' : ''; $('modalBody').innerHTML = html; $('modalBody').scrollTop = 0; $('modal').hidden = false; }
function closeModal() { mineOpen = false; $('modal').classList.remove('mir'); const was = nowId; nowId = 0; clearTimeout(autoT); clearTimeout(helpT); chgT.forEach(clearTimeout); if (film) { film.stop(); film = null; } talkLock = false; $('modal').hidden = true; if (!$('stage').hidden || was) { SND.hush(); SND.calm(0); } $('stage').hidden = true; $('stage').innerHTML = ''; $('act').style.visibility = ''; if (was && ctrlMe()) uiSend({ k: 'adv', id: was }); if (mirror) { mirror = null; } else if (myView) { myView = null; uiSend({ k: 'view', v: null }); } showNews(); if (ON) pump(); }
function autoClose(ms) { clearTimeout(autoT); autoT = setTimeout(() => { if (nowId && !talkLock) closeModal(); }, ms); }
// sheets the acting player opens are mirrored to the others
let mirDraw = false, myView = null, mirror = null, mineOpen = false, mirAt = 0;
function openMine() { if (!S || !$('modal').hidden) return; mineOpen = true; openModal(playerSheet(mySeat(), true), 'bottom'); }
function closeMine() { mineOpen = false; $('modal').hidden = true; }
const sendCam = () => { if (cam && canAct()) { const c = camTo ? camTo.to : cam; uiSend({ k: 'cam', x: Math.round(c.x), y: Math.round(c.y), z: Math.round(c.z * 1000) / 1000 }); } };
function openView(v) { const [k, x] = v.split(':'), h = k === 'st' ? stationSheet(x) : k === 'pl' ? playerSheet(+x) : k === 'ask' ? askSheet(x) : k === 'sh' ? shopSheet(x) : k === 'sq' ? squareSheet(x) : null; if (!h) return; openModal(h, 'bottom'); if (canAct() && ON) { myView = v; uiSend({ k: 'view', v }); } }
function onUi(u) { // from the acting player
  if (!S || $('game').hidden) return;
  if (u.k === 'adv') { ON.adv = Math.max(ON.adv || 0, u.id); if (nowId && nowId <= ON.adv && !ctrlMe()) { if (talkLock) return; closeModal(); } return; }
  if (canAct() || (u.q || 0) < S.seq - 2) return;
  if (u.k === 'sell') { if (S.phase === 'sell') { sellPick = new Set((u.ids || []).filter((id) => E.PROP[id])); renderAct(); } return; }
  if (u.k === 'cam') return moveCam({ x: u.x, y: u.y, z: Math.min(2.2, u.z) }, 300);
  if (u.k === 'pick') { pickTo = S.phase === 'choose' && S.options[u.id] ? u.id : null; if (pickTo) { canMode = true; fitPick(); } renderAct(); return redraw(); }
  if (u.k === 'can') { pickTo = null; canMode = !!u.on; if (canMode) fitOptions(); else follow(S.players[S.cur].pos); renderAct(); return redraw(); }
  if (u.k === 'view') { if (mirror) { mirror = null; $('modal').hidden = true; $('modal').classList.remove('mir'); } if (u.v && mineOpen) return; if (u.v && $('modal').hidden) { mirDraw = true; if (u.v === 'cards') openCards(true); else openView(u.v); mirDraw = false; mirror = u.v; mirAt = performance.now(); $('modal').classList.add('mir'); $('modalBody').insertAdjacentHTML('afterbegin', `<div class="watch" style="display:inline-block;margin-bottom:8px">${tx('watching', [nameOf(S.cur)])}</div>`); } }
}
// Blue, red, card and "?" squares: nothing is left to choose, so the turn ends by itself after a moment (a tap ends it at once)
let endT = 0, endSeq = -1;
function planEnd() {
  if (!S || TUT || S.phase !== 'landed' || !canAct() || busy || !$('modal').hidden || newsQ.length || queue.length || E.board(S).nodes[S.players[S.cur].pos].type === 'city' || E.isShop(S, S.players[S.cur].pos)) { clearTimeout(endT); endSeq = -1; return; }
  if (endSeq === S.seq) return; endSeq = S.seq; clearTimeout(endT); const ms = !$('cashFx').hidden ? 1900 : 900, b = $('bEnd'); if (b) { b.style.setProperty('--ms', ms + 'ms'); b.classList.add('auto'); }
  const q = S.seq; endT = setTimeout(function f() { if (!S || S.seq !== q || S.phase !== 'landed') return; if (!$('modal').hidden || busy || queue.length || document.hidden || (ON && ON.sending)) { endSeq = -1; return void (endT = setTimeout(planEnd, 400)); } act({ type: 'END_TURN' }); }, ms);
}
const okBtn = () => `<button class="main" id="mOk" style="width:100%;margin-top:12px">${esc(txt('close'))}</button>`;
let talkAt = 0;
function talk(e, picHtml, a, b, sub) {
  talkAt = performance.now(); const has = stage(e), mine = ctrlMe();
  openModal(`${has ? '' : `<div class="pic">${picHtml}</div>`}<div style="flex:1;${has ? 'text-align:center' : ''}"><h2>${a}</h2>${b ? `<p>${b}</p>` : ''}${sub || ''}</div><span class="nx">${mine ? `${tx('nextT')} ▼` : esc(txt('tapWait', [ON && S.players[ON.order.indexOf(ON.ctrl)] ? S.players[ON.order.indexOf(ON.ctrl)].name : '']))}</span>`, 'talk');
  if (has) { $('stage').style.bottom = `calc(${Math.min(window.innerHeight * 0.6, $('modalBody').offsetHeight + 24)}px + env(safe-area-inset-bottom))`; } // the picture sits right on top of the message
  gate(e);
}
// viewers: the message closes when the acting player taps; if it is already gone there, show it briefly
function gate(e) { nowId = e.id || 0; clearTimeout(helpT); if (ctrlMe()) return; if (nowId <= (ON.adv || 0) || ON.late) { e.auto = true; if (!talkLock) autoClose(ON.late > 3 ? 500 : 1400); } else helpT = setTimeout(() => { if (nowId === e.id && ON) { ON.free = e.id; const n = document.querySelector('#modal .nx'); if (n) n.innerHTML = `${tx('nextT')} ▼`; } }, 15000); }
function talkNext() { if (talkLock || performance.now() - talkAt < 260) return; if (!ctrlMe() && !(ON.free && ON.free === nowId)) return; closeModal(); }
function showNews() {
  if (!$('modal').hidden || !S || fxHold) return;
  if (!newsQ.length) { setTimeout(planEnd, 0); if (S.phase === 'done' && canAct() && !busy && !(ON && (ON.sending || ON.replaying))) act({ type: 'NEXT' }); return; } // the tuyul has finished: on to the next player
  if (newsQ[0].k === 'mRed' && newsQ[0].p.sq && !newsQ[0].ran && !reduced() && !(ON && ON.late > 2)) { newsQ[0].ran = 1; fxHold = true; $('act').style.visibility = 'hidden'; startRedRun(newsQ[0].p.from, newsQ[0].p.sq, () => { fxHold = false; $('act').style.visibility = ''; redraw(); showNews(); }); return; }
  { const w = ON && ON.late > 2 ? 0 : fxWait(); if (w > 0) { $('act').style.visibility = 'hidden'; return void setTimeout(() => { $('act').style.visibility = ''; fxOff('cashFx'); showNews(); }, w); } } // first see the amount, then hear the news
  const e = newsQ.shift();
  if (e.k === '_turn') { follow(S.players[S.cur].pos); turnFx(); return showNews(); }
  if (e.k === '_over') { const r = E.ranking(S); return talk(e, '', `🏆 ${esc(txt('champ', [r[0].name]))}`, esc(txt('champSub', [money(r[0].assets)]))); }
  if (e.k === '_settle') { showSettlement(); return gate(e); }
  if (e.k === 'tChange') { nowId = e.id; e.auto = !ctrlMe() && (e.id <= (ON.adv || 0)); showChange(e); if (!ctrlMe() && !e.auto) gate(e); return; }
  if (e.k === '_dest') { follow(e.city, 0, window.innerWidth < 900 ? view.h * 0.12 : 0); return talk(e, '', `<span style="font-size:14px;color:var(--mute)">${tx('nextDest')}</span><br><span style="font-size:25px;color:var(--red)">${tx('destIs', [cityName(e.city)])}</span>`, `${cityFeat(e.city)}`, `<div class="sub">${tx('destSub', [money(S.destBonus)])}</div>`); }
  const a = TX[L1()].news[e.k](fmtP(e, L1()));
  const at = { arrive: 1, festLand: 1, festMonth: 1, pindah: 1, angin: 1, kopdar: 1, warp: 1, local: 1, rent: 1, kTown: 1 }[e.k] && e.p.city; if (at && wpos(e.p.city)) follow(e.p.city);
  talk(e, a[0] || '📣', esc(a[1]), esc(a[2] || ''), e.k === 'meet' ? giftLine(e) : '');
}
const giftLine = (e) => { const G = E.PEOPLE[e.p.g], q = lang === 'id' ? 1 : 0; return `<div class="gift"><b>🎁 ${G.g.t && !e.p.calm ? tx('charm') : esc(G.gt[q])}</b>${e.p.amt ? `<span>+${money(e.p.amt)}</span>` : ''}${e.p.card ? `<span class="gc">${cardPic(e.p.card, 26, 33)} ${esc(cardName(e.p.card))}</span>` : ''}${e.p.calm ? `<span>${tx('calmed')}</span>` : ''}</div>`; };
// friends book: everyone this player has met
const folkPic = (G) => `<button class="fkb" data-folk="${G.id}" aria-label="${esc(lang === 'id' ? G.idn : G.ja)}">${SHOW.still('p' + G.id, 132, 91, 1.3)}</button>`;
// tap a card: the same picture, large and moving
const folkBig = (G) => { const q = lang === 'id'; return `<h2>${esc(q ? G.idn : G.ja)} <span class="sub">${esc(G.hi)}</span></h2><div class="cut fbig">${SHOW.html('p' + G.id)}</div><p style="margin:10px 2px">${esc(G.f[q ? 1 : 0])}</p><p class="sub" style="margin:0 2px 10px">📍 ${G.at.slice(0, 6).map((c) => esc(cityName(c))).join('・')}</p><button class="main" data-folk="" style="width:100%">${tx('bookT')}</button>`; };
function friendsBook() {
  const me = ON ? Math.max(0, S.players.findIndex((_, i) => ON.order && ON.order[i] === myCid)) : S.cur, met = S.met[me], P = E.PEOPLE.filter((g) => E.RARE[g.id]), got = P.filter((g) => met.includes(g.id)), q = lang === 'id';
  return `<h2>${tx('bookT')} <span class="sub">${esc(S.players[me].name)}・${tx('bookN', [got.length, P.length])}</span></h2><p class="sub" style="margin:0 0 8px">${tx('bookSub')}</p><div class="bookbar"><i style="width:${got.length / P.length * 100}%"></i></div><div class="list">` +
    got.map((G) => `<div class="folk"><div class="fp">${folkPic(G)}</div><div><b>${esc(q ? G.idn : G.ja)}</b><span class="hi">${esc(G.hi)}</span>${THANKS[G.id] ? `<span class="sub">${q ? 'Terima kasih' : 'ありがとう'} = <strong>${esc(THANKS[G.id])}</strong></span>` : ''}<span class="sub">${esc(G.f[q ? 1 : 0])}</span><span class="sub">📍 ${G.at.slice(0, 3).map((c) => esc(cityName(c))).join('・')}</span></div></div>`).join('') + `</div><div class="sec">${tx('bookNo')} (${P.length - got.length})</div><div class="unk">${P.filter((g) => !met.includes(g.id)).map((G) => `<button data-st="${G.at[0]}">？ ${esc(cityName(G.at[0]))}</button>`).join('')}</div>${okBtn()}`;
}
function fmtP(e, l) {
  const p = Object.assign({}, e.p); p._city = e.p.city;
  if (/^meet/.test(e.k) && e.p.g !== undefined) { const G = E.PEOPLE[e.p.g], q = l === 'id' ? 1 : 0; p.hi = G.hi.replace(/[!?]$/, (x) => (q ? x : x === '!' ? '！' : '？')); p.who = q ? G.idn : G.ja; p.fact = G.f[q]; if (e.k === 'meetAgain' && THANKS[G.id]) { p.hi = THANKS[G.id] + (q ? '!' : '！'); p.thx = TX[l].thx(THANKS[G.id]); } }
  if (e.k === 'local') p.text = E.LOCAL[e.p.city][e.p.i][l === 'id' ? 1 : 0];
  if (e.k === 'festMonth') { const f = E.FESTIVALS[e.p.i]; p.fest = l === 'id' ? f.idn : f.ja; }
  if (e.k === 'festLand') { const f = E.FESTIVALS.find((x) => x.city === e.p.city && x.m === e.m); p.fest = f ? (l === 'id' ? f.idn : f.ja) : ''; }
  if (e.k === 'tChange') p.lvTo = e.p.to; if (e.k === 'tBack') p.lvFrom = e.p.from; p.neg = e.p.amt < 0; p.amt0 = e.p.amt;
  if (e.p.dice && e.p.dice.length) { p.sum = e.p.dice.reduce((a, b) => a + b, 0); p.prod = e.p.dice.reduce((a, b) => a * b, 1); p.dstr = e.p.dice.join(e.k === 'nekat' ? ' と ' : '×'); if (l === 'id' && e.k === 'nekat') p.dstr = e.p.dice.join(' & '); }
  if (e.p.path) p.steps = e.p.path.length - 1;
  if (e.p.lost) p.list = e.p.lost.length ? e.p.lost.slice(0, 3).map(([o, id]) => `${nameOf(o)}${l === 'id' ? ': ' : 'の'}${propName(id, l)}`).join(l === 'id' ? ', ' : '、') + (e.p.lost.length > 3 ? (l === 'id' ? ` +${e.p.lost.length - 3}` : ` ほか${e.p.lost.length - 3}件`) : '') : '';
  if (e.k === 'season') p.text = E.SEASONS[e.p.i][l === 'id' ? 'idn' : 'ja'];
  for (const k of e.k === 'tChange' ? ['pl'] : ['pl', 'to']) if (typeof p[k] === 'number') p[k] = nameOf(p[k]);
  if (p.city) p.city = E.CITY[p.city] ? cityName(p.city, l) : posName(p.city, l);
  if (e.k === 'fly') { p.from = posName(e.p.from, l); p.to = posName(e.p.to, l); }
  if (p.prop) p.prop = propName(p.prop, l); if (p.card) p.card = cardName(p.card, l); if (p.ev !== undefined && e.k === 'event') p.ev = E.EVENTS[p.ev][l === 'id' ? 1 : 0];
  if (e.k === 'month') p.text = E.MONTH_EVENTS.find((x) => x.k === p.ev)[l === 'id' ? 'idn' : 'ja'](p.city || '');
  for (const k of ['amt', 'bonus']) if (p[k] !== undefined) p[k] = money(p[k], l); if (p.dice) p.dice = [].concat(p.dice).join('+'); return p;
}
function logLine(e) { const f = (l) => { const fn = TX[l].log[e.k] || TX[l].news[e.k]; if (!fn) return e.k; const r = fn(fmtP(e, l)); return Array.isArray(r) ? r[1] + ' ' + r[2] : r; }; return `<div><span class="sub">${e.y}-${e.m}</span> ${esc(f(L1()))}</div>`; }

// ---------- sheets ----------
function openCards(mir) {
  if (ON && !mir) { myView = 'cards'; uiSend({ k: 'view', v: 'cards' }); }
  const p = S.players[S.cur], ok = !mir && canAct() && S.phase === 'start' && !S.cardUsed;
  openModal(`<h2>${tx('myCards')} <span class="sub">${p.cards.length}/${E.HAND_MAX}</span></h2><p class="sub" style="margin:0 0 8px">${S.cardUsed ? tx('used') : tx('cardRule')}</p><div class="list">` + (p.cards.length ? p.cards.map((k) => cardItem(k, E.CARDS[k].kind === 'passive' ? `<span class="end sub">${tx('passive')}</span>` : `<button data-card="${k}" ${ok && E.cardOk(S, k) ? '' : 'disabled'}>${E.slowBlocks(S, S.cur, k) ? `<small class="slowno">🐌 ${tx('slowNo')}</small>` : t2('use')}</button>`)).join('') : `<span class="sub">${tx('noCards')}</span>`) + `</div>${okBtn()}`, 'bottom');
  $('modalBody').querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => { $('modal').hidden = true; if (myView) { myView = null; uiSend({ k: 'view', v: null }); } act({ type: 'USE_CARD', card: b.dataset.card }); }));
}
function stationSheet(id) {
  const fs = E.FESTIVALS.filter((f) => f.city === id), who = S.players.filter((p) => p.pos === id).map((p) => esc(p.name)).join('・'), d = E.distances(E.board(S), id)[S.players[S.cur].pos];
  return `<div class="sheet" style="padding:0;max-height:none">${cityHead(id, `${cityFeat(id)}${cityFeat(id) ? '<br>' : ''}${id === S.dest ? `<b style="color:var(--red)">⭐ ${tx('dest')}</b> ・ ` : ''}${tx('farL')} ${d} ${tx('sqs')}${E.AIRPORTS.includes(id) ? ` ・ ✈ ${tx('airport')}` : ''}${who ? ` ・ 🚃 ${who}` : ''}`)}${fs.map((f) => `<div class="sub">🎉 ${lang === 'id' ? `Bulan ${f.m}:` : `${f.m}月`} ${both(f.ja, f.idn)}</div>`).join('')}${E.PEOPLE_AT[id] !== undefined ? `<div class="sub">🤝 ${tx('folkHere')}: <b>${esc(lang === 'id' ? E.PEOPLE[E.PEOPLE_AT[id]].idn : E.PEOPLE[E.PEOPLE_AT[id]].ja)}</b></div>` : ''}<div class="list">${E.PROPS[id].map((_, i) => propRow(id + ':' + i)).join('')}</div></div>${okBtn()}`;
}
function playerSheet(i, full) { // cards are only shown to their owner, and to those who watch the owner look at them
  const see = ON ? i === mySeat() || (i === S.cur && !canAct() && !full && mirDraw) : i === S.cur;
  const p = S.players[i], own = Object.keys(S.owners).filter((k) => S.owners[k] === i), by = {}; own.forEach((k) => (by[k.split(':')[0]] = by[k.split(':')[0]] || []).push(k)); if (!watching() || mirDraw) setTimeout(() => follow(p.pos), 0);
  return `<div class="hd" style="margin-bottom:8px">${vehPic(p.v, pcol(i))}<div><h2 style="margin:0">${esc(p.name)}</h2><div class="sub">📍 ${esc(posName(p.pos))}</div></div></div><div class="names" style="margin-bottom:8px"><div class="item" style="display:block"><span class="sub">${lang === 'id' ? 'Uang' : '持ち金'}</span><br><b>${money(p.cash)}</b></div><div class="item" style="display:block"><span class="sub">${tx('assets')}</span><br><b>${money(E.assets(S, i))}</b></div></div>` +
    `<div class="sec">${tx('cards', [p.cards.length])}</div>${full && p.cards.length ? `<div class="list">${p.cards.map((k) => cardItem(k, '')).join('')}</div>` : `<div class="row" style="margin:4px 0">${see ? p.cards.map((k) => `<span title="${esc(cardName(k))}">${cIcon(k)}</span>`).join('') || '—' : p.cards.map(() => '<i class="cback"></i>').join('') + (p.cards.length ? `<span class="sub">${tx('secret')}</span>` : '—')}</div>`}<div class="sec">${tx('props', [own.length])}</div><div class="list">${Object.keys(by).map((c) => `<div class="sec">${esc(cityName(c))}${E.isMonopoly(S, c) ? ' 🏆' : ''}</div>` + by[c].map((k) => propRow(k)).join('')).join('') || '—'}</div>${okBtn()}`;
}
function cardCatalog() { return `<h2>${tx('catCards')}</h2><p class="sub" style="margin:0">${tx('catHint')}</p>` + ['move', 'attack', 'money', ...(S.noTuyul ? [] : ['tuyul'])].map((g) => `<div class="sec">${tx('grp.' + g)}</div><div class="list">` + E.CARD_KEYS.filter((k) => CARD_GROUP[k] === g).map((k) => cardItem(k, `<span class="end sub">${money(E.cardPrice(S, k))}</span>`)).join('') + '</div>').join('') + okBtn(); }
const noIc = (t) => esc(t.replace(/^[^\p{L}\p{N}]+/u, '')); // a title without its leading symbol
function regionGrid(r) { return `<div class="names pg">${E.board(S).cities.filter((c) => STATION[c].region === r).map((c) => { const o = E.PROPS[c].map((_, i) => E.owner(S, c + ':' + i)); return `<button data-st="${c}" class="pgb ${c === S.dest ? 'd' : ''}">${pic(Art.station(c), '-60 -98 120 122', 58)}<span>${esc(cityName(c))}<i class="dots">${o.map((x) => `<i style="background:${x >= 0 ? pcol(x) : '#c9d6d0'}"></i>`).join('')}</i></span></button>`; }).join('')}</div>`; }
function propCatalog() { // regions open one at a time; pictures are drawn when a region is opened
  const B = E.board(S), R = {}, n = B.nodes[S.players[S.cur].pos], here = STATION[n.type === 'city' ? n.id : n.near] || STATION.jakarta; B.cities.forEach((c) => { const q = (R[STATION[c].region] = R[STATION[c].region] || [0, 0, 0]); q[0]++; E.PROPS[c].forEach((_, i) => { q[1]++; if (E.owner(S, c + ':' + i) >= 0) q[2]++; }); });
  return `<h2>${noIc(txt('catProps'))}</h2>` + Object.entries(R).map(([r, q]) => `<details class="reg" data-r="${esc(r)}" ${r === here.region ? 'open' : ''}><summary><b>${esc(lang === 'id' ? REGION_ID[r] : r)}</b><span>${q[2]} / ${q[1]}</span></summary><div>${r === here.region ? regionGrid(r) : ''}</div></details>`).join('') + okBtn();
}
$('modalBody').addEventListener('toggle', (e) => { const d = e.target; if (d.classList && d.classList.contains('reg') && d.open && !d.lastElementChild.firstChild) d.lastElementChild.innerHTML = regionGrid(d.dataset.r); }, true);
const sqMark = (k) => SQ_MARK[k] || '';
const sqBig = (k) => pimg(`<ellipse cx="4" cy="8" rx="19" ry="12" fill="#1f4d3a" opacity=".22"/><path d="M-18 -2v7a18 12 0 0 0 36 0v-7z" fill="${Art.sh(SQ[k], 0.68)}"/><ellipse cx="0" cy="-2" rx="18" ry="12" fill="${SQ[k]}"/><ellipse cx="0" cy="-2.600" rx="13" ry="8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.200"/>${sqMark(k)}`, [-22, -17, 46, 40], 78, 68, 'display:block');
// the front of a card shop: awning, shelves, keeper
const shopFront = (sub) => `<div class="hd town shopf">${placeBg('city')}${spr(Art.goods.warung(), '-40 -58 80 72', 118, 25, 2, 'none')}${SOFT.folk(E.PEOPLE[16].lk, 1, 50, 42, 3, '', '', 'hai')}<div class="nm"><h2>${tx('shop')}</h2><div class="sub">${sub || money(S.players[S.cur].cash)}</div></div></div>`;
const sqPic = (k) => pimg(`<ellipse cx="4" cy="8" rx="19" ry="12" fill="#1f4d3a" opacity=".22"/><path d="M-18 -2v7a18 12 0 0 0 36 0v-7z" fill="${Art.sh(SQ[k], 0.68)}"/><ellipse cx="0" cy="-2" rx="18" ry="12" fill="${SQ[k]}"/><ellipse cx="0" cy="-2.600" rx="13" ry="8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.200"/>${sqMark(k)}`, [-22, -17, 46, 40], 34, 30, 'display:block');
const RULE_PIC = [() => pimg(Art.vehicle('kereta', COLS[0]), [-46, -52, 92, 70], 66, 50), () => pimg(Art.goods.warung(), [-36, -50, 72, 64], 60, 53), () => pimg(Art.prop.bag(), [-32, -46, 64, 56], 58, 51), () => tuyulPic(1), () => pimg(Art.heli(), [-46, -40, 96, 66], 66, 45), () => pimg(Art.prop.cards3(), [-34, -42, 68, 56], 60, 49), () => pimg(Art.goods.rice(), [-36, -50, 72, 64], 58, 51), () => pimg(Art.folk(E.PEOPLE[2].lk, 0), [-46, -142, 92, 152], 36, 60)];
function rulesHtml() { return `<h2>${noIc(txt('rules'))}</h2><div class="rl2">${TX[L1()].rulesBody.map((x, i) => S && S.noTuyul && i === 3 ? '' : `<div><span class="rp">${(RULE_PIC[i] || RULE_PIC[0])()}</span><p>${esc(x)}</p></div>`).join('')}</div><div id="lgd"><div class="sec">${tx('legend')}</div><div class="lgg">${['plus', 'minus', 'card', 'event', 'shop', 'heli', 'airport', 'prize'].map((k) => `<div>${sqPic(k)}<span>${tx('lg.' + k)}</span></div>`).join('')}</div><div style="font-size:14px;margin-top:6px">━ ${tx('isl.land')} ・ ⋯ ${tx('isl.sea')} ・ ☁ ${tx('isl.air')}</div></div>${okBtn()}`; }
function openMenu() {
  const p = S.players[S.cur], mb = (id, art, box, t, sm = '') => `<button id="${id}">${pimg(art, box, 46, Math.round(46 * box[3] / box[2]), 'display:block', 'mpi')}<span>${noIc(t)}${sm ? `<small>${sm}</small>` : ''}</span></button>`, pb = [-34, -44, 68, 58];
  openModal(`<h2>${tx('cMore')}</h2><div class="menu">${mb('mInfo', Art.vehicle(p.v, pcol(S.cur)), [-46, -52, 92, 70], txt('myInfo')) + mb('mProps', Art.goods.warung(), pb, txt('catProps')) + mb('mCards', Art.prop.cards3(), pb, txt('catCards')) + mb('mBook', Art.folk(E.PEOPLE[2].lk, 0), [-46, -142, 92, 92], txt('bookT'), tx('bookN', [S.met[S.cur].filter((g) => E.RARE[g]).length, Object.keys(E.RARE).length])) + mb('mHist', Art.prop.scroll(), pb, txt('hist')) + mb('mRules', Art.goods.books(), pb, txt('rules')) + mb('mNew', Art.train(COLS[0]), [-40, -40, 80, 58], ON ? txt('leave') : txt('newGame')) + (ON || TUT ? '' : mb('mTut', Art.prop.medal(), [-34, -46, 68, 62], txt('tutMenu')))}</div><div class="seg sndrow" style="margin-top:12px">${sndBtns()}</div><div class="seg" id="mLang" style="margin-top:8px"><button data-l="ja">日本語</button><button data-l="id">Bahasa Indonesia</button></div><div class="tests" id="tests" style="margin-top:8px"></div><button id="mTest" style="width:100%;margin-top:4px;min-height:36px;font-size:12.5px">${tx('test')}</button>${okBtn()}`, 'bottom');
  $('mBook').onclick = () => openModal(friendsBook(), 'bottom'); $('mInfo').onclick = () => openModal(playerSheet(S.cur), 'bottom'); $('mCards').onclick = () => openModal(cardCatalog(), 'bottom'); $('mRules').onclick = () => openModal(rulesHtml(), 'bottom'); $('mProps').onclick = () => openModal(propCatalog(), 'bottom');
  $('mHist').onclick = () => openModal(`<h2>${tx('hist')}</h2><div id="log">${S.log.slice(-80).reverse().map(logLine).join('')}</div>${okBtn()}`, 'bottom');
  $('mNew').onclick = () => { openModal(`<h2>${tx('confirmNew')}</h2><div class="foot"><button class="main" id="y">${tx('yes')}</button><button id="mOk">${tx('no')}</button></div>`); $('y').onclick = () => { $('modal').hidden = true; if (ON) return leaveRoom(); $('setup').hidden = false; $('game').hidden = true; renderSetup(); }; };
  if ($('mTut')) $('mTut').onclick = () => startTutorial();
  $('mTest').onclick = () => { $('tests').innerHTML = E.selfTest().map((r) => `<div>${r.ok ? '✅' : '❌'} ${esc(r.name)} <span class="sub">${esc(r.msg)}</span></div>`).join(''); };
  $('mLang').querySelectorAll('button').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.l === lang); b.onclick = () => { setLang(b.dataset.l); openMenu(); }; });
}
function setLang(l) { lang = l; store.set('lang', l); renderSetup(); render(); redraw(); }
$('langs2').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) setLang(b.dataset.l); });
$('modal').addEventListener('click', (e) => {
  if ($('modal').classList.contains('talk') || $('modal').classList.contains('change')) return talkNext();
  if (nowId && !ctrlMe()) return;
  if (mirror && performance.now() - mirAt < 20000) return; // it is the other player's sheet: only they close it
  if (e.target.closest('#mOk') || (e.target.id === 'modal' && $('modal').classList.contains('bottom'))) return closeModal();
  const fk = e.target.closest('[data-folk]'); if (fk) { const G = E.PEOPLE.find((g) => g.id === fk.dataset.folk); openModal(G ? folkBig(G) : friendsBook(), 'bottom'); return; }
  const s = e.target.closest('[data-st]'); if (s) { follow(s.dataset.st); openView('st:' + s.dataset.st); }
});
if (document.fonts) document.fonts.ready.then(redraw);
document.addEventListener('visibilitychange', redraw);
window.__nusaTap = (id) => { const p = wpos(id); onTap(...toScreen(p[0], p[1])); }; // for tests
