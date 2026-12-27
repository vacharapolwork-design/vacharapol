/* แกะโน้ตโซโล่ทีละเสียง (monophonic) จากคลื่นเสียง แล้วแปลงเป็นแท็บ
   ใช้ได้ดีกับกีตาร์เดี่ยว ๆ ไม่ได้แยกเครื่องดนตรีออกจากเพลงเต็มวง */
(function (root) {
  const OPEN = [0, 64, 59, 55, 50, 45, 40], SR = 22050, WIN = 600, HOP = 220, TMAX = 290, TMIN = 18;

  function resample(x, sr) {
    const k = sr / SR, out = new Float32Array(Math.floor(x.length / k));
    for (let i = 0; i < out.length; i++) {
      const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k));
      let s = 0; for (let j = a; j < b; j++) s += x[j];
      out[i] = s / (b - a);
    }
    return out;
  }

  /* YIN: หาคาบที่ซ้ำกันมากที่สุด คืนค่า midi แบบทศนิยม หรือ 0 ถ้าไม่ชัด */
  function yin(x, p, d) {
    let run = 0, tau = 0;
    d[0] = 1;
    for (let t = 1; t <= TMAX; t++) {
      let s = 0;
      for (let i = 0; i < WIN; i++) { const q = x[p + i] - x[p + i + t]; s += q * q; }
      run += s; d[t] = run ? s * t / run : 1;
    }
    for (let t = TMIN; t < TMAX; t++) if (d[t] < .16) { while (t + 1 < TMAX && d[t + 1] < d[t]) t++; tau = t; break; }
    if (!tau) return 0;
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a + c - 2 * b;
    return 69 + 12 * Math.log2(SR / (tau + (den ? (a - c) / (2 * den) : 0)) / 440);
  }

  /* คืนค่า { notes:[{t,dur,midi}], clear } โดย clear = สัดส่วนช่วงที่มีเสียงซึ่งจับระดับเสียงได้ชัด */
  function transcribe(raw, sr) {
    const x = resample(raw, sr), n = Math.floor((x.length - WIN - TMAX - 1) / HOP), d = new Float32Array(TMAX + 2);
    if (n < 5) return { notes: [], clear: 0 };
    const rms = new Float32Array(n), pit = new Int16Array(n);
    let top = 0;
    for (let i = 0; i < n; i++) {
      let s = 0; for (let j = 0; j < HOP * 2; j++) s += x[i * HOP + j] ** 2;
      rms[i] = Math.sqrt(s / (HOP * 2)); top = Math.max(top, rms[i]);
    }
    let loud = 0, ok = 0;
    for (let i = 0; i < n; i++) {
      if (rms[i] < top * .05 || rms[i] < .002) continue;
      loud++;
      const m = Math.round(yin(x, i * HOP, d));
      if (m >= 40 && m <= 86) { pit[i] = m; ok++; }
    }
    const dt = HOP / SR, notes = [];
    let cur = null, lastHit = -99;
    for (let i = 0; i < n; i++) {
      const hit = i > 2 && i - lastHit > 6 && rms[i] > top * .08 && rms[i] > rms[i - 3] * 1.45; // เสียงดีดใหม่
      if (hit) lastHit = i;
      if (cur && (hit && i - cur.a > 4 || pit[i] !== cur.m)) {
        // ยอมให้ระดับเสียงหลุดสั้น ๆ ได้ถ้ากลับมาเป็นโน้ตเดิม
        if (!hit && [1, 2, 3].some(k => pit[i + k] === cur.m)) continue;
        notes.push(cur); cur = null;
      }
      if (!cur && pit[i] && pit[i + 1] === pit[i] && pit[i + 2] === pit[i]) cur = { a: i, m: pit[i] };
      if (cur) cur.b = i + 1;
    }
    if (cur) notes.push(cur);
    return { notes: notes.filter(e => e.b - e.a >= 6).map(e => ({ t: e.a * dt, dur: (e.b - e.a) * dt, midi: e.m })), clear: loud ? ok / loud : 0 };
  }

  /* หาช่องจังหวะที่จุดเริ่มโน้ตลงตรงที่สุด */
  function grid(notes) {
    let best = null;
    for (let st = .085; st <= .25; st += .0005) {
      let e = 0;
      for (let i = 1; i < notes.length; i++) { const q = (notes[i].t - notes[i - 1].t) / st; e += Math.abs(q - Math.max(1, Math.round(q))); }
      const c = e / Math.max(1, notes.length - 1) - st * .25;
      if (!best || c < best.c) best = { c, st };
    }
    return best.st;
  }

  /* เลือกตำแหน่งบนคอให้มือซ้ายย้ายน้อยที่สุด */
  function frets(ms) {
    const opt = m => [1, 2, 3, 4, 5, 6].map(s => ({ s, f: m - OPEN[s] })).filter(o => o.f >= 0 && o.f <= 22);
    let row = null; const back = [];
    for (const m of ms) {
      const next = opt(m).map(o => {
        const own = (o.f === 0 ? 1.5 : 0) + Math.max(0, 5 - o.f) * .12 + Math.max(0, o.f - 12) * .15;
        if (!row) return { o, c: own, p: -1 };
        let c = Infinity, p = 0;
        row.forEach((r, i) => { const df = Math.abs(r.o.f - o.f), v = r.c + df * .3 + Math.max(0, df - 3) * 1.2 + Math.abs(r.o.s - o.s) * .35; if (v < c) { c = v; p = i; } });
        return { o, c: c + own, p };
      });
      back.push(next); row = next;
    }
    let k = row.reduce((a, r, i) => r.c < row[a].c ? i : a, 0);
    const out = [];
    for (let i = back.length - 1; i >= 0; i--) { out.unshift(back[i][k].o); k = back[i][k].p; }
    return out;
  }

  /* คืนค่าแท็บรูปแบบเดียวกับหลักสูตร (4 ช่องต่อจังหวะ) */
  function toTab(notes) {
    const st = grid(notes), pos = frets(notes.map(n => n.midi)), at = [0];
    for (let i = 1; i < notes.length; i++) at.push(at[i - 1] + Math.max(1, Math.round((notes[i].t - notes[i - 1].t) / st)));
    const toks = []; let end = 0;
    notes.forEach((n, i) => {
      const gap = i + 1 < notes.length ? at[i + 1] - at[i] : Math.max(1, Math.round(n.dur / st));
      const len = Math.min(gap, Math.max(1, Math.round(n.dur / st + .3)));
      toks.push(`${pos[i].s}.${pos[i].f}:${len}`); if (gap > len) toks.push('-:' + (gap - len));
      end = at[i] + gap;
    });
    if (end % 16) toks.push('-:' + (16 - end % 16));
    return { t: toks.join(' '), bpm: Math.round(15 / st) };
  }

  const api = { transcribe, toTab };
  if (typeof module !== 'undefined') module.exports = api; else root.Listen = api;
})(this);
