/* Sons synthétisés (Web Audio API) — zéro fichier audio, zéro dépendance. */
window.Sound = (function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("gs-sound-muted") === "1"; } catch (e) { muted = false; }

  let amb = null; // { osc1, osc2, gain, lfo, filter, theme }

  function ac() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === "suspended" && ctx.resume) { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  function tone(freq, dur, opts) {
    opts = opts || {};
    const c = ac();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = opts.type || "sine";
      o.frequency.value = freq;
      const t0 = c.currentTime + (opts.delay || 0);
      const peak = opts.vol != null ? opts.vol : 0.12;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  function noise(dur, opts) {
    opts = opts || {};
    const c = ac();
    if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = opts.freq || 2000;
      f.Q.value = opts.q || 1;
      const t0 = c.currentTime + (opts.delay || 0);
      g.gain.setValueAtTime(opts.vol != null ? opts.vol : 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(t0);
    } catch (e) {}
  }

  const S = {
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem("gs-sound-muted", muted ? "1" : "0"); } catch (e) {}
      if (muted) S.stopAmbience();
      return muted;
    },

    dice() {
      for (let i = 0; i < 4; i++) {
        noise(0.05, { freq: 1400 + Math.random() * 1800, q: 3, vol: 0.06, delay: i * 0.055 });
      }
      tone(220, 0.1, { type: "triangle", vol: 0.04, delay: 0.2 });
    },

    crit() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.35, { type: "triangle", vol: 0.1, delay: i * 0.09 });
      });
      noise(0.4, { freq: 600, q: 0.6, vol: 0.05, delay: 0.05 });
    },

    fail() {
      tone(392, 0.25, { type: "sawtooth", vol: 0.07 });
      tone(311.13, 0.3, { type: "sawtooth", vol: 0.07, delay: 0.15 });
      tone(233.08, 0.45, { type: "sawtooth", vol: 0.07, delay: 0.3 });
    },

    ping() {
      tone(880, 0.15, { type: "sine", vol: 0.1 });
      tone(1174.66, 0.25, { type: "sine", vol: 0.1, delay: 0.12 });
    },

    hit() {
      noise(0.12, { freq: 400, q: 0.8, vol: 0.12 });
      tone(110, 0.15, { type: "square", vol: 0.06 });
    },

    loot() {
      tone(1046.5, 0.12, { type: "triangle", vol: 0.08 });
      tone(1318.5, 0.18, { type: "triangle", vol: 0.08, delay: 0.08 });
    },

    /* Drone d'ambiance par thème de carte */
    AMBIENCES: {
      donjon:   { base: 55,  detune: 3.5, cutoff: 220, vol: 0.035 },
      caverne:  { base: 49,  detune: 4,   cutoff: 180, vol: 0.04  },
      plaine:   { base: 65.4, detune: 2,  cutoff: 320, vol: 0.03  },
      desert:   { base: 73.4, detune: 2.5, cutoff: 300, vol: 0.03 },
      neige:    { base: 58.3, detune: 2.2, cutoff: 260, vol: 0.03 }
    },

    setAmbience(theme) {
      S.stopAmbience();
      const c = ac();
      if (!c) return;
      const cfg = S.AMBIENCES[theme];
      if (!cfg) return;
      try {
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.linearRampToValueAtTime(cfg.vol, c.currentTime + 2.5);
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = cfg.cutoff;
        const o1 = c.createOscillator();
        o1.type = "sawtooth";
        o1.frequency.value = cfg.base;
        const o2 = c.createOscillator();
        o2.type = "sawtooth";
        o2.frequency.value = cfg.base * 2 + cfg.detune;
        const lfo = c.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.08;
        const lfoG = c.createGain();
        lfoG.gain.value = cfg.detune;
        lfo.connect(lfoG);
        lfoG.connect(o2.frequency);
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(c.destination);
        o1.start(); o2.start(); lfo.start();
        amb = { osc1: o1, osc2: o2, gain: g, lfo: lfo, theme: theme };
      } catch (e) { amb = null; }
    },

    stopAmbience() {
      if (!amb) return;
      try {
        if (ctx && amb.gain) {
          amb.gain.gain.cancelScheduledValues(ctx.currentTime);
          amb.gain.gain.setValueAtTime(amb.gain.gain.value || 0.0001, ctx.currentTime);
          amb.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
        }
        const a = amb;
        setTimeout(() => {
          try { a.osc1.stop(); } catch (e) {}
          try { a.osc2.stop(); } catch (e) {}
          try { a.lfo.stop(); } catch (e) {}
        }, 700);
      } catch (e) {}
      amb = null;
    }
  };

  return S;
})();
