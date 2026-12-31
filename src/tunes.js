// ===== The seven regional tunes. Each has its own band, its own scale and its own beat, so you hear at once that you are somewhere else. =====
// They are newly written for this game in the spirit of each region (not recordings, not real songs).
{
  const scale = (key, sc) => (d) => key + 12 * Math.floor((d - 1) / sc.length) + sc[(((d - 1) % sc.length) + sc.length) % sc.length];
  // "1 3 5' 2, - ." : numbers = steps of the scale, ' and , = octave up / down, - = go on, . = rest
  const read = (s, n = 5) => s.trim().split(/\s+/).map((x) => (x === '-' ? '-' : x === '.' ? null : parseInt(x, 10) + n * ((x.match(/'/g) || []).length - (x.match(/,/g) || []).length)));
  const line = (a, step, fn) => a.forEach((d, i) => { if (d === null || d === '-') return; let j = i + 1; while (a[j] === '-') j++; fn(i * step, d, (j - i) * step, i); });
  const T = SND.TUNES;

  // Java: slow gamelan. The bars play the tune, the small pots run around it, big gongs close each phrase, a bamboo flute sings above.
  T.jawa = { bpm: 92, beats: 64, fn: (k, b) => {
    const s = scale(62, [0, 2.4, 4.8, 7.2, 9.6]), A = read('3 2 3 4 5 4 3 2 3 2 1 5, 2 1 5, 4, 5, 1 2 3 4 3 2 1 5 4 3 2 4 3 2 1'), B = read("5 5 4 3 2 3 4 5 1' 5 4 3 5 4 3 2 3 3 4 5 1' 5 4 5 4 3 2 1 3 2 1 5,"), M = [...A, ...B];
    M.forEach((d, i) => { const t = i * b, nx = M[(i + 1) % 64]; k.metal(t, s(d), 1.5, 0.3); k.metal(t, s(d) - 12, 2.2, 0.17); // saron, slenthem
      [0, 0.5].forEach((u) => k.metal(t + u * b, s(u ? nx : d) + 12, 0.45, 0.1)); // peking, one step ahead
      const p = i % 2 ? [nx, d, nx, d] : [d, nx, d, nx]; p.forEach((x, j) => (i < 32 ? k.bell(t + j * b / 4, s(x) + 12, 0.32, j ? 0.05 : 0.08) : k.wood(t + j * b / 4, s(x + (j % 2 ? 2 : 0)), 0.22, 0.12)));
      if (i % 4 === 3) k.bell(t, s(d) - 0.05, 1.9, 0.2); if (i % 8 === 5) k.gong(t, 50, 0.16, 1.8); if (i % 16 === 15) k.gong(t, 38, 0.4, 4.2);
      if (i % 4 === 0) k.dut(t, 0.2); if (i % 4 === 2) k.lang(t + b / 2, 0.16); if (i % 8 === 6) [0, 0.25, 0.5].forEach((u) => k.tak(t + u * b, 0.1)); });
    const F = read(". . . . 5 - - 4 3 - - - 4 - 5 - 1' - - - 5 - 4 3 4 - - - - - . . . . . . 1' - - 2' 1' - 5 - 4 - 3 4 5 - - - 4 - 3 2 1 - - - - - - ."); line(F, b, (t, d, n) => k.flute(t + 0.05, s(d) + 24, n * 0.95, 0.12));
  } };

  // Bali: fast and glittering. Two players share one line note by note, every bar is tuned in pairs so that it shimmers, and the whole band stops dead together.
  T.bali = { bpm: 138, beats: 96, fn: (k, b) => {
    const s = scale(61, [0, 1.3, 2.7, 6.9, 7.9]), gs = (t, m, d, v) => { [0, 0.16].forEach((q) => { const f = 440 * 2 ** ((m + q - 69) / 12); k.osc(t, f, d, v * 0.6); }); k.osc(t, 440 * 2 ** ((m - 69) / 12) * 2.76, d * 0.35, v * 0.22); };
    const core = read("1 3 4 5 4 3 2 1 1 2 4 3 5 4 3 1 4 5 1' 5 4 5 3 4 5 4 3 2 3 2 2 1 1 3 4 5 4 3 2 1 5 4 3 4 3 2 2 1");
    core.forEach((d, i) => { const t = i * 2 * b, soft = i >= 16 && i < 32, v = soft ? 0.55 : 1; gs(t, s(d), 1.4, 0.26 * v); gs(t, s(d) - 12, 2, 0.2 * v); if (i % 2 === 0) k.metal(t, s(d) - 24, 2.4, 0.22 * v);
      for (let j = 0; j < 8; j++) { const u = t + j * b / 4 + (j > 3 ? 0 : 0), hole = i % 8 === 7 && j > 3; if (hole) continue; const nx = core[(i + 1) % 48], up = [d + 1, d + 2, d, d + 2, d + 1, d, d + 2, d + 1][j], lo = j > 5 ? nx + (j % 2) : up; if (soft && j % 2) continue; gs(u, s(lo) + 12, 0.24, (j % 4 ? 0.1 : 0.15) * v); }
      for (let j = 0; j < 8; j++) { const u = t + (j + 8 * 0) * b / 4 + b; if (i % 8 === 7) break; if (soft && j % 2) continue; const up = [d + 2, d, d + 1, d + 2, d, d + 1, d + 2, d][j]; if (j < 4) gs(u, s(up) + 12, 0.24, (j % 4 ? 0.1 : 0.15) * v); }
      if (!soft) { k.dut(t, 0.34); k.lang(t + b * 0.75, 0.26); k.tak(t + b * 1.25, 0.2); k.lang(t + b * 1.5, 0.28); [0, 0.5, 0.75, 1, 1.5, 1.75].forEach((u) => k.noise(t + u * b, 0.05, 0.1, { type: 'highpass', f: 5200 })); }
      if (i % 8 === 7) { [1, 1.25, 1.5].forEach((u) => { k.cym(t + u * b, 0.32, 0.18); gs(t + u * b, s(d), 0.2, 0.3); k.dut(t + u * b, 0.5); }); }
      if (i % 4 === 0) k.gong(t, i % 8 ? 49 : 37, i % 8 ? 0.18 : 0.42, 3); });
    const F = read("5 - - 1' - 5 4 - 3 - 4 5 4 - - - 1' - 2' - 1' - 5 - 4 5 4 3 1 - - -"); line(F, b, (t, d, n) => k.flute(32 * b + t, s(d) + 24, n * 0.95, 0.17));
  } };

  // Sumatra: Malay joget. An accordion in a minor key, the "two against three" drum, small gongs that answer.
  T.sumatra = { bpm: 104, beats: 64, fn: (k, b) => {
    const e = b / 3, s = scale(57, [0, 2, 3, 5, 7, 8, 11]), R = (x) => read(x, 7);
    const M = R(`5 - 5 5 4 3 4 - 4 4 3 2 3 - 2 3 4 5 5 - - . . . 5 - 5 6 5 4 5 - 4 3 2 1 2 - 3 2 1 7, 1 - - . . .
      1' - 1' 1' 7 6 7 - 5 5 - . 6 - 6 6 5 4 5 - - . . . 4 - 4 5 4 3 3 - 2 1 2 3 2 - 1 7, 1 2 1 - - . . .
      3' - 2' 1' - 7 1' - 5 5 - . 4 - 5 6 - 1' 7 - - . . . 6 - 5 4 - 6 5 - 4 3 - 5 4 3 2 3 2 7, 1 - - . . .
      5 - 1' 5 - 1' 6 5 4 5 - . 4 - 6 4 - 6 5 4 3 4 - . 3 4 5 6 5 4 3 - 2 3 - 1 2 - 5 7, - 2 1 - - 1 - -`);
    line(M, e, (t, d, n, i) => { const m = s(d) + 12; k.reed(t, m, n * 0.92, 0.32); if (i >= 96 && d > 2) k.reed(t, s(d - 2) + 12, n * 0.9, 0.17); if (n > e * 1.5) k.reed(t - 0.045, m + 1.5, 0.05, 0.12); });
    const C = '1m 4m 3 1m 5 1m 5 1m 6 5 6 1m 4m 1m 5 1m 6 1m 4m 5 4m 1m 5 1m 1m 3 4m 1m 3 1m 5 1m'.split(' '), RT = { 1: 0, 3: 3, 4: 5, 5: 7, 6: 8 };
    C.forEach((c, i) => { const t = i * 2 * b, r = RT[parseInt(c, 10)], th = /m/.test(c) ? 3 : 4; const lo = 45 + (r > 4 ? r - 12 : r); k.bass(t, lo, 0.34, 0.4); k.bass(t + b, lo + (r > 4 ? 7 : -5), 0.3, 0.32); [1, 2, 4, 5].forEach((j) => [0, th, 7].forEach((x) => k.pluck(t + j * e, 57 + ((r + x) % 12), 0.12, 0.07)));
      k.dut(t, 0.42); k.lang(t + 2 * e, 0.24); k.dut(t + 3 * e, 0.34); k.lang(t + 4 * e, 0.24); k.tak(t + 5 * e, 0.22); if (i % 2) [0, 1.5, 3, 4.5].forEach((j) => k.tak(t + j * e, 0.26)); [0, 1, 2, 3, 4, 5].forEach((j) => k.shk(t + j * e, j % 3 ? 0.07 : 0.14));
      if (i % 4 === 3) R("5' 4' 3' 1' 3' 5'").forEach((d, j) => k.metal(t + j * e, s(d), 0.3, 0.17)); if (i % 8 === 0) k.gong(t, 45, 0.26, 2.4); });
  } };

  // Kalimantan: a boat lute (sape) in the forest. Almost no drums, much air, a bird now and then.
  T.kalimantan = { bpm: 80, beats: 56, fn: (k, b) => {
    const s = scale(60, [0, 2, 4, 7, 9]), sape = (t, d, n, v) => { k.pluck(t, s(d), Math.max(0.9, n * 1.6), v); k.pluck(t, s(d) + 0.07, Math.max(0.8, n * 1.4), v * 0.45); };
    const M = read(`3 - 4 5 - 4 3 - 2 - 3 - - - . . 1 - 2 3 - 4 3 2 1 - - - - - . .
      5 - 1' 5 - 4 5 - 4 3 2 3 - - . . 4 - 3 2 - 3 1 - 5, - 1 - - - . .
      1' - 2' 1' - 5 4 5 1' - 5 - - - . . 3 4 5 4 3 2 3 - 2 - 1 - - - . .
      1 - - 5, - 1 2 3 1 - - - - - - .`);
    line(M, b / 2, (t, d, n, i) => { if (i % 4 === 0 && d > 1) sape(Math.max(0, t - 0.07), d + 1, 0.05, 0.14); sape(t, d, n, 0.42); if (i >= 64) k.flute(t + 0.03, s(d) + 12, n * 0.95, 0.09); });
    for (let i = 0; i < 56; i++) { const t = i * b; k.pluck(t, i % 4 === 2 ? 43 : 48, 1.5, 0.2); if (i % 2) k.pluck(t + b / 2, 55, 0.8, 0.1); if (i % 8 === 0) k.gong(t, 48, 0.17, 3.4); if (i % 4 === 0) k.dut(t, 0.17); if (i % 4 === 3) k.lang(t + b / 2, 0.09); if (i % 14 === 9) for (let j = 0; j < 4; j++) k.osc(t + j * 0.13, 2300 + j * 130, 0.08, 0.05, { f2: 3100, ft: 0.06 }); if (i % 14 === 13) for (let j = 0; j < 7; j++) k.osc(t + j * 0.07, 1500 - j * 60, 0.05, 0.035, { f2: 1250 }); }
  } };

  // Sulawesi: a whole orchestra of wooden bars (kolintang): rolling melody in thirds, oom-pah below, bright and quick.
  T.sulawesi = { bpm: 144, beats: 96, fn: (k, b) => {
    const s = scale(60, [0, 2, 4, 5, 7, 9, 11]), R = (x) => read(x, 7), roll = (t, m, n, v) => { const c = Math.max(1, Math.round(n / (b / 4))); for (let i = 0; i < c; i++) k.wood(t + i * b / 4, m, 0.16, v * (i ? 0.6 : 1)); };
    const M = R(`5 3 5 1' 7 - 6 - 6 4 6 1' 5 - - - 4 2 4 6 5 - 3 - 2 3 4 2 5 - - - 5 3 5 1' 7 - 6 - 6 4 6 2' 1' - - - 7 6 5 4 3 - 5 - 4 3 2 7, 1 - - .
      3' - 2' 1' 7 - 6 - 2' - 1' 7 6 - 5 - 1' - 7 6 5 - 4 - 3 5 4 3 2 - - - 3' - 2' 1' 7 - 6 - 2' - 1' 7 6 - 5 - 4 6 5 4 3 5 4 2 1 - - 5 1' - - .
      1 3 5 3 2 4 6 4 3 5 7 5 1' - - - 6 1' 6 4 5 1' 5 3 4 6 4 2 5 - - - 1 3 5 3 2 4 6 4 3 5 7 5 1' - 2' - 3' 2' 1' 7 6 5 4 2 1' - - - 1' - . .`);
    line(M, b / 2, (t, d, n) => { roll(t, s(d) + 12, n, 0.34); roll(t, s(d - 2) + 12, n, 0.2); });
    const C = '0 2m 5 0 2m 0 2m 7 0 7 2m 0 7 0 7 0 0 7 2m 9m 5 7 0 7 0 7 2m 9m 5 7 0 5 0 2m 7 0 5 0 2m 7 0 2m 7 0 0 2m 7 0'.split(' ');
    C.forEach((c, i) => { const r = parseInt(c, 10), t = i * 2 * b, ch = [0, /m/.test(c) ? 3 : 4, 7].map((x) => 60 + ((r + x) % 12)); k.bass(t, 36 + r + (r > 6 ? -12 : 0) + 12, 0.26, 0.42); k.wood(t, 48 + (r > 6 ? r - 12 : r), 0.3, 0.3); k.bass(t + b, 43 + (r > 4 ? r - 12 : r) + (r > 4 ? 5 : 0), 0.22, 0.3); [0.5, 1.5].forEach((u) => ch.forEach((m) => k.wood(t + u * b, m, 0.1, 0.15))); k.shk(t + b / 2, 0.12); k.shk(t + b * 1.5, 0.12); k.tak(t + b, 0.12); if (i % 8 === 7) [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].forEach((u, j) => k.wood(t + u * b, s(1 + j) + 24, 0.12, 0.16)); });
  } };

  // Nusa Tenggara: a palm-leaf harp (sasando) in a gentle waltz.
  T.nusa = { bpm: 116, beats: 72, fn: (k, b) => {
    const C = [[0, 1], [9, 0], [5, 1], [7, 1], [0, 1], [4, 0], [5, 1], [7, 1], [5, 1], [0, 1], [2, 0], [7, 1], [9, 0], [5, 1], [7, 1], [0, 1], [9, 0], [7, 1], [4, 0], [9, 0], [5, 1], [7, 1], [0, 1], [0, 1]], harp = (t, m, d, v) => { k.bell(t, m, d, v); k.pluck(t, m, d * 0.7, v * 0.5); };
    C.forEach(([r, M], i) => { const t = i * 3 * b, tr = [0, M ? 4 : 3, 7], n = (x) => 52 + r - (r > 6 ? 12 : 0) + 12 * Math.floor(x / 3) + tr[x % 3]; k.bass(t, 40 + r - (r > 6 ? 12 : 0), 0.7, 0.3); [0, 2, 3, 4, 5, 3].forEach((x, j) => harp(t + j * b / 2, n(x + (i % 2 && j > 3 ? 1 : 0)) + 12, 0.8, j ? 0.11 : 0.16)); [1, 2].forEach((u) => k.shk(t + u * b, 0.08)); if (i % 8 === 7) for (let j = 0; j < 9; j++) harp(t + b + j * b * 0.2, n(j + 1) + 12, 0.7, 0.09); });
    const s = scale(64, [0, 2, 4, 5, 7, 9, 11]), M = read(`5 - 3 5 - - 6 - 5 3 - - 4 - 6 1' - 6 5 - - - - . 5 - 3 5 - 1' 7 - 5 3 - - 6 - 5 4 - 3 2 - - - - .
      1' - 6 4 - 6 5 - 3 1 - 3 2 - 4 6 - 4 5 - - - - . 1' - 7 6 - 5 6 - 4 6 - 1' 7 - 6 5 - 4 3 - - - - .
      6 - - 1' - 6 7 - - 2' - - 3' - 2' 7 - - 1' - - 6 - - 4 - 6 5 - 4 5 - 7 2' - - 1' - - - - - - - - . . .`, 7);
    line(M, b / 2 * (144 / M.length), (t, d, n, i) => { harp(t, s(d) + 12, Math.max(0.9, n * 1.4), 0.32); if (i >= M.length * 2 / 3) k.flute(t, s(d) + 12, n * 0.95, 0.1); });
  } };

  // Papua and Maluku: hand drums (tifa) lead, one voice calls and the others answer, small guitars strum.
  T.papua = { bpm: 122, beats: 72, fn: (k, b) => {
    const s = scale(65, [0, 2, 4, 5, 7, 9, 11]), q = b / 4, vox = (t, m, n, v) => { const f = 440 * 2 ** ((m - 69) / 12); [-8, 7].forEach((det) => k.osc(t, f, 0.09, v * 0.5, { type: 'sawtooth', a: 0.05, hold: Math.max(0.02, n - 0.12), det, lp: 1050, q: 3.2, vib: 0.008 })); k.osc(t, f, 0.09, v * 0.55, { a: 0.05, hold: Math.max(0.02, n - 0.12), vib: 0.008 }); };
    for (let i = 0; i < 18; i++) { const t = i * 4 * b, solo = i < 2 || i === 9; [...'D..kD.k.D.kkD.k.'].forEach((x, j) => { if (x === 'D') k.dut(t + j * q, solo ? 0.66 : 0.5); if (x === 'k') k.tak(t + j * q, solo ? 0.44 : 0.3); }); [...'..l..l..l..l.lll'].forEach((x, j) => { if (x === 'l') k.lang(t + j * q, solo ? 0.5 : 0.34); }); for (let j = 0; j < 8; j++) k.shk(t + j * 2 * q, j % 2 ? 0.2 : 0.1); if (i % 4 === 1) [8, 9, 10, 11, 12, 13, 14, 15].forEach((j) => k.tak(t + j * q, 0.14 + j * 0.02)); if (i === 9 || i === 1) [0, 1.5, 3].forEach((u) => vox(t + u * b, 65, 0.24, 0.24)); }
    const C = '7 9m 7 0 0 7 0 7 0 7 2m 0 7 0 0 0 0 9m 7 0 9m 9m 7 0 7 7 0 5 0 2m 7 0'.split(' ').map((c) => [parseInt(c, 10), /m/.test(c) ? 3 : 4]), at = (t) => C[Math.max(0, Math.min(31, Math.floor((t / b - 8) / 2 + 1e-6)))]; // a chord every two beats
    C.forEach(([r, th], i) => { const t = (8 + i * 2) * b, lo = 41 + r - (r > 6 ? 12 : 0), ch = [0, th, 7, 12].map((x) => lo + 12 + x); if (i === 14 || i === 15) return; k.bass(t, lo, 0.3, 0.42); k.bass(t + b * 1.5, lo + 7, 0.2, 0.28); [0, 0.75, 1, 1.5].forEach((u, j) => ch.forEach((m, z) => k.pluck(t + u * b + z * 0.012, m + 12, 0.14, j % 2 ? 0.07 : 0.1))); });
    const choir = (t, m, n, v) => { const [r, th] = at(t), pcs = [r, r + th, r + 7].map((x) => (65 + x) % 12), o = [m]; for (let x = m - 3; x > m - 13 && o.length < 3; x--) if (pcs.includes(((x % 12) + 12) % 12)) o.push(x); o.forEach((x, j) => vox(t, x, n, j ? v * 0.62 : v)); }; // the answer is sung in chords
    const call = read("5 5 6 5 3 - - . 1' 1' 7 6 5 - - . 5 5 6 5 2' - 1' - 5 6 5 3 1 - - .", 7), all = read("1' - 1' 6 5 - - . 6 6 1' 6 5 - - . 7 7 2' 7 5 - 4 - 3 5 4 2 1 - - .", 7);
    line(call, b, (t, d, n) => { const u = Math.floor(t / b / 8) * 8; if (Math.floor(t / b / 4) % 2 === 0) vox(8 * b + t, s(d), n * 0.95, 0.3); else choir(8 * b + t, s(d), n * 0.95, 0.24); }); line(all, b, (t, d, n) => { choir(40 * b + t, s(d), n * 0.95, 0.26); k.flute(40 * b + t, s(d) + 12, n * 0.9, 0.1); });
  } };
}
