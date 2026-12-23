const test = require('node:test'), assert = require('node:assert');
const { OPEN, EX, parse } = require('./curriculum.js');
const { transcribe, toTab } = require('./transcribe.js');
const SR = 44100;

/* สังเคราะห์สายกีตาร์จากแท็บ เพื่อเทียบผลแกะกับโน้ตจริง */
function render(id, bpm) {
  const e = EX.find(x => x.id === id), p = parse(e.t), st = 60 / bpm / e.sub;
  const out = new Float32Array(Math.ceil((p.steps * st + .3) * SR));
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  const want = p.events.map(v => {
    const m = OPEN[v.notes[0].s] + v.notes[0].f, f = 440 * 2 ** ((m - 69) / 12), n = Math.round(SR / f - .5);
    const len = Math.floor(v.len * st * .95 * SR), a = Math.floor(v.at * st * SR), d = new Float32Array(len);
    for (let i = 0; i < len; i++) { d[i] = i < n ? rnd() * .5 : .4985 * (d[i - n] + d[Math.max(0, i - n - 1)]); out[a + i] += d[i] * Math.min(1, (len - i) / 300); }
    return { t: v.at * st, midi: m };
  });
  return { out, want };
}
module.exports = { render };

for (const [id, bpm] of [['ex-five', 80], ['ex-pent1', 100], ['ex-amin3', 90], ['ex-altpick', 90]]) test('แกะโน้ต ' + id, () => {
  const { out, want } = render(id, bpm), got = transcribe(out, SR).notes;
  const hit = want.filter(w => got.some(g => g.midi === w.midi && Math.abs(g.t - w.t) < .06)).length;
  assert.ok(hit / want.length >= .95, `ถูก ${hit}/${want.length}`);
  assert.ok(got.length <= want.length * 1.05, `เกิน ${got.length}/${want.length}`);
  // แปลงเป็นแท็บแล้วต้องได้เสียงเดิม
  const p = parse(toTab(got).t);
  assert.equal(p.steps % 16, 0);
  assert.deepEqual(p.events.map(v => OPEN[v.notes[0].s] + v.notes[0].f), got.map(g => g.midi));
});

test('เสียงเงียบไม่ทำให้พัง', () => assert.equal(transcribe(new Float32Array(SR), SR).notes.length, 0));
