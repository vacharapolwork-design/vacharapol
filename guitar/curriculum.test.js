// รัน: node --test guitar/
const test = require('node:test'), assert = require('node:assert');
const { SHAPES, OPEN, NAMES, SCALES, LEVELS, EX, JAMS, parse, chord } = require('./curriculum.js');

test('แบบฝึกทุกบทมีข้อมูลครบและ id ไม่ซ้ำ', () => {
  assert.equal(new Set(EX.map(e => e.id)).size, EX.length);
  for (const l of LEVELS) assert.equal(l.ex.length, l.id ? 5 : 6);
  for (const e of EX) {
    assert.ok(e.bpm[0] < e.bpm[1] && e.bpm[1] < e.bpm[2], e.id);
    assert.ok(e.how.length === 3 && e.bad, e.id);
  }
});

for (const e of EX) test('แท็บ ' + e.id, () => {
  const { events, steps } = parse(e.t), per = e.sub * 4, bars = steps / per;
  assert.ok(Number.isInteger(bars), `ไม่ครบห้อง: ${steps}/${per}`);
  if (e.ch) assert.ok(bars % e.ch.length === 0, 'คอร์ดไม่ลงตัวกับจำนวนห้อง');
  // ทุกห้องต้องเริ่มที่เส้นห้อง โน้ตไม่คร่อมห้อง
  for (const v of events) assert.ok(v.at % per + v.len <= per, `โน้ตคร่อมห้องที่ช่อง ${v.at}`);
  const root = NAMES.indexOf(e.scale[0]), ok = SCALES[e.scale[1]].iv.map(i => (root + i) % 12);
  let prev = null;
  for (const v of events) {
    for (const n of v.notes) {
      const m = OPEN[n.s] + n.f;
      for (const x of [m, m + n.bend]) assert.ok(ok.includes(x % 12), `${n.s}.${n.f} (${NAMES[x % 12]}) อยู่นอกสเกล`);
      if ('hps'.includes(n.art) && n.art) {
        const p = prev && prev.notes.find(q => q.s === n.s);
        assert.ok(p, `${n.s}.${n.f}${n.art} ไม่มีโน้ตก่อนหน้าบนสายเดียวกัน`);
        assert.ok(n.art === 'h' ? n.f > p.f : n.art === 'p' ? n.f < p.f : n.f !== p.f, `${p.f}${n.art}${n.f} ทิศผิด`);
      }
    }
    assert.equal(new Set(v.notes.map(n => n.s)).size, v.notes.length);
    prev = v;
  }
});

test('คอร์ดของแจมอ่านได้และเลื่อนคีย์ได้', () => {
  for (const j of JAMS) for (const c of j.ch) for (let k = 0; k < 12; k++) assert.ok(chord(c, k).pcs.length >= 3);
  assert.equal(chord('F#m', 3).name, 'Am');
});

test('รูปคอร์ดตรงกับโน้ตในคอร์ด และมีครบทุกคอร์ดในแบบฝึก', () => {
  for (const c of new Set(EX.flatMap(e => e.ch || []))) {
    assert.ok(SHAPES[c], 'ไม่มีรูปคอร์ด ' + c);
    const pcs = chord(c).pcs, got = new Set();
    [...SHAPES[c][0]].forEach((f, i) => { if (f !== 'x') { const p = (OPEN[6 - i] + +f) % 12; assert.ok(pcs.includes(p), c); got.add(p); } });
    assert.equal(got.size, pcs.length, c);
  }
});
