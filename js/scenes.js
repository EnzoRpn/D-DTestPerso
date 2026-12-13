/* ===== scenes.js — v20.0 « La Table Vivante » =====
   Scènes d'ambiance pilotées par le MJ : particules animées + teinte globale,
   synchronisées avec la campagne (champ session.scene via la synchro existante).
   Zéro dépendance, canvas unique, se met en pause si l'onglet est masqué,
   respecte prefers-reduced-motion (teinte seule). */
"use strict";

window.Scenes = (function () {

  const LIST = [
    { key: "off",       name: "— Aucune —",              icon: "⬛" },
    { key: "braises",   name: "🔥 Braises de taverne",    particle: "ember",   tint: "rgba(255,138,60,0.055)" },
    { key: "brume",     name: "🌫️ Brume d'aube",          particle: "fog",     tint: "rgba(168,180,200,0.06)" },
    { key: "pluie",     name: "🌧️ Pluie battante",        particle: "rain",    tint: "rgba(88,120,164,0.07)" },
    { key: "neige",     name: "❄️ Neige paisible",        particle: "snow",    tint: "rgba(196,214,242,0.065)" },
    { key: "poussiere", name: "✨ Poussière arcanique",    particle: "dust",    tint: "rgba(201,169,97,0.05)" },
    { key: "lucioles",  name: "🪔 Lucioles nocturnes",    particle: "firefly", tint: "rgba(128,196,124,0.05)" },
    { key: "orage",     name: "⛈️ Orage lointain",        particle: "storm",   tint: "rgba(58,78,120,0.085)" },
    { key: "cendres",   name: "🌋 Cendres & braise",      particle: "ash",     tint: "rgba(198,91,69,0.06)" },
  ];

  let canvas = null, ctx = null, raf = 0, parts = [], current = "off",
      W = 0, H = 0, dpr = 1, tintEl = null, flashUntil = 0, visible = true;

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return;
    canvas = document.createElement("canvas");
    canvas.id = "scene-canvas";
    canvas.setAttribute("aria-hidden", "true");
    /* z 45 : au-dessus de la carte (z 40) pour une vraie ambiance de table,
       sous la barre supérieure (50), le HUD Table (70) et les modales (100).
       NB : un z-index négatif serait recouvert par tout panneau statique opaque. */
    Object.assign(canvas.style, {
      position: "fixed", inset: "0", width: "100vw", height: "100vh",
      pointerEvents: "none", zIndex: "45",
    });
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");

    tintEl = document.createElement("div");
    tintEl.id = "scene-tint";
    tintEl.setAttribute("aria-hidden", "true");
    Object.assign(tintEl.style, {
      position: "fixed", inset: "0", pointerEvents: "none",
      zIndex: "44", transition: "background 1.2s ease",
    });
    document.body.appendChild(tintEl);

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      visible = !document.hidden;
      if (visible && parts.length && !raf) raf = requestAnimationFrame(tick);
    });
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* --- fabriques de particules par type --- */
  const R = Math.random;
  function spawn(kind) {
    switch (kind) {
      case "ember":
        return { x: R() * W, y: H + 10, vx: (R() - .5) * 14, vy: -(16 + R() * 34), r: 1.6 + R() * 3.4, life: 0, max: 4 + R() * 5, hue: 18 + R() * 26, kind };
      case "ash":
        return { x: R() * W, y: -10, vx: (R() - .5) * 10, vy: 14 + R() * 26, r: 1.4 + R() * 2.6, life: 0, max: 5 + R() * 6, hue: 12 + R() * 18, kind };
      case "snow":
        return { x: R() * W, y: -8, vx: (R() - .5) * 16, vy: 22 + R() * 30, r: 1.6 + R() * 2.8, life: 0, max: 8 + R() * 8, kind, ph: R() * 6.28 };
      case "rain":
        return { x: R() * W, y: -20, vy: 620 + R() * 320, len: 13 + R() * 17, life: 0, max: 2, kind };
      case "dust":
        return { x: R() * W, y: R() * H, vx: (R() - .5) * 7, vy: (R() - .5) * 5, r: 1.2 + R() * 2.4, life: 0, max: 7 + R() * 9, ph: R() * 6.28, kind };
      case "firefly":
        return { x: R() * W, y: H * .35 + R() * H * .6, vx: (R() - .5) * 12, vy: (R() - .5) * 9, r: 1.8 + R() * 2, life: 0, max: 6 + R() * 6, ph: R() * 6.28, kind };
      case "fog":
        return { x: R() * W, y: H * .45 + R() * H * .55, vx: 6 + R() * 10, vy: (R() - .5) * 2, r: 60 + R() * 110, life: 0, max: 14 + R() * 10, a: .05 + R() * .05, kind };
    }
    return null;
  }

  const TARGET_N = { ember: 110, ash: 95, snow: 110, rain: 150, dust: 80, firefly: 45, fog: 18, storm: 130 };

  function start(kind) {
    stopLoop();
    parts = [];
    if (!kind || kind === "off" || reduced()) { render(0); return; }
    const n = TARGET_N[kind] || 50;
    for (let i = 0; i < n; i++) {
      const p = spawn(kind);
      if (!p) break;
      /* dispersion initiale pour éviter un démarrage aligné */
      if (p.y !== undefined && (kind === "ember" || kind === "ash" || kind === "rain" || kind === "snow")) {
        p.y = R() * H;
      }
      p.life = R() * p.max;
      parts.push(p);
    }
    ensureCanvas();
    raf = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function step(dt) {
    for (const p of parts) {
      p.life += dt;
      switch (p.kind) {
        case "ember": case "ash":
          p.x += p.vx * dt + Math.sin(p.life * 2.1 + p.r) * 12 * dt;
          p.y += p.vy * dt;
          break;
        case "snow":
          p.x += p.vx * dt + Math.sin(p.life * 1.4 + p.ph) * 22 * dt;
          p.y += p.vy * dt;
          break;
        case "rain":
          p.y += p.vy * dt;
          break;
        case "dust":
          p.x += p.vx * dt; p.y += p.vy * dt;
          break;
        case "firefly":
          p.x += p.vx * dt + Math.sin(p.life * 1.7 + p.ph) * 26 * dt;
          p.y += p.vy * dt + Math.cos(p.life * 1.3 + p.ph) * 18 * dt;
          break;
        case "fog":
          p.x += p.vx * dt;
          break;
      }
      /* recyclage */
      if (p.kind === "ember" && (p.y < -12 || p.life > p.max)) Object.assign(p, spawn("ember"));
      else if (p.kind === "ash" && (p.y > H + 12 || p.life > p.max)) Object.assign(p, spawn("ash"));
      else if (p.kind === "snow" && (p.y > H + 8 || p.life > p.max)) Object.assign(p, spawn("snow"));
      else if (p.kind === "rain" && p.y > H + 24) Object.assign(p, spawn("rain"));
      else if (p.kind === "dust" && p.life > p.max) Object.assign(p, spawn("dust"));
      else if (p.kind === "firefly" && p.life > p.max) Object.assign(p, spawn("firefly"));
      else if (p.kind === "fog" && (p.x - p.r > W || p.life > p.max)) Object.assign(p, spawn("fog"));
    }
  }

  function render(t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const fade = Math.min(1, Math.min(p.life, p.max - p.life) * 1.6);
      if (p.kind === "rain") {
        ctx.strokeStyle = `rgba(186,208,238,${0.3 * fade + 0.1})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y + p.len);
        ctx.stroke();
      } else if (p.kind === "fog") {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(200,208,222,${p.a * fade})`);
        g.addColorStop(1, "rgba(200,208,222,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else if (p.kind === "ember" || p.kind === "ash") {
        const a = (p.kind === "ember" ? 0.85 : 0.6) * Math.max(0, fade);
        /* halo lumineux derrière la braise : la rend visible sur écran de table */
        ctx.fillStyle = `hsla(${p.hue},90%,60%,${a * 0.22})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = `hsla(${p.hue},85%,${p.kind === "ember" ? 62 : 48}%,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        /* cœur blanc-brûlé pour les plus grosses */
        if (p.r > 3) {
          ctx.fillStyle = `hsla(${p.hue + 14},100%,86%,${a * 0.7})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, 6.283); ctx.fill();
        }
      } else if (p.kind === "firefly") {
        const blink = 0.35 + 0.65 * Math.max(0, Math.sin(p.life * 2.6 + p.ph));
        ctx.fillStyle = `rgba(214,232,140,${0.16 * blink * fade})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(224,240,160,${0.8 * blink * fade})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else if (p.kind === "dust") {
        const a = 0.42 * Math.max(0, fade) * (0.6 + 0.4 * Math.sin(t * 1.6 + p.ph));
        ctx.fillStyle = `rgba(232,214,170,${a * 0.25})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(238,222,180,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else { /* snow */
        const sf = 0.72 * Math.max(0, fade);
        ctx.fillStyle = `rgba(236,244,252,${sf * 0.3})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(244,249,255,${sf})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    }
    /* éclair de l'orage */
    if (current === "orage" && t < flashUntil) {
      ctx.fillStyle = `rgba(210,224,255,${0.08 * (flashUntil - t)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  let last = 0;
  function tick(ts) {
    const t = ts / 1000;
    const dt = Math.min(0.05, last ? t - last : 0.016);
    last = t;
    if (visible && parts.length) {
      step(dt);
      if (current === "orage" && Math.random() < 0.0016) flashUntil = t + 0.28;
      render(t);
    } else if (!parts.length) {
      ctx.clearRect(0, 0, W, H);
      stopLoop();
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function apply(key) {
    const sc = LIST.find(s => s.key === key) || LIST[0];
    current = sc.key;
    ensureCanvas();
    if (tintEl) tintEl.style.background = sc.tint || "transparent";
    document.body.dataset.scene = sc.key;
    start(sc.particle || "off");
  }

  function syncFrom(session) {
    const k = (session && session.scene) || "off";
    if (k !== current) apply(k);
    return current;
  }

  function set(session, key) {
    if (session) { session.scene = key; try { Store.save(); } catch (e) {} }
    apply(key);
  }

  return { LIST, apply, syncFrom, set, get current() { return current; } };
})();
