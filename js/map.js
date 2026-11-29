/* ===== map.js — rendu de carte partagé (MJ et joueur) ===== */
"use strict";

const MapView = (() => {
  const CELL = 34;

  function cellKey(x, y) { return x + "," + y; }

  /* Rendu du terrain sur un canvas. fog=true -> applique le brouillard. */
  function drawTerrain(canvas, map, opts) {
    const ctx = canvas.getContext("2d");
    const w = map.cols * CELL, h = map.rows * CELL;
    canvas.width = w; canvas.height = h;
    ctx.fillStyle = "#14100c";
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const t = map.terrain[cellKey(x, y)];
        if (t && TERRAIN_TYPES[t]) {
          ctx.fillStyle = TERRAIN_TYPES[t].color;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          if (t === "wall") {
            ctx.strokeStyle = "#00000088";
            ctx.strokeRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
          }
          if (t === "water") {
            ctx.fillStyle = "#ffffff18";
            ctx.fillRect(x * CELL + 4, y * CELL + CELL / 2 - 2, CELL - 8, 3);
          }
          if (t === "door") {
            ctx.fillStyle = "#00000066";
            ctx.fillRect(x * CELL + CELL / 2 - 3, y * CELL + 3, 6, CELL - 6);
          }
        }
        // Grille
        ctx.strokeStyle = "rgba(217,164,65,.07)";
        ctx.strokeRect(x * CELL + .5, y * CELL + .5, CELL, CELL);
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

  /* Gère les tokens DOM au-dessus du canvas. layer = conteneur position:relative */
  function renderTokens(layer, map, tokens, opts) {
    layer.innerHTML = "";
    const visible = tokens.filter(t => t.mapId === map.id);
    for (const tk of visible) {
      if (opts.hideInvisible && tk.hidden) continue;
      // Token recouvert par le brouillard -> masqué côté joueur
      if (opts.respectFog && map.fog[cellKey(tk.x, tk.y)]) continue;
      const size = CELL * (tk.size || 1);
      const el = document.createElement("div");
      el.className = "token" + (tk.kind === "pc" ? " pc" : "") + (tk.hidden ? " hidden-token" : "") + (opts.selectedId === tk.id ? " selected" : "");
      el.style.width = size + "px";
      el.style.height = size + "px";
      el.style.left = (tk.x * CELL) + "px";
      el.style.top = (tk.y * CELL) + "px";
      el.style.background = tk.color || "#8a5a2c";
      el.style.fontSize = Math.floor(size * 0.55) + "px";
      el.dataset.tokenId = tk.id;
      el.title = `${tk.name} — ${tk.hp}/${tk.maxHp} PV (CA ${tk.ac})`;
      el.innerHTML = `<span>${esc(tk.icon || "👤")}</span>
        <div class="token-hp"><div style="width:${hpPercent(tk.hp, tk.maxHp)}%"></div></div>
        <div class="token-label">${esc(tk.name)}</div>`;
      layer.appendChild(el);
    }
  }

  function pixelToCell(evt, rect) {
    return {
      x: Math.floor((evt.clientX - rect.left) / CELL),
      y: Math.floor((evt.clientY - rect.top) / CELL),
    };
  }

  return { CELL, cellKey, drawTerrain, drawFogLayer, renderTokens, pixelToCell };
})();
