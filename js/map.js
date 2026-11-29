/* ===== map.js — rendu de carte partagé (MJ et joueur) : thèmes, jetons, pings ===== */
"use strict";

const MapView = (() => {
  const CELL = 34;
  const PING_MS = 10000;

  /* Thèmes visuels des cartes (textures procédurales) */
  const THEMES = {
    donjon: { name: "🏰 Donjon", floor: "#26201a", floor2: "#2b241c", wall: "#5a4a38", wallTop: "#75604a", grid: "rgba(217,164,65,.09)" },
    plaine: { name: "🌿 Plaine", floor: "#2f4a26", floor2: "#365429", wall: "#4a3a26", wallTop: "#5d4b32", grid: "rgba(255,255,255,.05)" },
    caverne: { name: "🕸️ Caverne", floor: "#1d1a22", floor2: "#232030", wall: "#3a3444", wallTop: "#4c4458", grid: "rgba(160,140,200,.07)" },
    desert: { name: "🏜️ Désert", floor: "#6b5a34", floor2: "#776438", wall: "#8a7040", wallTop: "#a08652", grid: "rgba(255,255,255,.06)" },
    neige: { name: "❄️ Neige", floor: "#3a4250", floor2: "#424b5a", wall: "#5a6474", wallTop: "#707c8c", grid: "rgba(255,255,255,.08)" },
  };

  function theme(map) { return THEMES[(map && map.theme) || "donjon"] || THEMES.donjon; }

  /* Hash déterministe -> nombre dans [0,1) pour la texture procédurale */
  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + (seed || 0) * 982451653) | 0;
    h = ((h ^ (h >> 13)) * 1274126177) | 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  function cellKey(x, y) { return x + "," + y; }

  /* Rendu du terrain sur un canvas, avec thème + texture procédurale */
  function drawTerrain(canvas, map, opts) {
    const th = theme(map);
    const ctx = canvas.getContext("2d");
    const w = map.cols * CELL, h = map.rows * CELL;
    canvas.width = w; canvas.height = h;
    ctx.fillStyle = "#14100c";
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const px = x * CELL, py = y * CELL;
        const t = map.terrain[cellKey(x, y)];
        /* Sol : léger damier + bruit déterministe */
        ctx.fillStyle = hash2(x, y, 1) > .5 ? th.floor : th.floor2;
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = "rgba(0,0,0," + (hash2(x, y, 2) * 0.08).toFixed(3) + ")";
        ctx.fillRect(px, py, CELL, CELL);
        if (!t) {
          /* Petites variations de sol selon le thème */
          const r = hash2(x, y, 3);
          if (map.theme === "plaine" || map.theme === "desert") {
            if (r > .82) { ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.beginPath(); ctx.moveTo(px + 10, py + 26); ctx.lineTo(px + 14, py + 14); ctx.lineTo(px + 18, py + 26); ctx.stroke(); }
          } else if (map.theme === "neige") {
            if (r > .88) { ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.beginPath(); ctx.arc(px + 8 + r * 18, py + 10 + r * 12, 2, 0, 7); ctx.fill(); }
          } else {
            if (r > .9) { ctx.fillStyle = "rgba(255,255,255,.04)"; ctx.fillRect(px + (r * 20) % (CELL - 8), py + (r * 30) % (CELL - 8), 4, 4); }
          }
        }
        if (t && TERRAIN_TYPES[t]) {
          if (t === "wall") {
            ctx.fillStyle = th.wall;
            ctx.fillRect(px, py, CELL, CELL);
            ctx.fillStyle = th.wallTop;
            ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 10);
            ctx.strokeStyle = "#000000aa";
            ctx.strokeRect(px + .5, py + .5, CELL - 1, CELL - 1);
          } else if (t === "water") {
            ctx.fillStyle = "#2c5a7a";
            ctx.fillRect(px, py, CELL, CELL);
            ctx.fillStyle = "#ffffff18";
            ctx.fillRect(px + 4, py + CELL / 2 - 2 + (hash2(x, y, 4) > .5 ? 0 : 6), CELL - 8, 3);
          } else if (t === "lava") {
            const g = hash2(x, y, 5);
            ctx.fillStyle = g > .5 ? "#a03010" : "#b03c14";
            ctx.fillRect(px, py, CELL, CELL);
            ctx.fillStyle = "#ffb04040";
            ctx.beginPath(); ctx.arc(px + 8 + g * 18, py + 8 + g * 14, 4, 0, 7); ctx.fill();
          } else {
            ctx.fillStyle = TERRAIN_TYPES[t].color;
            ctx.fillRect(px, py, CELL, CELL);
            if (t === "door") {
              ctx.fillStyle = "#00000066";
              ctx.fillRect(px + CELL / 2 - 3, py + 3, 6, CELL - 6);
            }
            if (t === "difficult") {
              ctx.strokeStyle = "rgba(255,255,255,.10)";
              ctx.beginPath();
              ctx.moveTo(px + 8, py + 26); ctx.lineTo(px + 12, py + 12); ctx.lineTo(px + 16, py + 26);
              ctx.moveTo(px + 18, py + 28); ctx.lineTo(px + 22, py + 14); ctx.lineTo(px + 26, py + 28);
              ctx.stroke();
            }
          }
        }
        /* Grille */
        ctx.strokeStyle = th.grid;
        ctx.strokeRect(px + .5, py + .5, CELL, CELL);
      }
    }
    return { CELL };
  }

  function drawFogLayer(fogCanvas, map) {
    const ctx = fogCanvas.getContext("2d");
    const w = map.cols * CELL, h = map.rows * CELL;
    fogCanvas.width = w; fogCanvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#050403e6";
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (map.fog[cellKey(x, y)]) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
  }

  /* Les PV doivent-ils apparaître au-dessus de ce jeton ?
     PJ : oui par défaut (choix du joueur) ; monstres/PNJ : au choix du MJ. */
  function shouldShowHp(tk, opts) {
    if (tk.prop || !tk.maxHp) return false;
    if (tk.kind === "pc") return tk.showHp !== false;
    if (tk.showHp === true) return true;
    if (tk.showHp === false) return false;
    return !!opts.showMonsterHp;
  }

  /* Gère les tokens DOM au-dessus du canvas. layer = conteneur position:relative */
  function renderTokens(layer, map, tokens, opts) {
    opts = opts || {};
    layer.innerHTML = "";
    const visible = tokens.filter(t => t.mapId === map.id);
    for (const tk of visible) {
      if (opts.hideInvisible && tk.hidden) continue;
      if (opts.respectFog && map.fog[cellKey(tk.x, tk.y)]) continue;
      const size = CELL * (tk.size || 1);
      const el = document.createElement("div");
      el.className = "token"
        + (tk.kind === "pc" ? " pc" : "")
        + (tk.prop ? " prop" : "")
        + (tk.hidden ? " hidden-token" : "")
        + (opts.selectedId === tk.id ? " selected" : "");
      el.style.width = size + "px";
      el.style.height = size + "px";
      el.style.left = (tk.x * CELL) + "px";
      el.style.top = (tk.y * CELL) + "px";
      el.style.background = tk.color || "#8a5a2c";
      el.style.fontSize = Math.floor(size * 0.55) + "px";
      el.dataset.tokenId = tk.id;
      el.title = tk.prop ? tk.name : `${tk.name} — ${tk.hp}/${tk.maxHp} PV (CA ${tk.ac})`;
      const hpBar = (!tk.prop && tk.maxHp)
        ? `<div class="token-hp"><div style="width:${hpPercent(tk.hp, tk.maxHp)}%"></div></div>` : "";
      const hpTag = shouldShowHp(tk, opts)
        ? `<div class="token-hp-tag">${tk.hp}/${tk.maxHp}</div>` : "";
      el.innerHTML = `${tokenIconHTML(tk)}
        ${hpBar}
        ${hpTag}
        <div class="token-label">${esc(tk.name)}</div>`;
      layer.appendChild(el);
    }
  }

  /* ===== Pings ===== */
  function addPing(session, map, x, y, who) {
    session.pings = session.pings || [];
    const now = Date.now();
    session.pings = session.pings.filter(p => now - p.t < PING_MS);
    session.pings.push({ id: Store.uid("ping"), mapId: map.id, x, y, who: who || "?", t: now });
    if (session.pings.length > 24) session.pings = session.pings.slice(-24);
    Store.save();
  }

  function renderPings(layer, session, map) {
    if (!layer) return;
    const now = Date.now();
    session.pings = (session.pings || []).filter(p => now - p.t < PING_MS && p.mapId === map.id);
    layer.innerHTML = "";
    for (const p of session.pings) {
      const el = document.createElement("div");
      el.className = "ping " + (p.who === "MJ" ? "ping-mj" : "ping-player");
      el.style.left = (p.x * CELL + CELL / 2) + "px";
      el.style.top = (p.y * CELL + CELL / 2) + "px";
      el.innerHTML = `<span class="ping-ring"></span><span class="ping-who">${esc(p.who)}</span>`;
      layer.appendChild(el);
    }
  }

  function pixelToCell(evt, rect) {
    return {
      x: Math.floor((evt.clientX - rect.left) / CELL),
      y: Math.floor((evt.clientY - rect.top) / CELL),
    };
  }

  return { CELL, PING_MS, THEMES, theme, cellKey, hash2, drawTerrain, drawFogLayer, renderTokens, shouldShowHp, addPing, renderPings, pixelToCell };
})();
