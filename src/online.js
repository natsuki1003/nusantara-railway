// ===== Online play: rooms with a 4-letter code =====
// Everyone runs the same engine. Only actions travel over the network
// ("rolled", "bought property X"...). Each action is stored at a fixed
// index, so all devices apply them in the same order and see the same game.
// Backends: Firebase Realtime Database (real play) or "local" (tests: tabs of one browser).

const NET_CFG = window.NUSA_FIREBASE || null;           // filled in at build time from firebase_config.json
const NET_LOCAL = /[?&]net=local\b/.test(location.search); // test mode: no server, tabs share localStorage
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  // no 0/O/1/I to avoid typos
const akey = (n) => 'n' + String(n).padStart(6, '0');
const myCid = NET_LOCAL ? (sessionStorage.nusaCid = sessionStorage.nusaCid || Math.random().toString(36).slice(2, 10)) : (() => { let c = store.get('cid'); if (!c) { c = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); store.set('cid', c); } return c; })();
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
    watch(code, h) {
      const m = ref(`rooms/${code}/meta`), p = ref(`rooms/${code}/players`), a = ref(`rooms/${code}/actions`), c = ref('.info/connected');
      const fm = (s) => h.meta(s.val()), fp = (s) => h.players(s.val() || {}), fa = (s) => h.action(+s.key.slice(1), s.val()), fc = (s) => h.conn(!!s.val());
      m.on('value', fm); p.on('value', fp); a.on('child_added', fa); c.on('value', fc);
      return () => { m.off('value', fm); p.off('value', fp); a.off('child_added', fa); c.off('value', fc); };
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
    watch(code, h) {
      const seen = new Set(); let lastM = '', lastP = '';
      const f = () => {
        const r = load().rooms[code] || { players: {}, actions: {} };
        const m = JSON.stringify(r.meta || null), p = JSON.stringify(r.players || {});
        if (m !== lastM) { lastM = m; h.meta(r.meta || null); }
        if (p !== lastP) { lastP = p; h.players(r.players || {}); }
        Object.keys(r.actions || {}).sort().forEach((k) => { if (!seen.has(k)) { seen.add(k); h.action(+k.slice(1), r.actions[k]); } });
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
function canAct() { return !ON || (S && ON.order && ON.order[S.cur] === myCid); }

function act(a) {
  if (!ON) return applyLocal(a);
  if (!canAct() || ON.sending || !ON.started) return;
  try { E.apply(S, a); } catch (e) { console.warn(e.message); return; } // don't send what the engine would reject
  ON.sending = true; renderAct(); lockIfNotMine();
  getNet().then((net) => net.push(ON.code, ON.applied, { a, cid: myCid, t: Date.now() }))
    .catch(() => showNetErr())
    .finally(() => { if (ON) ON.sending = false; });
}

// actions arrive here (also our own); applied strictly in index order
function onAction(n, rec) {
  if (!ON || n < ON.applied || ON.buf[n]) return;
  ON.buf[n] = rec;
  if (ON.replaying) { clearTimeout(ON.catchT); ON.catchT = setTimeout(endCatchUp, 400); }
  pump();
}
function endCatchUp() { if (!ON) return; ON.replaying = false; newsQ = []; shownSettle = S.settleSeq; render(); follow(S.players[S.cur].pos); }
function pump() {
  if (!ON || ON.pumping || !S) return;
  const rec = ON.buf[ON.applied];
  if (!rec) return;
  delete ON.buf[ON.applied];
  ON.pumping = true;
  const done = () => {
    ON.applied++; ON.pumping = false; ON.sending = false;
    if (ON.replaying) { try { S = E.apply(S, rec.a); } catch (e) {} } else applyLocal(rec.a);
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
  S = E.newGame({ map: meta.map, names, years: meta.years, dice: meta.dice, seed: meta.seed });
  shownSettle = 0; newsQ = []; ON.applied = 0;
  ON.replaying = !!ON.rejoin; // catching up after a reload: no animations, no popups
  begin();
  if (ON.replaying) ON.catchT = setTimeout(endCatchUp, 1200); else setTimeout(() => (typeof intro === 'function' ? intro() : openModal(rulesHtml())), 50);
  pump();
}

async function enterRoom(code, rejoin) {
  const net = await getNet();
  if (ON && ON.unwatch) ON.unwatch();
  ON = { code, applied: 0, buf: {}, players: {}, meta: null, started: false, rejoin, conn: true };
  store.set('online', { code });
  ON.unwatch = net.watch(code, {
    meta: (m) => { if (!ON) return; ON.meta = m; if (m && m.started && !ON.started && Object.keys(ON.players).length) startFromMeta(m, ON.players); renderLobby(); },
    players: (p) => { if (!ON) return; ON.players = p; if (ON.meta && ON.meta.started && !ON.started) startFromMeta(ON.meta, p); renderLobby(); },
    action: onAction,
    conn: (c) => { if (!ON) return; ON.conn = c; if (S && !$('game').hidden) render(); },
  });
  renderLobby();
}

async function createRoom() {
  const name = $('oName').value.trim() || 'Player'; store.set('myName', name);
  setOErr('');
  try {
    const net = await getNet();
    const code = await net.createRoom({ host: myCid, started: false, map: 'nusantara', years: +$('oYears').value, dice: +$('oDice').value, created: Date.now() });
    await net.claimSlot(code, 0, { cid: myCid, name });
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
    const players = await net.getPlayers(code);
    const mine = Object.entries(players).find(([, p]) => p && p.cid === myCid);
    if (meta.started) { // only people already in the game can come back
      if (!meta.order.includes(myCid)) return setOErr(tx('full'));
      return enterRoom(code, true);
    }
    if (mine) { await net.claimSlot(code, +mine[0], { cid: myCid, name }); return enterRoom(code, rejoin); }
    for (let s = 0; s < 4; s++) if (!players[s] && await net.claimSlot(code, s, { cid: myCid, name })) return enterRoom(code, rejoin);
    setOErr(tx('full'));
  } catch (e) { console.warn(e); setOErr(tx(netReady() ? 'netErr' : 'notReady')); }
}
async function leaveRoom() {
  if (!ON) return;
  const { code, started } = ON;
  if (ON.unwatch) ON.unwatch();
  ON = null; store.set('online', null);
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
  $('paneLobby').hidden = !inLobby;
  $('lOName').innerHTML = tx('yourName'); $('lOYears').innerHTML = tx('years'); $('lODice').innerHTML = tx('dice');
  $('createBtn').innerHTML = tx('create'); $('lOCode').innerHTML = tx('orJoin'); $('joinBtn').innerHTML = tx('join');
  $('oCode').placeholder = lang === 'id' ? 'ABCD' : 'ABCD';
  if (!$('oName').value) $('oName').value = store.get('myName') || '';
  $('oIntro').innerHTML = netReady() ? tx('onlineIntro', [], true) : tx('notReady');
  $('createBtn').disabled = $('joinBtn').disabled = !netReady();
  const back = store.get('online');
  $('rejoinBtn').hidden = !(back && back.code && !ON && netReady());
  if (back && back.code) $('rejoinBtn').innerHTML = tx('backOnline', [back.code]);
  renderLobby();
}
function renderLobby() {
  if (!$('paneLobby') || !ON || ON.started) return;
  if (tab !== 'online') { tab = 'online'; renderSetup(); return; }
  $('paneOnline').hidden = true; $('paneLobby').hidden = false;
  const ps = Object.keys(ON.players).sort().map((k) => ON.players[k]).filter(Boolean);
  const host = ON.meta && ON.meta.host === myCid;
  $('lobby').innerHTML = `<p class="sub" style="margin:0">${tx('roomCode')}</p><div class="code">${esc(ON.code)}</div><p class="sub">${tx('shareTxt')}</p>` +
    `<div class="row" style="justify-content:center"><button id="shareBtn">${tx('share')}</button></div>` +
    `<div class="sec">${tx('playersH')} (${ps.length}/4)</div>` +
    ps.map((p, i) => `<div class="item" style="grid-template-columns:auto 1fr"><span class="dot" style="background:${(typeof PCOL !== 'undefined' ? PCOL : ['#e4572e', '#2e86de', '#20a35a', '#9b59b6'])[i]};width:14px;height:14px;border-radius:50%;display:inline-block"></span><b>${esc(p.name)}${p.cid === myCid ? ` (${tx('you')})` : ''}${ON.meta && ON.meta.host === p.cid ? ` ・ ${tx('host')}` : ''}</b></div>`).join('') +
    (ON.meta ? `<p class="sub">${tx('years')}: ${ON.meta.years} ・ ${tx('dice')}: ${ON.meta.dice}</p>` : '') +
    `<div class="row">${host ? `<button class="main" id="goBtn" ${ps.length < 2 ? 'disabled' : ''}>${tx('startOnline', [ps.length])}</button>` : `<p class="msg">⏳ ${tx('waitingHost')}</p>`}<button id="leaveBtn">${tx('leave')}</button></div>` +
    (host && ps.length < 2 ? `<p class="sub">${tx('needTwo')}</p>` : '');
  $('shareBtn').onclick = shareRoom;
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
$('createBtn').onclick = createRoom;
$('joinBtn').onclick = () => joinRoom($('oCode').value, false);
$('oCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom($('oCode').value, false); });
$('rejoinBtn').onclick = () => { const b = store.get('online'); if (b) joinRoom(b.code, true); };
{ // invite link: ?room=ABCD opens the online tab with the code filled in
  const m = location.search.match(/[?&]room=([A-Za-z0-9]{4})/);
  if (m) { tab = 'online'; $('oCode').value = m[1].toUpperCase(); }
}
window.__nusaState = () => ({ S, ON: ON && { code: ON.code, applied: ON.applied, started: ON.started } }); // for tests
