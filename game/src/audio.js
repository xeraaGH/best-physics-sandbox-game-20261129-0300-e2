// Chainworks audio — every sound is synthesised with WebAudio, no audio files.
// The context starts on the first user gesture; headless runs never touch it.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch { return null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise(dur, vol, filterFreq, type) {
    if (!ensure()) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = type || 'lowpass';
      f.frequency.value = filterFreq || 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.25, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t);
    } catch { /* ignore */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    click() { tone(660, 0.06, 'square', 0.12); },
    place() { tone(320, 0.09, 'triangle', 0.2, 180); noise(0.05, 0.12, 2400, 'highpass'); },
    clack(strength) {
      const v = Math.min(0.4, 0.08 + strength * 0.0009);
      noise(0.07, v, 1800, 'bandpass');
      tone(180 + Math.random() * 60, 0.05, 'triangle', v * 0.5, 90);
    },
    thud() { tone(90, 0.16, 'sine', 0.3, 45); noise(0.1, 0.18, 500); },
    boom() {
      tone(70, 0.7, 'sine', 0.5, 28);
      noise(0.6, 0.5, 900);
      tone(220, 0.25, 'sawtooth', 0.12, 55);
    },
    bell() {
      tone(1244, 1.4, 'sine', 0.22);
      tone(1866, 1.0, 'sine', 0.1);
      tone(830, 0.9, 'sine', 0.08);
    },
    spring() { tone(240, 0.22, 'sine', 0.2, 720); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.35, 'triangle', 0.2), i * 110);
      });
    },
    tick() { tone(880, 0.05, 'square', 0.08); },
  };
}
