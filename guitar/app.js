{
  const { OPEN, NAMES, LEVELS, EX, SHAPES, parse, chord } = Course;
  const $ = id => document.getElementById(id);
  const SPD = ['ช้า', 'กลาง', 'เร็ว'], FINGER = ['', 'นิ้วชี้', 'นิ้วกลาง', 'นิ้วนาง', 'นิ้วก้อย'];
  const ART = { h: 'ตอกสาย', p: 'เกี่ยวสาย', s: 'สไลด์มา', t: 'แท็ปมือขวา', b: 'ดันสาย', r: 'ดันแล้วปล่อย' };
  const KEY = 'solo-step-v1';

  /* ---- ความคืบหน้า ---- */
  let S = { cur: EX[0].id, spd: 0, done: {}, mine: [] };
  const all = () => EX.concat(S.mine), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const own = (id, name, t, bpm) => ({ id, name, t, sub: 4, bpm: [.5, .75, 1].map(k => Math.round(bpm * k)), full: bpm, how: ['เริ่มที่ความเร็วช้า ซึ่งเท่ากับครึ่งหนึ่งของต้นฉบับ', 'แตะทีละห้องเพื่อวนจนคล่อง แล้วค่อยต่อกัน', 'เทียบกับเพลงจริง ถ้าโน้ตไหนไม่ตรงให้เชื่อหูตัวเอง'], bad: 'เทคนิคดันสาย สไลด์ และวิเบรโตในต้นฉบับจะแสดงเป็นโน้ตธรรมดา ต้องฟังแล้วเติมเอง' });
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o && o.done) {
      S = { cur: o.cur, spd: [0, 1, 2].includes(o.spd) ? o.spd : 0, done: o.done, mine: (o.mine || []).map(m => { parse(m.t); return own(m.id, m.name, m.t, +m.full); }) };
      if (!all().some(e => e.id === o.cur)) S.cur = EX[0].id;
    }
  } catch (e) { console.warn('อ่านความคืบหน้าไม่ได้', e); }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...S, mine: S.mine.map(({ id, name, t, full }) => ({ id, name, t, full })) })); return true; }
    catch (e) { console.warn('บันทึกไม่ได้', e); return false; }
  };
  const has = (id, k) => !!(S.done[id] && S.done[id][k]);

  /* ---- แบบฝึกที่เปิดอยู่ ---- */
  let ex, ev, bars, per, lo, hi, pos, idx = -1, loopBar = -1, run = null;
  const midi = n => OPEN[n.s] + n.f, nm = m => NAMES[m % 12];
  const chordAt = at => ex.ch ? ex.ch[Math.floor(at / per) % ex.ch.length] : null;
  const finger = n => n.art === 't' || !pos || n.f - pos > 3 ? 0 : n.f - pos + 1;

  function load(id) {
    stop();
    ex = all().find(e => e.id === id); S.cur = id; save();
    const p = parse(ex.t); ev = p.events; per = ex.sub * 4; bars = p.steps / per; loopBar = -1; idx = -1;
    const fr = ev.flatMap(e => e.notes.map(n => n.f)), mn = Math.min(...fr), mx = Math.max(...fr);
    pos = mx - mn <= 3 ? mn : 0; // บอกเลขนิ้วเฉพาะท่าที่มือไม่ต้องย้ายตำแหน่ง
    lo = Math.max(1, mn - 1); hi = Math.max(mx + 1, lo + 5);
    const i = all().indexOf(ex), L = LEVELS[ex.level];
    $('lv').textContent = L ? `ด่าน ${ex.level + 1} ${L.name}` : 'เพลงของฉัน';
    $('title').textContent = ex.name;
    $('prev').disabled = !i; $('next').disabled = i === all().length - 1;
    $('how').innerHTML = ex.how.map(x => `<li>${x}</li>`).join('');
    $('bad').textContent = ex.bad; $('msg').textContent = '';
    neck(); tab(); speed(); path(); show(-1);
  }

  /* ---- คอกีตาร์ ---- */
  let FW = 100; const SH = 34, X0 = 34, Y0 = 26;
  const nx = f => X0 + (f - lo + .5) * FW, ny = s => Y0 + (s - 1) * SH;
  function neck() {
    FW = innerWidth < 600 ? 56 : 100; // จอแคบ: ช่องเฟรตแคบลง จุดจะใหญ่ขึ้น
    const n = hi - lo + 1, W = X0 + n * FW + 6, H = Y0 + 5 * SH + 46;
    let h = `<rect x="${X0}" y="${Y0 - 14}" width="${n * FW}" height="${5 * SH + 28}" fill="#4d2c21"/>`;
    for (let f = lo; f <= hi; f++) {
      if ([3, 5, 7, 9, 15, 17, 19].includes(f)) h += `<circle cx="${nx(f)}" cy="${Y0 + 2.5 * SH}" r="8" fill="#c9b7a4" opacity=".55"/>`;
      if (f === 12) h += [1.5, 3.5].map(k => `<circle cx="${nx(f)}" cy="${Y0 + k * SH}" r="8" fill="#c9b7a4" opacity=".55"/>`).join('');
      h += `<text x="${nx(f)}" y="${H - 6}" text-anchor="middle" font-size="17" fill="#f0ded6">${f}</text>`;
    }
    for (let i = 0; i <= n; i++) h += `<line x1="${X0 + i * FW}" x2="${X0 + i * FW}" y1="${Y0 - 14}" y2="${Y0 + 5 * SH + 14}" stroke="#c4bcb5" stroke-width="4"/>`;
    for (let s = 1; s <= 6; s++) h += `<text x="12" y="${ny(s) + 6}" text-anchor="middle" font-size="17" fill="#f0ded6">${nm(OPEN[s])}</text><line class="str" id="s${s}" x1="${X0}" x2="${X0 + n * FW}" y1="${ny(s)}" y2="${ny(s)}" stroke-width="${1 + s * .45}"/>`;
    const seen = new Set();
    for (const e of ev) for (const o of e.notes) {
      const k = o.s + '-' + o.f; if (seen.has(k)) continue; seen.add(k);
      h += `<g class="ghost" id="g${k}"><circle cx="${nx(o.f)}" cy="${ny(o.s)}" r="14" style="fill:#4d2c21"/><text x="${nx(o.f)}" y="${ny(o.s) + 5}" text-anchor="middle" font-size="15">${nm(midi(o))}</text></g>`;
    }
    h += '<g id="hits"></g>';
    for (let s = 1; s <= 6; s++) for (let f = lo; f <= hi; f++) h += `<rect class="tap" data-s="${s}" data-f="${f}" x="${nx(f) - FW / 2}" y="${ny(s) - SH / 2}" width="${FW}" height="${SH}" fill="transparent"/>`;
    $('neck').setAttribute('viewBox', `0 0 ${W} ${H}`); $('neck').innerHTML = h;
  }
  function hit(notes) {
    $('hits').innerHTML = notes.map(n => {
      const x = nx(n.f), y = ny(n.s), g = finger(n), b = n.bend ? `<path d="M${x + 22} ${y + 8}q16 0 16 -26m-6 8l6 -9l6 9" fill="none" stroke="#fff" stroke-width="3"/>` : '';
      return `<g class="hit"><circle class="dot" cx="${x}" cy="${y}" r="20"/><text class="nm" x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700">${nm(midi(n))}</text>${g ? `<circle cx="${x - 24}" cy="${y - 11}" r="11" fill="#fff"/><text x="${x - 24}" y="${y - 5}" text-anchor="middle" font-size="16" font-weight="700" fill="#3d2119">${g}</text>` : ''}${b}</g>`;
    }).join('');
    for (const n of notes) { const l = $('s' + n.s); l.classList.remove('on'); l.getBoundingClientRect(); l.classList.add('on'); }
  }

  /* ---- แสดงโน้ตลำดับที่ i ทุกส่วนของจอพร้อมกัน ---- */
  function show(i) {
    idx = i;
    document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    document.querySelectorAll('.next').forEach(e => e.classList.remove('next'));
    const nxt = ev[loopBar < 0 ? (i + 1) % ev.length : nextIn(i)];
    if (nxt) for (const n of nxt.notes) $('g' + n.s + '-' + n.f).classList.add('next');
    if (i < 0) {
      $('hits').innerHTML = '';
      const n = ev[0].notes[0];
      $('note').textContent = nm(midi(n)); $('say').textContent = `โน้ตแรก: สาย ${n.s} เฟรต ${n.f}`;
      $('rel').textContent = 'กด “เล่นให้ดู” เพื่อดูและฟัง หรือแตะบนคอกีตาร์เพื่อลองเสียง';
      chordPic(chordAt(0)); return;
    }
    const e = ev[i], n = e.notes[0], c = chordAt(e.at);
    hit(e.notes);
    document.querySelectorAll(`[data-i="${i}"]`).forEach(x => x.classList.add('lit'));
    $('note').textContent = e.notes.map(o => nm(midi(o))).join(' + ');
    $('say').textContent = [FINGER[finger(n)], `สาย ${n.s} เฟรต ${n.f}`, n.art && ART[n.art], n.bend && `ให้ถึงเสียง ${nm(midi(n) + n.bend)}`, n.vib && 'ใส่วิเบรโต'].filter(Boolean).join(' ');
    let rel = '';
    if (c) {
      const k = chord(c), j = k.pcs.indexOf((midi(n) + n.bend) % 12);
      rel = j < 0 ? `โน้ตทางผ่านบนคอร์ด ${c}` : `เป็นเสียง ${[1, 3, 5, 7][j]} ของคอร์ด ${c}`;
    }
    $('rel').textContent = rel; chordPic(c);
  }
  const inBar = b => ev.map((e, i) => i).filter(i => Math.floor(ev[i].at / per) === b);
  const nextIn = i => { const a = inBar(loopBar); return a.length ? a[(a.indexOf(i) + 1) % a.length] : -1; };

  let drawn;
  function chordPic(c) {
    if (c === drawn) return; drawn = c;
    if (!c) { $('chord').innerHTML = ''; $('chord').setAttribute('aria-label', 'ไม่มีคอร์ด'); return; }
    const [fr, fi] = SHAPES[c], x = i => 16 + i * 20, y = f => 46 + f * 26;
    let h = `<text x="66" y="20" text-anchor="middle" font-size="20" font-weight="700">${c}</text><rect x="14" y="43" width="104" height="5" fill="currentColor"/>`;
    for (let i = 0; i < 6; i++) h += `<line x1="${x(i)}" x2="${x(i)}" y1="46" y2="${y(4)}" stroke="currentColor" stroke-width="1.5"/>`;
    for (let f = 1; f <= 4; f++) h += `<line x1="16" x2="116" y1="${y(f)}" y2="${y(f)}" stroke="currentColor" stroke-width="1.5"/>`;
    [...fr].forEach((f, i) => {
      h += +f ? `<circle cx="${x(i)}" cy="${y(+f - .5)}" r="10" fill="#c22d21"/><text x="${x(i)}" y="${y(+f - .5) + 5}" text-anchor="middle" font-size="14" font-weight="700" style="fill:#fff">${fi[i]}</text>`
        : `<text x="${x(i)}" y="39" text-anchor="middle" font-size="14">${f === 'x' ? '×' : '○'}</text>`;
    });
    $('chord').innerHTML = h; $('chord').setAttribute('aria-label', 'รูปคอร์ด ' + c);
  }

  /* ---- แท็บแบบบล็อก: กว้าง = ยาว ---- */
  function tab() {
    const W = $('tab').clientWidth; if (!W) return;
    const beats = [16, 8, 4, 2, 1].find(b => W / (b * ex.sub) >= 21) || 1, cols = beats * ex.sub;
    const total = bars * per, rows = Math.ceil(total / cols), w = (W - 2) / Math.min(cols, total), G = 24, RH = G * 6 + 44;
    const y = (r, s) => r * RH + 28 + (s - 1) * G + G / 2;
    let h = '';
    for (let r = 0; r < rows; r++) {
      const a = r * cols, b = Math.min(total, a + cols);
      for (let k = Math.floor(a / per); k * per < b; k++) {
        const x1 = (Math.max(a, k * per) - a) * w + 1, x2 = (Math.min(b, (k + 1) * per) - a) * w + 1;
        h += `<rect class="bg${k === loopBar ? ' sel' : ''}" data-b="${k}" x="${x1}" y="${r * RH + 4}" width="${x2 - x1}" height="${RH - 14}"/>`;
        if (k * per >= a) h += `<text x="${x1 + 6}" y="${r * RH + 21}" font-size="14" fill="var(--soft)" pointer-events="none">ห้อง ${k + 1}${ex.ch ? ' คอร์ด ' + chordAt(k * per) : ''}</text>`;
        h += `<line x1="${x1}" x2="${x1}" y1="${y(r, 1)}" y2="${y(r, 6)}" stroke="var(--soft)" stroke-width="${k * per >= a ? 2 : 0}"/>`;
      }
      for (let s = 1; s <= 6; s++) h += `<line x1="1" x2="${(b - a) * w + 1}" y1="${y(r, s)}" y2="${y(r, s)}" stroke="var(--line)" stroke-width="1.5" pointer-events="none"/>`;
    }
    ev.forEach((e, i) => {
      // โน้ตที่ยาวข้ามบรรทัดบนจอแคบ ให้แบ่งเป็นหลายท่อน
      for (let at = e.at; at < e.at + e.len;) {
        const r = Math.floor(at / cols), end = Math.min(e.at + e.len, (r + 1) * cols), x = (at - r * cols) * w + 2, bw = (end - at) * w - 3;
        for (const n of e.notes) {
          h += `<rect class="bk" data-i="${i}" x="${x}" y="${y(r, n.s) - 10}" width="${bw}" height="20" rx="5" pointer-events="none"/>`;
          if (at === e.at) {
            const mk = { h: 'h', p: 'p', s: '/', t: 'T', b: '↑', r: '↑↓' }[n.art] || '', tx = n.f + (n.vib && bw > 40 ? ' ~' : '');
            h += `<text class="fr" data-i="${i}" x="${x + (bw > 34 ? 6 : bw / 2)}" y="${y(r, n.s) + 5}" ${bw > 34 ? '' : 'text-anchor="middle"'} font-size="14" pointer-events="none">${bw > 34 ? tx + ' ' + mk : tx}</text>`;
            if (mk && bw <= 34) h += `<text x="${x + bw / 2}" y="${y(r, n.s) - 11}" text-anchor="middle" font-size="13" fill="var(--ink)" pointer-events="none">${mk}</text>`;
          }
        }
        at = end;
      }
    });
    $('tab').setAttribute('height', rows * RH); $('tab').innerHTML = h;
    $('loop').textContent = loopBar < 0 ? 'แตะห้องไหนเพื่อวนเฉพาะห้องนั้น' : `กำลังวนห้อง ${loopBar + 1} แตะอีกครั้งเพื่อเล่นทั้งหมด`;
    if (idx >= 0) document.querySelectorAll(`[data-i="${idx}"]`).forEach(x => x.classList.add('lit'));
  }

  function speed() {
    $('spd').innerHTML = SPD.map((n, k) => `<button data-k="${k}" aria-pressed="${k === S.spd}">${n}</button>`).join('');
    $('bpm').textContent = ex.bpm[S.spd] + ' ครั้งต่อนาที';
    $('done').textContent = has(ex.id, S.spd) ? `เล่นได้แล้วที่ความเร็ว${SPD[S.spd]} (แตะเพื่อยกเลิก)` : `ฉันเล่นได้แล้วที่ความเร็ว${SPD[S.spd]}`;
  }
  function path() {
    const open = new Set([...document.querySelectorAll('#path details[open]')].map(d => +d.dataset.l)); open.add(ex.level);
    $('path').innerHTML = LEVELS.map(l => {
      const ok = l.ex.filter(e => has(e.id, 0) || has(e.id, 1) || has(e.id, 2)).length;
      return `<details data-l="${l.id}" ${open.has(l.id) ? 'open' : ''}><summary>${l.id + 1}. ${l.name}<span>ผ่าน ${ok} จาก ${l.ex.length}</span></summary><p style="margin-bottom:10px">${l.aim}</p>${l.ex.map(e => `<button class="ex" data-id="${e.id}" aria-current="${e === ex}"><span>${e.name}</span><span class="pips" role="img" aria-label="ผ่าน ${SPD.filter((_, k) => has(e.id, k)).join(' ') || 'ยังไม่มี'}">${SPD.map((_, k) => `<i class="${has(e.id, k) ? 'y' : ''}"></i>`).join('')}</span></button>`).join('')}</details>`;
    }).join('');
    $('mine').innerHTML = S.mine.map(e => `<div style="display:flex;gap:8px"><button class="ex" data-id="${esc(e.id)}" aria-current="${e === ex}">${esc(e.name)}</button><button data-del="${esc(e.id)}" style="flex:none;margin-bottom:6px">ลบ</button></div>`).join('');
  }

  /* ---- เล่น: ตั้งเวลาเสียงล่วงหน้าทีละจังหวะ แล้วให้ภาพตามนาฬิกาเสียง ---- */
  function sound(i, t, step) {
    const e = ev[i], p = ev[i - 1];
    for (const n of e.notes) {
      const q = n.art === 's' && p && p.notes.find(z => z.s === n.s);
      Sound.note(midi(n), t, e.len * step, { bend: n.bend, release: n.art === 'r', vib: n.vib, from: q ? q.f - n.f : 0, soft: 'hps'.includes(n.art) && !!n.art });
    }
  }
  async function play() {
    if (run) return stop();
    const me = run = { q: [] }; $('play').textContent = 'หยุด';
    try { await Sound.init().resume(); }
    catch (e) { stop(); $('msg').textContent = 'เปิดเสียงไม่ได้ ลองแตะปุ่มเล่นอีกครั้ง'; return; }
    if (run !== me) return;
    Sound.open();
    me.t = Sound.ctx.currentTime + .12; me.b = -4; // นับ 4 ก่อนเข้า
    const from = () => loopBar < 0 ? 0 : loopBar * 4, to = () => loopBar < 0 ? bars * 4 : loopBar * 4 + 4;
    const fill = () => {
      while (me.t < Sound.ctx.currentTime + .2) {
        const beat = 60 / ex.bpm[S.spd], step = beat / ex.sub;
        if (me.b < 0) { Sound.click(me.t, me.b === -4); me.q.push({ t: me.t, count: me.b + 5 }); me.t += beat; if (++me.b === 0) me.b = from(); continue; }
        if (me.b < from() || me.b >= to()) me.b = from();
        const a = me.b * ex.sub;
        if ($('o-click').checked) Sound.click(me.t, me.b % 4 === 0);
        if ($('o-band').checked && ex.ch && me.b % 2 === 0) Sound.chord(chord(chordAt(a)), me.t, beat * 1.9);
        ev.forEach((e, i) => {
          if (e.at < a || e.at >= a + ex.sub) return;
          const t = me.t + (e.at - a) * step;
          if ($('o-gtr').checked) sound(i, t, step);
          me.q.push({ t, i });
        });
        me.t += beat; me.b++;
      }
    };
    const draw = () => {
      if (run !== me) return;
      const now = Sound.ctx.currentTime - (Sound.ctx.outputLatency || 0);
      let x; while (me.q.length && me.q[0].t <= now) x = me.q.shift();
      if (x) { if (x.count) { show(-1); $('note').textContent = x.count; $('say').textContent = 'เตรียมตัว'; $('rel').textContent = ''; } else show(x.i); }
      me.raf = requestAnimationFrame(draw);
    };
    fill(); me.tm = setInterval(fill, 40); draw();
  }
  function stop() {
    if (!run) return;
    clearInterval(run.tm); cancelAnimationFrame(run.raf); run = null; Sound.close(); $('play').textContent = 'เล่นให้ดู';
  }
  async function once(fn) { // เสียงเดี่ยวจากการแตะ
    try { await Sound.init().resume(); } catch (e) { $('msg').textContent = 'เปิดเสียงไม่ได้ ลองแตะอีกครั้ง'; return; }
    if (!run) Sound.open();
    fn(Sound.ctx.currentTime + .02);
  }

  /* ---- ปุ่ม ---- */
  $('play').onclick = play;
  $('stepb').onclick = () => {
    stop();
    const i = loopBar < 0 ? (idx + 1) % ev.length : nextIn(idx);
    if (i < 0) return;
    const mine = ev;
    show(i); once(t => ev === mine && sound(i, t, Math.max(.7 / ev[i].len, 60 / ex.bpm[0] / ex.sub)));
  };
  $('spd').onclick = e => { const b = e.target.closest('button'); if (b) { S.spd = +b.dataset.k; save(); speed(); $('spd').children[S.spd].focus(); } };
  $('neck').onclick = e => {
    const d = e.target.dataset; if (!d.s) return;
    const n = { s: +d.s, f: +d.f, art: '', bend: 0 };
    if (!run) { hit([n]); $('note').textContent = nm(midi(n)); $('say').textContent = `สาย ${n.s} เฟรต ${n.f}`; $('rel').textContent = ''; }
    once(t => Sound.note(midi(n), t, 1.4));
  };
  $('tab').onclick = e => {
    const b = e.target.dataset.b; if (b === undefined) return;
    loopBar = +b === loopBar ? -1 : +b; if (!run) show(-1); tab();
  };
  $('prev').onclick = () => load(all()[all().indexOf(ex) - 1].id);
  $('next').onclick = () => load(all()[all().indexOf(ex) + 1].id);
  $('path').onclick = e => { const b = e.target.closest('.ex'); if (b) { load(b.dataset.id); scrollTo(0, 0); } };
  $('done').onclick = () => {
    const d = [0, 1, 2].map(k => has(ex.id, k)); d[S.spd] = !d[S.spd]; S.done[ex.id] = d;
    const ok = save(), on = d[S.spd];
    if (on && S.spd < 2) S.spd++;
    save(); speed(); path();
    $('msg').textContent = !ok ? 'เบราว์เซอร์นี้ไม่ยอมให้บันทึก ความคืบหน้าจะหายเมื่อปิดหน้า' : !on ? 'ยกเลิกแล้ว' : d.every(Boolean) ? 'ครบสามความเร็วแล้ว ไปบทถัดไปได้เลย' : `บันทึกแล้ว ลองต่อที่ความเร็ว${SPD[S.spd]}`;
  };
  $('mine').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.id) { load(b.dataset.id); scrollTo(0, 0); return; }
    if (b.textContent === 'ลบ') { b.textContent = 'แตะอีกครั้งเพื่อลบ'; return; }
    S.mine = S.mine.filter(m => m.id !== b.dataset.del); delete S.done[b.dataset.del];
    if (ex.id === b.dataset.del) load(EX[0].id); else { save(); path(); }
  };

  /* ---- แกะโน้ต (ทำในเครื่องทั้งหมด ไม่ส่งเสียงออก) ---- */
  const say = t => { $('smsg').textContent = t; };
  async function analyse(blob, st, secs, name) {
    say('กำลังแกะโน้ต…'); await new Promise(r => setTimeout(r, 30));
    let a;
    try { a = await Sound.init().decodeAudioData(await blob.arrayBuffer()); }
    catch (e) { return say('เปิดเสียงนี้ไม่ได้ ลองใช้ไฟล์ MP3 หรือ WAV'); }
    const from = Math.floor(st * a.sampleRate);
    if (from >= a.length) return say(`ไฟล์ยาวแค่ ${Math.floor(a.duration)} วินาที ให้เริ่มก่อนหน้านั้น`);
    const x = new Float32Array(Math.min(Math.floor(secs * a.sampleRate), a.length - from));
    for (let c = 0; c < a.numberOfChannels; c++) { const d = a.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[from + i] / a.numberOfChannels; }
    if (!x.some(v => Math.abs(v) > .004)) return say('ไม่ได้ยินเสียงเลย ตรวจว่าวิดีโอกำลังเล่น และเปิด “แชร์เสียงของแท็บ” ไว้');
    const { notes, clear } = Listen.transcribe(x, a.sampleRate);
    if (notes.length < 3) return say('จับโน้ตไม่ได้พอ ลองเลือกช่วงที่กีตาร์เล่นเดี่ยวชัด ๆ');
    const r = Listen.toTab(notes), id = 'my-' + Date.now();
    S.mine.push(own(id, name, r.t, r.bpm));
    S.spd = 0; load(id); scrollTo(0, 0);
    const warn = clear < .6 ? ' เสียงช่วงนี้น่าจะมีหลายเครื่องดนตรี ผลอาจผิดเยอะ' : '';
    say(`ได้ ${notes.length} โน้ต${warn}`); $('rel').textContent = `แกะได้ ${notes.length} โน้ต${warn}`;
  }
  const busy = async fn => {
    const bs = ['scan', 'tabcap', 'mic'].map($); stop(); bs.forEach(b => { b.disabled = true; });
    try { await fn(); } catch (e) { console.error(e); say('แกะโน้ตไม่สำเร็จ: ' + e.message); }
    finally { bs.forEach(b => { b.disabled = false; }); }
  };
  $('scan').onclick = () => {
    const f = $('file').files[0], st = Math.max(0, +$('from').value || 0);
    if (!f) return say('เลือกไฟล์เสียงหรือวิดีโอก่อน');
    if (f.size > 80e6) return say('ไฟล์ใหญ่เกิน 80 MB ให้ตัดเฉพาะช่วงโซโล่ก่อน');
    busy(() => analyse(f, st, +$('len').value, `${f.name.replace(/\.[^.]+$/, '').slice(0, 50)} (วินาทีที่ ${Math.floor(st)})`));
  };

  /* วิดีโอ YouTube ฝังในหน้า แล้วอัดเสียงจากแท็บนี้หรือไมค์ขณะเล่น */
  const videoId = u => (/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})(?![\w-])/.exec(u) || [])[1];
  $('yt').onchange = $('ytfrom').onchange = () => {
    const u = $('yt').value.trim(), id = videoId(u);
    $('video').innerHTML = '';
    if (!u) return say('');
    if (!id) return say('ลิงก์นี้ไม่ใช่วิดีโอ YouTube');
    const f = document.createElement('iframe');
    f.src = `https://www.youtube.com/embed/${id}?playsinline=1&start=${Math.max(0, Math.floor(+$('ytfrom').value || 0))}`;
    f.title = 'วิดีโอ YouTube'; f.allow = 'autoplay; encrypted-media; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    $('video').append(f); say('กดปุ่มฟังด้านล่าง แล้วกดเล่นวิดีโอ');
  };
  let rec = null;
  async function listen(get, denied) {
    if (window.top !== window) return say('หน้าตัวอย่างนี้ถูกจำกัดสิทธิ์การฟังเสียง ให้เปิดแอปจากเว็บจริงของคุณ');
    let st;
    try { st = await get(); }
    catch (e) { console.warn(e); return say(denied); }
    const tracks = st.getAudioTracks();
    if (!tracks.length) { st.getTracks().forEach(t => t.stop()); return say('ยังไม่ได้แชร์เสียง ลองใหม่แล้วเปิด “แชร์เสียงของแท็บ” ในหน้าต่างที่เด้งขึ้นมา'); }
    const secs = +$('len').value, parts = [];
    try {
      rec = new MediaRecorder(new MediaStream(tracks)); rec.ondataavailable = e => parts.push(e.data);
      const end = new Promise(r => { rec.onstop = r; }); let left = secs;
      const tick = () => say(`กำลังฟัง เหลือ ${left} วินาที กดเล่นวิดีโอได้เลย`);
      rec.start(); $('stoprec').hidden = false; tick();
      const tm = setInterval(() => { if (--left > 0) tick(); else if (rec.state !== 'inactive') rec.stop(); }, 1000);
      await end; clearInterval(tm);
    } finally { $('stoprec').hidden = true; st.getTracks().forEach(t => t.stop()); }
    const vf = $('video').firstChild; if (vf) vf.src = vf.src; // หยุดวิดีโอ
    await analyse(new Blob(parts, { type: rec.mimeType }), 0, secs + 2, `เพลงที่ฟังเมื่อ ${new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}`);
  }
  const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, md = navigator.mediaDevices;
  $('tabcap').hidden = !(md && md.getDisplayMedia);
  $('tabcap').onclick = () => busy(() => listen(() => md.getDisplayMedia({ video: true, audio: RAW, preferCurrentTab: true, selfBrowserSurface: 'include' }), 'ยังไม่ได้อนุญาตให้ฟังแท็บ ลองใหม่แล้วเลือกแท็บนี้'));
  $('mic').onclick = () => busy(() => listen(() => md.getUserMedia({ audio: RAW }), 'ใช้ไมโครโฟนไม่ได้ ให้อนุญาตไมโครโฟนในตั้งค่าเบราว์เซอร์'));
  $('stoprec').onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.closest('button,input,select,summary')) { e.preventDefault(); play(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  load(S.cur);
  let lastW = 0;
  const ro = new ResizeObserver(() => { const w = $('tab').clientWidth; if (w !== lastW) { lastW = w; neck(); tab(); if (!run) show(idx); } }); ro.observe($('tab'));
}
