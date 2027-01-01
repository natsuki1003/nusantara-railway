// ===== Online play: rooms with a 4-letter code =====
// Everyone runs the same engine. Only actions travel over the network
// ("rolled", "bought property X"...). Each action is stored at a fixed
// index, so all devices apply them in the same order and see the same game.
// Backends: Firebase Realtime Database (real play) or "local" (tests: tabs of one browser).

const NET_CFG = window.NUSA_FIREBASE || null;           // filled in at build time from firebase_config.json
const NET_LOCAL = /[?&]net=local\b/.test(location.search); // test mode: no server, tabs share localStorage
const GAME_V = 14; // rooms only work between devices with the same version
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  // no 0/O/1/I to avoid typos
const akey = (n) => 'n' + String(n).padStart(6, '0');
const myCid = NET_LOCAL || /[?&]as=2\b/.test(location.search) ? // as=2: a second player in the same browser, for tests
   (sessionStorage.nusaCid = sessionStorage.nusaCid || Math.random().toString(36).slice(2, 10)) : (() => { let c = store.get('cid'); if (!c) { c = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); store.set('cid', c); } return c; })();
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

function loadScript(src) {
  return new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ng; document.head.appendChild(s); });
}

// --- Firebase backend ---
async function firebaseNet() {
  const v = '10.12.2';
  if (!window.firebase || !window.firebase.database) {
    const urls = (base) => [base + 'firebase-app-compat.js', base + 'firebase-database-compat.js'];
    try { for (const u of urls(`https://www.gstatic.com/firebasejs/${v}/`)) await loadScript(u); }
    catch (e) { for (const u of urls(`https://cdn.jsdelivr.net/npm/firebase@${v}/`)) await loadScript(u); }
  }
  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(NET_CFG);
  const db = app.database();
  const ref = (p) => db.ref(p);
  return {
    async createRoom(meta) {
      for (let k = 0; k < 20; k++) {
        const code = newCode();
        const r = await ref(`rooms/${code}/meta`).transaction((cur) => (cur === null ? meta : undefined));
        if (r.committed) return code;
      }
      throw new Error('no free code');
    },
    async getMeta(code) { return (await ref(`rooms/${code}/meta`).get()).val(); },
    async getPlayers(code) { return (await ref(`rooms/${code}/players`).get()).val() || {}; },
    async claimSlot(code, slot, me) {
      const r = await ref(`rooms/${code}/players/${slot}`).transaction((cur) => (cur === null || cur.cid === me.cid ? me : undefined));
      return r.committed;
    },
    async freeSlot(code, slot) { await ref(`rooms/${code}/players/${slot}`).remove(); },
    async setMeta(code, patch) { await ref(`rooms/${code}/meta`).update(patch); },
    async push(code, n, rec) {
      const r = await ref(`rooms/${code}/actions/${akey(n)}`).transaction((cur) => (cur === null ? rec : undefined));
      return r.committed;
    },
    ui(code, rec) { ref(`rooms/${code}/actions/u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`).set(rec).catch(() => {}); }, // small "screen" messages next to the moves
    watch(code, h, from) { // from: only the moves from number n on, and the screen messages since then
      const m = ref(`rooms/${code}/meta`), p = ref(`rooms/${code}/players`), all = ref(`rooms/${code}/actions`), c = ref('.info/connected');
      const as = from ? [all.orderByKey().startAt(akey(from.n)).endAt('n~'), all.orderByKey().startAt('u' + (from.t - 6e5).toString(36))] : [all];
      const fm = (s) => h.meta(s.val()), fp = (s) => h.players(s.val() || {}), fa = (s) => (s.key[0] === 'u' ? h.ui(s.val()) : h.action(+s.key.slice(1), s.val())), fc = (s) => h.conn(!!s.val());
      m.on('value', fm); p.on('value', fp); as.forEach((a) => a.on('child_added', fa)); c.on('value', fc);
      return () => { m.off('value', fm); p.off('value', fp); as.forEach((a) => a.off('child_added', fa)); c.off('value', fc); };
    },
  };
}

