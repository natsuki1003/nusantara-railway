// ===== The title picture: a different trip every time it opens (three stations and four peoples out of the whole country) =====
function titleScene() {
  const mixUp = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }, big = ['borobudur', 'jakarta', 'yogya', 'bali', 'toraja', 'batusangkar', 'bromo', 'komodo', 'wamena', 'palembang', 'surabaya', 'makassar', 'medan', 'bandung'].filter((c) => E.CITY[c]);
  const ids = mixUp(E.PEOPLE.map((p) => 'p' + p.id).filter((i) => SHOW.has(i))).slice(0, 4), st = [...mixUp(big).slice(0, 2), mixUp(E.BOARDS.nusantara.cities)[0]], vh = [mixUp(['kereta', 'uap', 'cepat', 'angkot'])[0], mixUp(['bajaj', 'becak', 'delman', 'gerobak'])[0]];
  const q = lang === 'id', logo = [...(q ? 'Kereta Nusantara' : 'ヌサンタラ鉄道')].map((c, i) => `<b style="animation-delay:${(i * (q ? 0.045 : 0.09)).toFixed(2)}s,${(1.4 + i * 0.12).toFixed(2)}s">${c === ' ' ? '&nbsp;' : c}</b>`).join('');
  return SHOW.html('title', { ids, st, vh }) + `<div class="tlogo" aria-hidden="true"><div${q ? ' class="q"' : ''}>${logo}</div><span>${q ? 'Keliling Indonesia, yuk!' : 'Kereta Nusantara'}</span></div>`;
}
