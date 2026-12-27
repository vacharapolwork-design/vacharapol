/* เสียงทั้งหมดสังเคราะห์ในเบราว์เซอร์ ไม่ใช้ไฟล์เสียง */
(function () {
  let ctx, bus, wood, cache = {};

  function init() {
    if (ctx) return ctx;
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: ดังแม้ปิดเสียงเรียกเข้า
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  /* ต่อสายเสียงชุดใหม่ทุกครั้งที่เริ่มเล่น เพื่อให้กดหยุดแล้วเงียบทันที */
  function open() {
    close();
    bus = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    bus.connect(comp).connect(ctx.destination);
    wood = ctx.createGain(); wood.gain.value = .55;
    const sh = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), c = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 2.6);
    sh.curve = c; lp.type = 'lowpass'; lp.frequency.value = 4200;
    wood.connect(sh).connect(lp).connect(bus);
  }
  function close() {
    if (!bus) return;
    const b = bus; bus = null;
    b.gain.setTargetAtTime(0, ctx.currentTime, .015);
    setTimeout(() => b.disconnect(), 200);
  }

  /* สายกีตาร์แบบ Karplus-Strong */
  function pluck(midi) {
    if (cache[midi]) return cache[midi];
    const sr = ctx.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), n = Math.max(2, Math.round(sr / f - .5));
    const buf = ctx.createBuffer(1, Math.floor(sr * 4), sr), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) d[i] = last = last * .45 + (Math.random() * 2 - 1) * .55;
    const damp = Math.pow(.001, 1 / (f * 3.6)); // ค่อย ๆ จางใน ~3.6 วินาที
    for (let i = n; i < d.length; i++) d[i] = damp * .5 * (d[i - n] + d[Math.max(0, i - n - 1)]);
    return cache[midi] = { buf, rate: f * (n + .5) / sr };
  }

  function note(midi, t, dur, o = {}) {
    const p = pluck(midi), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = p.buf;
    if (o.from || o.bend || o.vib) {
      const n = Math.max(24, Math.ceil(dur * 70)), curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1), sec = x * dur;
        let c = 0;
        if (o.from) c += o.from * Math.max(0, 1 - sec / Math.min(.12, dur * .5));
        if (o.bend) c += o.bend * Math.min(1, x / .3) * (o.release ? Math.min(1, Math.max(0, (.8 - x) / .25)) : 1);
        if (o.vib && x > .25) c += .3 * Math.sin((sec - dur * .25) * 2 * Math.PI * 5.2);
        curve[i] = p.rate * 2 ** (c / 12);
      }
      s.playbackRate.setValueCurveAtTime(curve, t, dur);
    } else s.playbackRate.value = p.rate;
    const v = o.soft ? .62 : 1;
    g.gain.setValueAtTime(o.soft ? 0 : v, t);
    if (o.soft) g.gain.linearRampToValueAtTime(v, t + .012);
    g.gain.setValueAtTime(v, t + dur * .94);
    g.gain.linearRampToValueAtTime(0, t + dur + .03);
    s.connect(g).connect(wood);
    s.start(t); s.stop(t + dur + .05);
  }

  function tone(type, f, t, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01);
    g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02);
  }
  const click = (t, strong) => tone('square', strong ? 1600 : 1100, t, .04, .1);
  function chord(c, t, dur) {
    const f = m => 440 * 2 ** ((m - 69) / 12);
    tone('triangle', f(36 + c.root), t, dur, .26);
    c.iv.forEach((i, k) => tone('triangle', f(48 + c.root + i), t + k * .012, dur, .07));
  }

  window.Sound = { init, open, close, note, click, chord, get ctx() { return ctx; }, get live() { return !!bus; } };
})();