// --- Local test backend (same rules, kept in localStorage, other tabs hear 'storage' events) ---
function localNet() {
  const K = 'nusa_localnet';
  const load = () => { try { return JSON.parse(localStorage.getItem(K)) || { rooms: {} }; } catch (e) { return { rooms: {} }; } };
  const saveDb = (d) => { localStorage.setItem(K, JSON.stringify(d)); listeners.forEach((f) => f()); };
  const listeners = new Set();
  window.addEventListener('storage', (e) => { if (e.key === K) listeners.forEach((f) => f()); });
  const room = (d, code) => (d.rooms[code] = d.rooms[code] || { players: {}, actions: {} });
  const wait = () => new Promise((r) => setTimeout(r, 30)); // pretend network delay
  return {
    async createRoom(meta) { await wait(); const d = load(); let code; do code = newCode(); while (d.rooms[code]); room(d, code).meta = meta; saveDb(d); return code; },
    async getMeta(code) { await wait(); const r = load().rooms[code]; return r ? r.meta || null : null; },
    async getPlayers(code) { await wait(); const r = load().rooms[code]; return r ? r.players : {}; },
    async claimSlot(code, slot, me) { await wait(); const d = load(), r = room(d, code), cur = r.players[slot]; if (cur && cur.cid !== me.cid) return false; r.players[slot] = me; saveDb(d); return true; },
    async freeSlot(code, slot) { await wait(); const d = load(); delete room(d, code).players[slot]; saveDb(d); },
    async setMeta(code, patch) { await wait(); const d = load(), r = room(d, code); r.meta = Object.assign({}, r.meta, patch); saveDb(d); },
    async push(code, n, rec) { await wait(); const d = load(), r = room(d, code); if (r.actions[akey(n)]) return false; r.actions[akey(n)] = rec; saveDb(d); return true; },
    ui(code, rec) { const d = load(), r = room(d, code); r.actions['u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)] = rec; saveDb(d); },
    watch(code, h, from) {
      const seen = new Set(); let lastM = '', lastP = '';
      const f = () => {
        const r = load().rooms[code] || { players: {}, actions: {} };
        const m = JSON.stringify(r.meta || null), p = JSON.stringify(r.players || {});
        if (m !== lastM) { lastM = m; h.meta(r.meta || null); }
        if (p !== lastP) { lastP = p; h.players(r.players || {}); }
        Object.keys(r.actions || {}).sort().forEach((k) => { if (!seen.has(k)) { seen.add(k); if (from && (k[0] === 'u' ? k < 'u' + (from.t - 6e5).toString(36) : k < akey(from.n))) return; if (k[0] === 'u') h.ui(r.actions[k]); else h.action(+k.slice(1), r.actions[k]); } });
      };
      listeners.add(f); setTimeout(() => { h.conn(true); f(); }, 0);
      return () => listeners.delete(f);
    },
  };
}

let netP = null;
const getNet = () => (netP = netP || (NET_LOCAL ? Promise.resolve(localNet()) : NET_CFG ? firebaseNet() : Promise.reject(new Error('not configured'))));
const netReady = () => NET_LOCAL || !!NET_CFG;

// ---------- Room state on this device ----------
// ON = null when playing on one device.
let ON = null;
function canAct() { return !ON || (S && ON.order && ON.order[E.actor(S)] === myCid); }

function act(a) {
  if (TUT && !tutAllow(a)) return;
  if (!ON) return applyLocal(a);
  if ((!canAct() && !(a.type === 'SELL_AUTO' && S.phase === 'sell')) || ON.sending || !ON.started) return;
  try { E.apply(S, a); } catch (e) { console.warn(e.message); return; } // don't send what the engine would reject
  ON.sending = true; renderAct(); lockIfNotMine();
  getNet().then((net) => net.push(ON.code, ON.applied, { a, cid: myCid, t: Date.now() }))
    .catch(() => showNetErr())
    .finally(() => { if (ON) ON.sending = false; });
}

function sendUi(u) { getNet().then((net) => net.ui(ON.code, { u: { ...u, q: S.seq }, cid: myCid })).catch(() => {}); }
function gotUi(rec) { if (!ON || !rec || !rec.u || rec.cid === myCid) return; if (rec.u.k === 'adv') ON.adv = Math.max(ON.adv || 0, ON.replaying || !S ? rec.u.id : 0); if (S && !ON.replaying) onUi(rec.u); }

// actions arrive here (also our own); applied strictly in index order
function onAction(n, rec) {
  if (!ON || n < ON.applied || ON.buf[n]) return;
  ON.buf[n] = rec;
  if (ON.replaying) { clearTimeout(ON.catchT); ON.catchT = setTimeout(endCatchUp, 400); }
  pump();
}
function endCatchUp() { if (!ON) return; ON.replaying = false; keepRoom(); newsQ = []; shownSettle = S.settleSeq; render(); follow(S.players[S.cur].pos); }
function pump() {
  if (!ON || ON.pumping || !S) return;
  if (ON.replaying) { for (let r; (r = ON.buf[ON.applied]);) { delete ON.buf[ON.applied]; try { S = E.apply(S, r.a); } catch (e) {} ON.applied++; ON.ctrl = r.cid; } ON.late = 0; return; }
  const rec = ON.buf[ON.applied];
  ON.late = rec ? Object.keys(ON.buf).length : 0;
  if (!rec) return;
  if (!ON.replaying && !ctrlMe() && (nowId || newsQ.length)) { if (nowId && !talkLock) autoClose(ON.late > 3 ? 400 : 1200); else if (!nowId) showNews(); return; } // let the viewer finish the message first
  delete ON.buf[ON.applied];
  ON.pumping = true;
  const done = () => {
    ON.applied++; ON.pumping = false; ON.sending = false;
    ON.ctrl = rec.cid;
    applyLocal(rec.a);
    pump();
  };
  // someone else's jump move: show the train running along the path first
  const path = rec.a.type === 'MOVE' && rec.cid !== myCid && S.phase === 'choose' && S.options ? S.options[rec.a.to] : null;
  if (path && !ON.replaying) animatePath(path, done); else done();
}
function animatePath(path, done) {
  busy = true; let i = 0;
  const step = () => {
    anim = { pi: S.cur, pos: path[i] }; renderMap(); follow(path[i], true);
    if (++i < path.length) setTimeout(step, reduced() ? 0 : 200);
    else setTimeout(() => { anim = null; busy = false; done(); }, reduced() ? 0 : 150);
  };
  step();
}

function startFromMeta(meta, players) {
  ON.started = true; ON.order = meta.order;
  const names = meta.order.map((cid) => { const p = Object.values(players).find((q) => q && q.cid === cid); return p ? p.name : '?'; });
  const used = []; const lk = meta.order.map((cid) => { const p = Object.values(players).find((q) => q && q.cid === cid) || {}; let c = +p.c || 0; if (used.includes(c)) c = COLS.findIndex((_, i) => !used.includes(i)); used.push(c); return { c, v: p.v || 'kereta' }; });
  S = E.newGame({ map: meta.map, names, years: meta.years, dice: meta.dice, seed: meta.seed, looks: lk, adult: !!meta.adult, area: meta.area || 'all', tuyul: meta.tuyul !== false, rules: meta.v < 12 ? 0 : meta.v < 13 ? 1 : meta.v < 14 ? 2 : 3 });
  shownSettle = 0; newsQ = []; ON.applied = 0; ON.adv = 0;
  if (ON.kept) { S = ON.kept.S; ON.applied = ON.kept.n; ON.ctrl = ON.kept.ctrl; ON.kept = null; } // go on from where this device was
  ON.replaying = !!ON.rejoin; // catching up after a reload: no animations, no popups
  begin();
  if (ON.replaying) ON.catchT = setTimeout(endCatchUp, 1200); else setTimeout(() => (typeof intro === 'function' ? intro() : openModal(rulesHtml())), 50);
  pump();
}

// A long game has tens of thousands of moves. Each device keeps the newest state of its room, so coming back only needs the moves after it.
function keepRoom() { if (ON && ON.started && !ON.replaying && ON.meta) store.set('room', { code: ON.code, seed: ON.meta.seed, n: ON.applied, ctrl: ON.ctrl, t: Date.now(), S }); }
function keptRoom(code, meta) { const k = store.get('room'); return k && k.code === code && k.seed === meta.seed && k.n > 0 && k.S && k.S.v === 10 ? k : null; }

async function enterRoom(code, rejoin, kept) {
  const net = await getNet();
  if (ON && ON.unwatch) ON.unwatch();
  ON = { code, applied: 0, buf: {}, players: {}, meta: null, started: false, rejoin, kept: kept || null, conn: true };
  store.set('online', { code });
  ON.unwatch = net.watch(code, {
    meta: (m) => { if (!ON) return; ON.meta = m; if (m && m.started && !ON.started && Object.keys(ON.players).length) startFromMeta(m, ON.players); renderLobby(); },
    ui: gotUi,
    players: (p) => { if (!ON) return; ON.players = p; fixColour(); if (ON.meta && ON.meta.started && !ON.started) startFromMeta(ON.meta, p); renderLobby(); },
    action: onAction,
    conn: (c) => { if (!ON) return; ON.conn = c; if (S && !$('game').hidden) render(); },
  }, kept ? { n: kept.n, t: kept.t } : null);
  renderLobby();
}

// colour + vehicle of this device; if somebody in a lower seat already has my colour, take a free one
let myLook = okLook(store.get('look')) ? store.get('look') : { c: 0, v: 'kereta' };
const meRec = (name) => ({ cid: myCid, name, c: myLook.c, v: myLook.v });
const mySlot = () => Object.keys(ON.players || {}).find((k) => ON.players[k] && ON.players[k].cid === myCid);
const takenCols = (below) => Object.keys(ON.players || {}).filter((k) => ON.players[k] && ON.players[k].cid !== myCid && (below === undefined || k < below)).map((k) => ON.players[k].c);
function setLook(l) { myLook = l; store.set('look', l); const k = mySlot(); if (k !== undefined && !ON.started) getNet().then((net) => net.claimSlot(ON.code, +k, meRec(ON.players[k].name))); }
function fixColour() { const k = mySlot(); if (k === undefined || ON.started || (ON.meta && ON.meta.started)) return; const me = ON.players[k]; if (takenCols(k).includes(me.c)) { const all = takenCols(), c = COLS.findIndex((_, i) => !all.includes(i)); if (c >= 0) setLook({ c, v: me.v || 'kereta' }); } }

async function createRoom() {
  const name = $('oName').value.trim() || 'Player'; store.set('myName', name);
  setOErr('');
  try {
    const net = await getNet();
    const code = await net.createRoom({ host: myCid, started: false, map: 'nusantara', years: +$('oYears').value, dice: +$('oDice').value, adult: $('oAdult').value === '1', tuyul: $('oTuyul').value === '1', area: $('oArea').value, v: GAME_V, created: Date.now() });
    await net.claimSlot(code, 0, meRec(name));
    await enterRoom(code, false);
  } catch (e) { console.warn(e); setOErr(tx(netReady() ? 'netErr' : 'notReady')); }
}
async function joinRoom(codeIn, rejoin) {
  const code = (codeIn || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const name = $('oName').value.trim() || store.get('myName') || 'Player'; store.set('myName', name);
  setOErr('');
  if (!/^[A-Z2-9]{4}$/.test(code)) return setOErr(tx('noRoom'));
  try {
    const net = await getNet();
    const meta = await net.getMeta(code);
    if (!meta) { store.set('online', null); return setOErr(tx('noRoom')); }
    if (meta.v < 11 || !meta.v) { const b = store.get('online'); if (b && b.code === code) store.set('online', null); renderSetup(); return setOErr(tx('tooOld')); }
    if (meta.v > GAME_V) return setOErr(tx('oldVer')); // rooms of version 11 to 13 go on with the rules they began with
    const players = await net.getPlayers(code);
    const free = COLS.findIndex((_, i) => !Object.values(players).some((p) => p && p.cid !== myCid && p.c === i)); if (Object.values(players).some((p) => p && p.cid !== myCid && p.c === myLook.c)) myLook = { ...myLook, c: free };
    const mine = Object.entries(players).find(([, p]) => p && p.cid === myCid);
    if (meta.started) { // only people already in the game can come back
      if (!meta.order.includes(myCid)) return setOErr(tx('full'));
      return enterRoom(code, true, keptRoom(code, meta));
    }
    if (mine) { await net.claimSlot(code, +mine[0], meRec(name)); return enterRoom(code, rejoin); }
    for (let s = 0; s < 4; s++) if (!players[s] && await net.claimSlot(code, s, meRec(name))) return enterRoom(code, rejoin);
    setOErr(tx('full'));
  } catch (e) { console.warn(e); setOErr(tx(netReady() ? 'netErr' : 'notReady')); }
}
async function leaveRoom() {
  if (!ON) return;
  const { code, started } = ON;
  if (ON.unwatch) ON.unwatch();
  ON = null; store.set('online', null); store.set('room', null);
  if (!started) { try { const net = await getNet(), ps = await net.getPlayers(code); const mine = Object.entries(ps).find(([, p]) => p && p.cid === myCid); if (mine) await net.freeSlot(code, +mine[0]); } catch (e) {} }
  S = null; $('game').hidden = true; $('setup').hidden = false; setTab('online');
}
async function startOnline() {
  const ps = Object.keys(ON.players).sort().map((k) => ON.players[k]).filter(Boolean);
  if (ps.length < 2) return;
  const net = await getNet();
  await net.setMeta(ON.code, { started: true, order: ps.map((p) => p.cid), seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0 });
}

// ---------- Setup / lobby screens ----------
let invite = null; // room code from an invite link: show only the name and the join button
TX.ja.invited = (c) => `🎉 部屋 ${c} に招待されています。名前を入れて参加してね。`; TX.id.invited = (c) => `🎉 Kamu diundang ke room ${c}. Isi namamu lalu gabung!`; TX.ja.ownRoom = '自分で部屋を作る'; TX.id.ownRoom = 'Buat room sendiri';
$('ownRoom').onclick = () => { invite = null; renderSetup(); };
let tab = store.get('tab') || 'local';
function setTab(t) { tab = t; store.set('tab', t); renderSetup(); }
function setOErr(m) { $('oErr').innerHTML = m; }
function showNetErr() { if (ON) { ON.sending = false; ON.conn = false; render(); } }
function renderOnlineSetup() {
  $('tabLocal').innerHTML = tx('tabLocal'); $('tabOnline').innerHTML = tx('tabOnline');
  $('tabLocal').setAttribute('aria-pressed', tab === 'local'); $('tabOnline').setAttribute('aria-pressed', tab === 'online');
  $('paneLocal').hidden = tab !== 'local';
  const inLobby = tab === 'online' && ON && !ON.started;
  $('paneOnline').hidden = tab !== 'online' || !!inLobby;
  $('paneLobby').hidden = !inLobby; $('tutRow').hidden = !!inLobby;
  $('lOName').innerHTML = tx('yourName'); $('lOYears').innerHTML = tx('years'); $('lODice').innerHTML = tx('dice');
  $('createBtn').innerHTML = tx('create'); $('lOCode').innerHTML = tx('orJoin'); $('joinBtn').innerHTML = tx('join');
  $('oCode').placeholder = lang === 'id' ? 'ABCD' : 'ABCD';
  if (!$('oName').value) $('oName').value = store.get('myName') || '';
  const inv = !!invite && netReady(); $('paneOnline').classList.toggle('inv', inv); $('ownRoom').hidden = !inv; $('ownRoom').innerHTML = tx('ownRoom'); $('joinBtn').className = inv ? 'main' : '';
  $('oIntro').innerHTML = inv ? tx('invited', [invite]) : netReady() ? tx('onlineIntro', [], true) : tx('notReady');
  $('createBtn').disabled = $('joinBtn').disabled = !netReady();
  const back = store.get('online'), can = !!(back && back.code && !ON && netReady() && !inv);
  $('rejoinBtn').hidden = !can; if (can) $('rejoinBtn').innerHTML = `${tx('backRoom', [back.code])}<small>${tx('backSub')}</small>`; $('createBtn').className = can ? '' : 'main';
  renderLobby();
}
function renderLobby() {
  if (!$('paneLobby') || !ON || ON.started) return;
  if (tab !== 'online') { tab = 'online'; renderSetup(); return; }
  $('paneOnline').hidden = true; $('paneLobby').hidden = false; $('tutRow').hidden = true;
  const ps = Object.keys(ON.players).sort().map((k) => ON.players[k]).filter(Boolean);
  const host = ON.meta && ON.meta.host === myCid;
  $('lobby').innerHTML = `<p class="sub" style="margin:0">${tx('roomCode')}</p><div class="code">${esc(ON.code)}</div><p class="sub">${tx('shareTxt')}</p>` +
    `<div class="row" style="justify-content:center"><button id="shareBtn">${tx('share')}</button></div>` +
    `<div class="sec">${tx('playersH')} (${ps.length}/4)</div>` +
    ps.map((p) => `<div class="item own" style="--c:${COLS[p.c || 0]};text-align:left"><span class="ic" style="width:66px">${vehPic(p.v || 'kereta', COLS[p.c || 0])}</span><b>${esc(p.name)}${p.cid === myCid ? ` (${tx('you')})` : ''}</b><span class="sub">${esc(txt('look.' + (p.v || 'kereta')))}${ON.meta && ON.meta.host === p.cid ? ` ・ ${tx('host')}` : ''}</span>${p.cid === myCid ? `<button id="lookBtn">${tx('vehicle')}</button>` : ''}</div>`).join('') +
    (ON.meta ? `<p class="sub">${tx('years')}: ${ON.meta.years} ・ ${tx('dice')}: ${ON.meta.dice} ・ ${tx('adult')}: ${tx(ON.meta.adult ? 'on' : 'off')} ・ ${tx('tuyulL')}: ${tx(ON.meta.tuyul === false ? 'off' : 'on')} ・ ${tx('ar.' + (ON.meta.area || 'all'))}</p>` : '') +
    `<div class="row">${host ? `<button class="main" id="goBtn" ${ps.length < 2 ? 'disabled' : ''}>${tx('startOnline', [ps.length])}</button>` : `<p class="msg">⏳ ${tx('waitingHost')}</p>`}<button id="leaveBtn">${tx('leave')}</button></div>` +
    (host && ps.length < 2 ? `<p class="sub">${tx('needTwo')}</p>` : '');
  $('shareBtn').onclick = shareRoom; if ($('lookBtn')) $('lookBtn').onclick = () => pickLook(ON.players[mySlot()], takenCols(), setLook);
  if ($('goBtn')) $('goBtn').onclick = startOnline;
  $('leaveBtn').onclick = leaveRoom;
}
async function shareRoom() {
  const url = location.origin + location.pathname + '?room=' + ON.code + (NET_LOCAL ? '&net=local' : '');
  const text = (lang === 'ja' ? 'ヌサンタラ鉄道で遊ぼう！ 部屋コード ' : 'Ayo main Kereta Nusantara! Kode room ') + ON.code;
  try { if (navigator.share) { await navigator.share({ title: 'Kereta Nusantara', text, url }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + '\n' + url); $('shareBtn').innerHTML = tx('copied'); } catch (e) { prompt('', url); }
}
// while it's someone else's turn: buttons are shown but can't be pressed
function lockIfNotMine() {
  if (typeof mapHints === 'function') return; // the new screen draws its own waiting message
  if (!ON || !S || S.phase === 'over') return;
  const el = $('act');
  const bar = `<p class="sub" style="margin:0 0 6px">🌐 ${tx('roomCode')} <b>${esc(ON.code)}</b> ・ ${ON.conn ? tx('online') : `<b style="color:var(--red)">${tx('offline')}</b>`}</p>`;
  el.insertAdjacentHTML('afterbegin', bar);
  if (!canAct()) {
    el.querySelectorAll('button').forEach((b) => { if (b.id !== 'bCat') b.disabled = true; });
    el.insertAdjacentHTML('beforeend', `<p class="msg" style="font-weight:800">⏳ ${tx('waitTurn', [S.players[S.cur].name])}</p>`);
  } else if (ON.sending) el.querySelectorAll('button').forEach((b) => (b.disabled = true));
}

$('tabLocal').onclick = () => setTab('local');
$('tabOnline').onclick = () => setTab('online');
$('createBtn').onclick = () => { const b = store.get('online'); if (b && b.code) sure(tx('roomQ', [b.code]), tx('roomW', [b.code]), tx('roomY'), createRoom); else createRoom(); };
$('joinBtn').onclick = () => joinRoom($('oCode').value, false);
$('oCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom($('oCode').value, false); });
$('rejoinBtn').onclick = () => { const b = store.get('online'); if (b) { tab = 'online'; renderSetup(); joinRoom(b.code, true); } };
{ // invite link: ?room=ABCD opens the online tab with the code filled in
  const m = location.search.match(/[?&]room=([A-Za-z0-9]{4})/);
  if (m) { tab = 'online'; store.set('tab', 'online'); $('oCode').value = m[1].toUpperCase(); const b = store.get('online'); if (!(b && b.code === m[1].toUpperCase())) invite = m[1].toUpperCase(); }
}
window.__nusaState = () => ({ S, ON: ON && { code: ON.code, applied: ON.applied, started: ON.started, adv: ON.adv, ctrl: ON.ctrl }, nowId, q: newsQ.length }); // for tests
