'use strict';
/* Tiny synthesised sound kit — no audio files, no network. */
const SND = (() => {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900;
    const g = ctx.createGain(); g.gain.value = vol || 0.1;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    swing() { noise(0.14, 0.10, 1400); },
    hit() { tone(180, 0.12, 'square', 0.08, 70); noise(0.08, 0.08, 500); },
    hurt() { tone(320, 0.18, 'sawtooth', 0.09, 140); },
    pickup() { tone(880, 0.12, 'sine', 0.10); setTimeout(() => tone(1320, 0.16, 'sine', 0.10), 70); },
    shard() { [1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.09), i * 80)); },
    beacon() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.11), i * 130)); },
    level() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 110)); },
    talk() { tone(660, 0.07, 'triangle', 0.06); },
    chest() { tone(523, 0.15, 'triangle', 0.1); setTimeout(() => tone(784, 0.25, 'triangle', 0.1), 120); },
    potion() { tone(500, 0.25, 'sine', 0.1, 900); },
    death() { tone(400, 0.6, 'sawtooth', 0.08, 60); },
    win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.11), i * 170)); },
  };
})();
