/* Sons : effets synthétisés (Web Audio) + ambiances en fichiers WAV assets/audio/ (v8.0).
   Fallback automatique sur drone synthétisé si un fichier ne se charge pas. */
window.Sound = (function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("gs-sound-muted") === "1"; } catch (e) { muted = false; }

  let amb = null;   // { audio, themeKey, weatherKey, fallback:{osc1,osc2,gain,lfo} }
  let wet = null;   // couche météo { audio, gain, key }
  let ambCtx = null; // contexte ("dm:<id>", "pl:<id>", "home") — l'ambiance s'arrête quand il change
  const spatial = {}; // ambiances liées aux jetons : clé -> boucle { audio, file, vol }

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
      if (muted) { S.stopAmbience(); }
      else if (S.__lastTheme) { S.setAmbience(S.__lastTheme, S.__lastWeather, S.__lastCtx); }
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

    /* ===== v9.0 — Bruitages d'actions (synthèse Web Audio, utilisables par le MJ) ===== */
    roar() {
      const c = ac();
      if (!c) return;
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 900;
        o.type = "sawtooth";
        o.frequency.setValueAtTime(170, c.currentTime);
        o.frequency.exponentialRampToValueAtTime(52, c.currentTime + 0.9);
        const lfo = c.createOscillator();
        lfo.frequency.value = 21;
        const lg = c.createGain();
        lg.gain.value = 28;
        lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.0);
        o.connect(f); f.connect(g); g.connect(c.destination);
        o.start(); lfo.start();
        o.stop(c.currentTime + 1.1); lfo.stop(c.currentTime + 1.1);
      } catch (e) {}
    },

    sword() {
      noise(0.09, { freq: 4500, q: 1.2, vol: 0.1 });
      noise(0.18, { freq: 1700, q: 2, vol: 0.08, delay: 0.06 });
      tone(1900, 0.1, { type: "sine", vol: 0.035, delay: 0.02 });
    },

    fireball() {
      noise(0.7, { freq: 320, q: 0.5, vol: 0.16 });
      noise(0.25, { freq: 1300, q: 0.8, vol: 0.1, delay: 0.05 });
      tone(92, 0.5, { type: "sine", vol: 0.1 });
      tone(58, 0.8, { type: "sawtooth", vol: 0.06, delay: 0.12 });
    },

    steps() {
      for (let i = 0; i < 4; i++) {
        noise(0.06, { freq: 250, q: 1.4, vol: 0.09, delay: i * 0.28 });
        tone(72, 0.07, { type: "sine", vol: 0.05, delay: i * 0.28 });
      }
    },

    door() {
      tone(140, 0.5, { type: "sawtooth", vol: 0.05 });
      tone(98, 0.6, { type: "sawtooth", vol: 0.05, delay: 0.12 });
      noise(0.35, { freq: 340, q: 1.2, vol: 0.09, delay: 0.42 });
      tone(62, 0.25, { type: "square", vol: 0.1, delay: 0.74 });
    },

    coin() {
      [1420, 1820, 2240].forEach((f, i) => {
        tone(f, 0.1, { type: "triangle", vol: 0.07, delay: i * 0.05 });
      });
      tone(2680, 0.2, { type: "sine", vol: 0.04, delay: 0.16 });
    },

    /* Catalogue des effets jouables depuis le panneau MJ */
    SFX: [
      { key: "roar", label: "Rugissement" },
      { key: "sword", label: "Frappe d'épée" },
      { key: "fireball", label: "Boule de feu" },
      { key: "steps", label: "Pas qui approchent" },
      { key: "door", label: "Porte qui grince" },
      { key: "coin", label: "Pièces d'or" },
      { key: "dice", label: "Lancer de dés" },
      { key: "crit", label: "Coup critique" },
      { key: "fail", label: "Échec" },
      { key: "ping", label: "Ping" },
      { key: "hit", label: "Impact" },
      { key: "loot", label: "Trésor" },
      { key: "horn", label: "Cor de guerre" },
      { key: "bellToll", label: "Cloche" },
      { key: "page", label: "Parchemin" },
      { key: "bigstep", label: "Pas de géant" },
    ],

    horn() {
      try {
        const C = window.__gsSfxCtx || (window.__gsSfxCtx = new (window.AudioContext || window.webkitAudioContext)());
        const t = C.currentTime, o = C.createOscillator(), g = C.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(220, t);
        o.frequency.linearRampToValueAtTime(330, t + .35);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.22, t + .09);
        g.gain.exponentialRampToValueAtTime(.001, t + .9);
        o.connect(g).connect(C.destination); o.start(t); o.stop(t + .95);
      } catch (e) {}
    },

    bellToll() {
      try {
        const C = window.__gsSfxCtx || (window.__gsSfxCtx = new (window.AudioContext || window.webkitAudioContext)());
        const t = C.currentTime;
        [[440, .16], [443, .1], [880, .05]].forEach(p => {
          const o = C.createOscillator(), g = C.createGain();
          o.type = "sine"; o.frequency.value = p[0];
          g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(p[1], t + .02);
          g.gain.exponentialRampToValueAtTime(.001, t + 1.7);
          o.connect(g).connect(C.destination); o.start(t); o.stop(t + 1.8);
        });
      } catch (e) {}
    },

    page() {
      try {
        const C = window.__gsSfxCtx || (window.__gsSfxCtx = new (window.AudioContext || window.webkitAudioContext)());
        const t = C.currentTime, n = Math.floor(C.sampleRate * .28);
        const b = C.createBuffer(1, n, C.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
        const src = C.createBufferSource(); src.buffer = b;
        const f = C.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3200; f.Q.value = .8;
        const g = C.createGain(); g.gain.value = .18;
        src.connect(f).connect(g).connect(C.destination); src.start(t);
      } catch (e) {}
    },

    bigstep() {
      try {
        const C = window.__gsSfxCtx || (window.__gsSfxCtx = new (window.AudioContext || window.webkitAudioContext)());
        const t = C.currentTime, o = C.createOscillator(), g = C.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(70, t);
        o.frequency.exponentialRampToValueAtTime(38, t + .28);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.3, t + .03);
        g.gain.exponentialRampToValueAtTime(.001, t + .45);
        o.connect(g).connect(C.destination); o.start(t); o.stop(t + .5);
      } catch (e) {}
    },

    play(key) {
      if (typeof this[key] === "function") {
        try { this[key](); } catch (e) {}
      }
    },

    /* ===== v8.0 — Ambiances réelles (fichiers WAV en boucle + fondu) ===== */
    AMBIENCE_FILES: {
      donjon:  "assets/audio/amb-donjon.wav",
      caverne: "assets/audio/amb-caverne.wav",
      plaine:  "assets/audio/amb-plaine.wav",
      desert:  "assets/audio/amb-desert.wav",
      neige:   "assets/audio/amb-neige.wav",
          village: "assets/audio/amb-village.wav",
      temple:  "assets/audio/amb-temple.wav",
      marais:  "assets/audio/amb-marais.wav",
      feu:     "assets/audio/amb-feu.wav",
    },
    AMBIENCE_NAMES: {
      donjon: "Donjon", caverne: "Caverne", plaine: "Plaine", desert: "Désert", neige: "Neige",
      village: "Village (brouhaha)", temple: "Temple (chœur)", marais: "Marais", feu: "Feu de camp",
    },
    WEATHER_FILES: {
      pluie: "assets/audio/amb-pluie.wav",
      orage: "assets/audio/amb-orage.wav",
      nuit: "assets/audio/amb-nuit.wav",
      crepuscule: "assets/audio/amb-crepuscule.wav",
      neige: "assets/audio/amb-neige.wav",
    },
    /* Drone de secours (identique à v6, si fichier indisponible) */
    AMBIENCES: {
      donjon:   { base: 55,  detune: 3.5, cutoff: 220, vol: 0.035 },
      caverne:  { base: 49,  detune: 4,   cutoff: 180, vol: 0.04  },
      plaine:   { base: 65.4, detune: 2,  cutoff: 320, vol: 0.03  },
      desert:   { base: 73.4, detune: 2.5, cutoff: 300, vol: 0.03 },
      neige:    { base: 58.3, detune: 2.2, cutoff: 260, vol: 0.03 }
    },

    getAmbienceVolume() {
      try { const v = parseFloat(localStorage.getItem("gs-amb-vol")); return isNaN(v) ? 0.85 : Math.min(1, Math.max(0, v)); }
      catch (e) { return 0.85; }
    },

    setAmbienceVolume(v) {
      v = Math.min(1, Math.max(0, +v || 0));
      try { localStorage.setItem("gs-amb-vol", String(v)); } catch (e) {}
      if (amb && amb.audio) { try { amb.audio.volume = v; } catch (e) {} }
      if (wet && wet.audio) { try { wet.audio.volume = v * 0.6; } catch (e) {} }
      return v;
    },

    /*Démarre une lecture média en fondu. Retourne l'objet ou null si le fichier ne se charge pas.*/
    startLoop(src, targetVol) {
      if (muted || typeof Audio === "undefined") return null;
      let a;
      try { a = new Audio(src); } catch (e) { return null; }
      let settled = false;
      const loop = { audio: a, gain: null, raf: null, ok: settled };
      a.loop = true;
      a.volume = 0.0001;
      a.addEventListener("error", () => { loop.ok = false; });
      a.addEventListener("canplay", () => { loop.ok = true; });
      try {
        const p = a.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => { loop.ok = false; });
        }
      } catch (e) { return null; }
      /* fondu d'entrée sur ~2,5 s ; abandonné si erreur de chargement */
      const t0 = Date.now();
      const tick = () => {
        if (loop.stopped) return;
        const dt = (Date.now() - t0) / 2500;
        if (dt >= 1 || loop.ok === false) {
          if (loop.ok !== false) { try { a.volume = targetVol; } catch (e) {} }
          return;
        }
        try { a.volume = Math.max(0.0001, targetVol * dt); } catch (e) {}
        loop.raf = setTimeout(tick, 100);
      };
      loop.raf = setTimeout(tick, 100);
      return loop;
    },

    stopLoop(loop, fadeMs) {
      if (!loop) return;
      loop.stopped = true;
      if (loop.raf) { try { clearTimeout(loop.raf); } catch (e) {} }
      const a = loop.audio;
      if (!a) return;
      try {
        const v0 = a.volume, t0 = Date.now();
        const fade = () => {
          const dt = (Date.now() - t0) / fadeMs;
          if (dt >= 1) { try { a.pause(); } catch (e) {} return; }
          try { a.volume = Math.max(0.0001, v0 * (1 - dt)); } catch (e) {}
          setTimeout(fade, 80);
        };
        fade();
      } catch (e) { try { a.pause(); } catch (e2) {} }
    },

    /* Change de contexte d'écoute : stoppe l'ambiance si on quitte la vue qui la jouait. */
    ambienceContext(key) {
      if (ambCtx !== key) {
        ambCtx = key;
        S.stopAmbience();
        S.stopAllSpatial();
      }
    },

    setAmbience(theme, weather, ctxKey) {
      if (ctxKey != null && ambCtx != null && ambCtx !== ctxKey) {
        ambCtx = ctxKey;
      }
      S.__lastTheme = theme;
      S.__lastWeather = weather;
      S.__lastCtx = ctxKey;
      /* Déjà en train de jouer exactement cette ambiance dans ce contexte : ne rien faire
         (évite de relancer la boucle à chaque re-rendu / mise à jour de synchro). */
      const vol = S.getAmbienceVolume();
      const file = S.AMBIENCE_FILES[theme];
      if (amb && amb.themeKey === theme && !amb.stopped) {
        if (amb.weatherKey === (weather || null)) return;
        /* Même thème, météo différente : on remplace seulement la couche météo. */
        S.stopLoop(wet, 400);
        wet = null;
        amb.weatherKey = weather || null;
        if (weather && S.WEATHER_FILES[weather] && S.WEATHER_FILES[weather] !== file) {
          wet = S.startLoop(S.WEATHER_FILES[weather], vol * 0.6);
          if (wet) wet.key = weather;
        }
        return;
      }
      S.stopAmbience();
      if (file) {
        amb = S.startLoop(file, vol);
        if (amb) { amb.themeKey = theme; amb.weatherKey = weather || null; }
      }
      /* Couche météo par-dessus le thème (évitée si doublon neige) */
      if (weather && S.WEATHER_FILES[weather] && S.WEATHER_FILES[weather] !== file) {
        wet = S.startLoop(S.WEATHER_FILES[weather], vol * 0.6);
        if (wet) wet.key = weather;
      }
      if (!amb) S.startSynth(theme);
    },

    startSynth(theme) {
      const c = ac();
      const cfg = S.AMBIENCES[theme];
      if (!c || !cfg) return;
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
        amb = amb || { fallback: { osc1: o1, osc2: o2, gain: g, lfo: lfo } };
      } catch (e) {}
    },

    stopAmbience() {
      S.stopLoop(amb, 600);
      S.stopLoop(wet, 500);
      wet = null;
      S.stopAllSpatial();
      if (amb && amb.fallback && ctx) {
        try {
          const fb = amb.fallback;
          fb.gain.gain.cancelScheduledValues(ctx.currentTime);
          fb.gain.gain.setValueAtTime(fb.gain.gain.value || 0.0001, ctx.currentTime);
          fb.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
          setTimeout(() => {
            try { fb.osc1.stop(); } catch (e) {}
            try { fb.osc2.stop(); } catch (e) {}
            try { fb.lfo.stop(); } catch (e) {}
          }, 700);
        } catch (e) {}
      }
      amb = null;
    },

    /* ===== v10 — ambiances spatiales : une boucle par jeton "sonore",
       volume selon la distance du personnage (calculée côté appelant). ===== */
    setSpatialSources(sources) {
      const list = Array.isArray(sources) ? sources : [];
      const seen = new Set();
      for (const s of list) {
        if (!s || !s.key || !s.file) continue;
        seen.add(s.key);
        const vol = Math.min(1, Math.max(0, +s.vol || 0));
        const cur = spatial[s.key];
        if (cur && cur.file === s.file) {
          cur.vol = vol;
          if (cur.audio) { try { cur.audio.volume = Math.max(0.0001, vol); } catch (e) {} }
          continue;
        }
        if (cur) { S.stopLoop(cur, 400); delete spatial[s.key]; }
        if (vol > 0.02) {
          const loop = S.startLoop(s.file, Math.max(0.0001, vol));
          if (loop) { loop.file = s.file; loop.vol = vol; spatial[s.key] = loop; }
        }
      }
      for (const k of Object.keys(spatial)) {
        if (!seen.has(k)) { S.stopLoop(spatial[k], 400); delete spatial[k]; }
      }
    },

    stopAllSpatial() {
      for (const k of Object.keys(spatial)) {
        S.stopLoop(spatial[k], 300);
        delete spatial[k];
      }
    },

    spatialCount() { return Object.keys(spatial).length; }
  };

  return S;
})();
