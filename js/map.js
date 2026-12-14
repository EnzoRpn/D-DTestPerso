/* ===== map.js — rendu de carte partagé (MJ et joueur) : thèmes, jetons, pings ===== */
"use strict";

const MapView = (() => {
  let CELL = 34;
  const ZOOM_MIN = 22, ZOOM_MAX = 56, ZOOM_STEP = 6;
  const PING_MS = 10000;

  /* Thèmes visuels des cartes (textures procédurales) */
  const THEMES = {
    donjon: { name: "🏰 Donjon", floor: "#1a2030", floor2: "#1f2637", wall: "#39415e", wallTop: "#4c5680", grid: "rgba(150,170,255,.10)", tex: "tex-donjon", tileCells: 6 },
    plaine: { name: "🌿 Plaine", floor: "#2f4a26", floor2: "#365429", wall: "#4a3a26", wallTop: "#5d4b32", grid: "rgba(255,255,255,.05)", tex: "tex-plaine", tileCells: 4 },
    caverne: { name: "🕸️ Caverne", floor: "#1d1a22", floor2: "#232030", wall: "#3a3444", wallTop: "#4c4458", grid: "rgba(160,140,200,.07)", tex: "tex-caverne", tileCells: 5 },
    desert: { name: "🏜️ Désert", floor: "#6b5a34", floor2: "#776438", wall: "#8a7040", wallTop: "#a08652", grid: "rgba(255,255,255,.06)", tex: "tex-desert", tileCells: 5 },
    neige: { name: "❄️ Neige", floor: "#3a4250", floor2: "#424b5a", wall: "#5a6474", wallTop: "#707c8c", grid: "rgba(255,255,255,.08)", tex: "tex-neige", tileCells: 5 },
  };

  function theme(map) { return THEMES[(map && map.theme) || "donjon"] || THEMES.donjon; }

  /* Hash déterministe -> nombre dans [0,1) pour la texture procédurale */
  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + (seed || 0) * 982451653) | 0;
    h = ((h ^ (h >> 13)) * 1274126177) | 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  function cellKey(x, y) { return x + "," + y; }

  /* ===== Aides de rendu ===== */
  const isT = (map, x, y, t) => map.terrain[cellKey(x, y)] === t;

  function floorDetail(ctx, map, x, y, px, py, th) {
    const r = hash2(x, y, 3);
    const theme = map.theme || "donjon";
    if (theme === "donjon") {
      /* dalles de pierre : liseré + fissures rares + mousse */
      ctx.strokeStyle = "rgba(0,0,0,.22)";
      ctx.strokeRect(px + .5, py + .5, CELL - 1, CELL - 1);
      if (r > .9) {
        ctx.strokeStyle = "rgba(0,0,0,.25)";
        ctx.beginPath();
        ctx.moveTo(px + 6 + r * 12, py + 4);
        ctx.lineTo(px + 10 + r * 10, py + 16);
        ctx.lineTo(px + 7 + r * 12, py + 28);
        ctx.stroke();
      } else if (r < .06) {
        ctx.fillStyle = "rgba(90,130,70,.20)";
        ctx.beginPath(); ctx.arc(px + 10 + r * 60, py + 12, 3.2, 0, 7); ctx.fill();
      }
    } else if (theme === "plaine") {
      /* touffes d'herbe + fleurs rares + terre nue */
      if (r > .55) {
        ctx.strokeStyle = "rgba(160,220,120,.20)";
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 26); ctx.lineTo(px + 10, py + 16);
        ctx.moveTo(px + 12, py + 27); ctx.lineTo(px + 14, py + 18);
        ctx.moveTo(px + 16, py + 26); ctx.lineTo(px + 17, py + 17);
        ctx.stroke();
      }
      if (r < .05) {
        ctx.fillStyle = "#e8d06a90";
        ctx.beginPath(); ctx.arc(px + 20, py + 12, 2, 0, 7); ctx.fill();
      } else if (r > .93) {
        ctx.fillStyle = "rgba(90,70,40,.30)";
        ctx.beginPath(); ctx.ellipse(px + 17, py + 20, 8, 5, 0, 0, 7); ctx.fill();
      }
    } else if (theme === "caverne") {
      /* aspérités rocheuses + cristaux lumineux rares */
      if (r > .6) {
        ctx.strokeStyle = "rgba(255,255,255,.06)";
        ctx.beginPath();
        ctx.moveTo(px + 5, py + 10 + r * 10); ctx.lineTo(px + 14, py + 6 + r * 14);
        ctx.lineTo(px + 24, py + 12 + r * 8);
        ctx.stroke();
      }
      if (r < .04) {
        ctx.fillStyle = "#9a6ae0aa";
        ctx.beginPath(); ctx.arc(px + 18, py + 16, 2.4, 0, 7); ctx.fill();
        ctx.fillStyle = "#9a6ae033";
        ctx.beginPath(); ctx.arc(px + 18, py + 16, 6, 0, 7); ctx.fill();
      }
    } else if (theme === "desert") {
      /* lignes de dunes + cailloux */
      if (r > .5) {
        ctx.strokeStyle = "rgba(255,240,200,.10)";
        ctx.beginPath();
        ctx.moveTo(px + 4, py + 12 + r * 12);
        ctx.quadraticCurveTo(px + 17, py + 8 + r * 12, px + 30, py + 12 + r * 12);
        ctx.stroke();
      }
      if (r < .07) {
        ctx.fillStyle = "rgba(60,40,20,.35)";
        ctx.beginPath(); ctx.arc(px + 12, py + 22, 2, 0, 7); ctx.fill();
      }
    } else if (theme === "neige") {
      /* paillettes + congères */
      if (r > .8) {
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.arc(px + 6 + r * 22, py + 8 + r * 16, 1.2, 0, 7); ctx.fill();
      }
      if (r < .08) {
        ctx.fillStyle = "rgba(255,255,255,.16)";
        ctx.beginPath(); ctx.ellipse(px + 17, py + 22, 9, 4, 0, 0, 7); ctx.fill();
      }
    }
  }

  function drawWall(ctx, map, x, y, px, py, th) {
    ctx.fillStyle = th.wall;
    ctx.fillRect(px, py, CELL, CELL);
    /* face supérieure plus claire (effet 3D) */
    ctx.fillStyle = th.wallTop;
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 11);
    /* joints de pierres */
    ctx.strokeStyle = "rgba(0,0,0,.30)";
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 12); ctx.lineTo(px + 30, py + 12);
    ctx.moveTo(px + 12, py + 2); ctx.lineTo(px + 12, py + 12);
    ctx.moveTo(px + 22, py + 12); ctx.lineTo(px + 22, py + 23);
    ctx.moveTo(px + 4, py + 23); ctx.lineTo(px + 30, py + 23);
    ctx.stroke();
    /* arêtes uniquement côté sol (murs reliés entre eux) */
    ctx.strokeStyle = "#000000cc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!isT(map, x, y - 1, "wall")) { ctx.moveTo(px, py); ctx.lineTo(px + CELL, py); }
    if (!isT(map, x, y + 1, "wall")) { ctx.moveTo(px, py + CELL); ctx.lineTo(px + CELL, py + CELL); }
    if (!isT(map, x - 1, y, "wall")) { ctx.moveTo(px, py); ctx.lineTo(px, py + CELL); }
    if (!isT(map, x + 1, y, "wall")) { ctx.moveTo(px + CELL, py); ctx.lineTo(px + CELL, py + CELL); }
    ctx.stroke();
    ctx.lineWidth = 1;
    /* ombre portée sur le sol en dessous */
    if (!isT(map, x, y + 1, "wall")) {
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.fillRect(px + 2, py + CELL, CELL - 4, 4);
    }
  }

  function drawWater(ctx, map, x, y, px, py) {
    ctx.fillStyle = "#1e4863";
    ctx.fillRect(px, py, CELL, CELL);
    /* vaguelettes déterministes */
    const r = hash2(x, y, 4);
    ctx.strokeStyle = "rgba(180,220,255,.22)";
    ctx.beginPath();
    ctx.moveTo(px + 5, py + 10 + r * 12);
    ctx.quadraticCurveTo(px + 12, py + 6 + r * 12, px + 19, py + 10 + r * 12);
    ctx.quadraticCurveTo(px + 26, py + 14 + r * 12, px + 31, py + 9 + r * 12);
    ctx.stroke();
    /* écume en bord de rive */
    ctx.strokeStyle = "rgba(220,240,255,.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (!isT(map, x, y - 1, "water")) { ctx.moveTo(px, py + 1.5); ctx.lineTo(px + CELL, py + 1.5); }
    if (!isT(map, x, y + 1, "water")) { ctx.moveTo(px, py + CELL - 1.5); ctx.lineTo(px + CELL, py + CELL - 1.5); }
    if (!isT(map, x - 1, y, "water")) { ctx.moveTo(px + 1.5, py); ctx.lineTo(px + 1.5, py + CELL); }
    if (!isT(map, x + 1, y, "water")) { ctx.moveTo(px + CELL - 1.5, py); ctx.lineTo(px + CELL - 1.5, py + CELL); }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function safeGradient(g) {
    return g && typeof g.addColorStop === "function" ? g : { addColorStop() {} };
  }

  function drawLava(ctx, x, y, px, py) {
    const r = hash2(x, y, 5);
    const g = safeGradient(ctx.createRadialGradient(px + 17, py + 17, 2, px + 17, py + 17, 24));
    g.addColorStop(0, "#ffc860");
    g.addColorStop(.45, "#e05818");
    g.addColorStop(1, "#801808");
    ctx.fillStyle = g;
    ctx.fillRect(px, py, CELL, CELL);
    /* croûtes sombres */
    ctx.fillStyle = "rgba(40,10,5,.55)";
    ctx.beginPath(); ctx.ellipse(px + 8 + r * 14, py + 8 + r * 14, 4 + r * 3, 3 + r * 2, r * 3, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(40,10,5,.35)";
    ctx.beginPath(); ctx.ellipse(px + 24 - r * 10, py + 24 - r * 8, 3, 2, r * 2, 0, 7); ctx.fill();
  }

  function drawDoor(ctx, px, py) {
    /* encadrement pierre */
    ctx.fillStyle = "#3a3226";
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
    /* porte en bois à planches */
    ctx.fillStyle = "#7a4a22";
    ctx.fillRect(px + 5, py + 4, CELL - 10, CELL - 8);
    ctx.strokeStyle = "rgba(0,0,0,.40)";
    ctx.beginPath();
    for (let i = 1; i < 3; i++) { ctx.moveTo(px + 5 + i * 8, py + 4); ctx.lineTo(px + 5 + i * 8, py + CELL - 4); }
    ctx.stroke();
    /* poignée */
    ctx.fillStyle = "#e8c060";
    ctx.beginPath(); ctx.arc(px + CELL - 9, py + 17, 1.8, 0, 7); ctx.fill();
  }

  function drawPit(ctx, px, py) {
    const g = safeGradient(ctx.createRadialGradient(px + 17, py + 14, 3, px + 17, py + 17, 20));
    g.addColorStop(0, "#000");
    g.addColorStop(.8, "#0a0705");
    g.addColorStop(1, "#241c14");
    ctx.fillStyle = g;
    ctx.fillRect(px, py, CELL, CELL);
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2);
  }

  function drawDifficult(ctx, map, x, y, px, py) {
    const r = hash2(x, y, 6);
    const theme = map.theme || "donjon";
    if (theme === "donjon" || theme === "caverne") {
      /* décombres */
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 26); ctx.lineTo(px + 12, py + 14); ctx.lineTo(px + 17, py + 26);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 28); ctx.lineTo(px + 22, py + 18); ctx.lineTo(px + 27, py + 28);
      ctx.closePath(); ctx.fill();
    } else {
      /* ronces/broussailles denses */
      ctx.strokeStyle = "rgba(255,255,255,.16)";
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 26); ctx.lineTo(px + 10, py + 12); ctx.lineTo(px + 14, py + 26);
      ctx.moveTo(px + 15, py + 27); ctx.lineTo(px + 19, py + 14); ctx.lineTo(px + 23, py + 27);
      ctx.moveTo(px + 3, py + 20 + r * 6); ctx.lineTo(px + 30, py + 18 + r * 6);
      ctx.stroke();
    }
  }

  function drawTree(ctx, x, y, px, py) {
    const r = hash2(x, y, 7);
    /* ombre */
    ctx.fillStyle = "rgba(0,0,0,.30)";
    ctx.beginPath(); ctx.ellipse(px + 18, py + 28, 10, 3.5, 0, 0, 7); ctx.fill();
    /* tronc */
    ctx.fillStyle = "#5a3a1e";
    ctx.fillRect(px + 15, py + 16, 4, 12);
    /* feuillage en 3 boules */
    ctx.fillStyle = "#1e3d18";
    ctx.beginPath(); ctx.arc(px + 17, py + 12, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#2e5c26";
    ctx.beginPath(); ctx.arc(px + 13 + r * 4, py + 9, 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#3f7a32";
    ctx.beginPath(); ctx.arc(px + 20 - r * 3, py + 8, 5.5, 0, 7); ctx.fill();
  }

  function drawRock(ctx, x, y, px, py) {
    const r = hash2(x, y, 8);
    ctx.fillStyle = "rgba(0,0,0,.30)";
    ctx.beginPath(); ctx.ellipse(px + 17, py + 27, 11, 3.5, 0, 0, 7); ctx.fill();
    /* bloc principal */
    ctx.fillStyle = "#6f6a60";
    ctx.beginPath();
    ctx.moveTo(px + 5, py + 26);
    ctx.lineTo(px + 8 + r * 3, py + 10);
    ctx.lineTo(px + 18, py + 5 + r * 3);
    ctx.lineTo(px + 28, py + 13);
    ctx.lineTo(px + 29, py + 26);
    ctx.closePath(); ctx.fill();
    /* facette éclairée */
    ctx.fillStyle = "#8f8a7c";
    ctx.beginPath();
    ctx.moveTo(px + 9 + r * 2, py + 12);
    ctx.lineTo(px + 18, py + 6);
    ctx.lineTo(px + 20, py + 16);
    ctx.lineTo(px + 11, py + 18);
    ctx.closePath(); ctx.fill();
  }

  function drawStairs(ctx, px, py) {
    /* marches horizontales alternées + rampe sombre */
    ctx.fillStyle = "#4a4034";
    ctx.fillRect(px, py, CELL, CELL);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#6a5f4e" : "#3a3226";
      ctx.fillRect(px + 3, py + 3 + i * 7, CELL - 6, 5);
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fillRect(px + 3, py + 7 + i * 7, CELL - 6, 1.5);
    }
  }

  /* Rendu du terrain sur un canvas, avec thème + texture procédurale */
  const texCache = {};
  let onTextureReady = null;

  /* ===== v9 — Fonds de carte illustrés (assets/bgs/*.jpg) ===== */
  const MAP_BGS = [
    { key: "taverne", name: "Taverne" },
    { key: "crypte", name: "Crypte" },
    { key: "temple", name: "Temple" },
    { key: "port", name: "Port" },
    { key: "montagne", name: "Montagne" },
    { key: "foret", name: "Forêt" },
    { key: "village", name: "Village" },
    { key: "marche", name: "Marché" },
    { key: "marais", name: "Marais" },
    { key: "canyon", name: "Canyon" },
    { key: "palais", name: "Palais" },
    { key: "ruines", name: "Ruines" },
    { key: "eglise", name: "Église" },
    { key: "desert", name: "Désert" },
    { key: "ile", name: "Île" },
    { key: "souterrain", name: "Donjon profond" },
  ];
  const bgCache = {};
  let customBg = { url: null, img: null };
  let onBgReady = null;

  function bgImage(map) {
    const url = map && map.bgUrl;
    if (url) {
      if (customBg.url === url) return customBg.img || null;
      const img = new Image();
      customBg = { url, img: null };
      img.onload = () => { customBg.img = img; if (typeof onBgReady === "function") onBgReady(); };
      img.onerror = () => { customBg.img = null; };
      img.src = url;
      return null;
    }
    const key = map && map.bg;
    if (!key) return null;
    if (bgCache[key] !== undefined) return bgCache[key];
    const img = new Image();
    bgCache[key] = null;
    img.onload = () => { bgCache[key] = img; if (typeof onBgReady === "function") onBgReady(); };
    img.onerror = () => { bgCache[key] = null; };
    img.src = "assets/bgs/" + key + ".jpg";
    return null;
  }

  function bgCoverParams(map) {
    const img = bgImage(map);
    if (!img) return null;
    const w = map.cols * CELL, h = map.rows * CELL;
    const s = Math.max(w / img.width, h / img.height);
    return { img, s, ox: (w - img.width * s) / 2, oy: (h - img.height * s) / 2, dw: img.width * s, dh: img.height * s };
  }

  function drawBgCover(ctx, bp, w, h) {
    ctx.drawImage(bp.img, bp.ox, bp.oy, bp.dw, bp.dh);
    ctx.fillStyle = "rgba(0,0,0,.18)";
    ctx.fillRect(0, 0, w, h);
  }

  function themeTexture(th) {
    if (!th.tex) return null;
    if (texCache[th.tex] !== undefined) return texCache[th.tex];
    const img = new Image();
    texCache[th.tex] = null;
    img.onload = () => {
      texCache[th.tex] = img;
      if (typeof onTextureReady === "function") onTextureReady();
    };
    img.onerror = () => { texCache[th.tex] = null; };
    img.src = "assets/textures/" + th.tex + ".jpg";
    return null;
  }

  /* v21.1 — Échelle du sol « VTT moderne » : la texture photographique 2K
     couvre tileCells cases de côté, indépendamment du zoom (setTransform du
     pattern). Repli silencieux si DOMMatrix / setTransform est indisponible. */
  function scalePattern(pattern, th, cached) {
    try {
      if (pattern && typeof pattern.setTransform === "function" && typeof DOMMatrix === "function") {
        const s = (th.tileCells || 6) * CELL / cached.width;
        pattern.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
      }
    } catch (e) { /* texture à l'échelle native */ }
  }

  function drawTerrain(canvas, map, opts) {
    const th = theme(map);
    const ctx = canvas.getContext("2d");
    const w = map.cols * CELL, h = map.rows * CELL;
    canvas.width = w; canvas.height = h;
    ctx.fillStyle = "#14100c";
    ctx.fillRect(0, 0, w, h);

    const bp = bgCoverParams(map);
    let pattern = null;
    if (bp) {
      drawBgCover(ctx, bp, w, h);
    } else if (th.tex) {
      const cached = texCache[th.tex];
      if (cached) {
        pattern = typeof ctx.createPattern === "function" ? ctx.createPattern(cached, "repeat") : null;
        scalePattern(pattern, th, cached);
      } else {
        themeTexture(th);
      }
    }

    /* Sol de base : texture répétée si disponible (un seul remplissage), sinon damier + bruit */
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const px = x * CELL, py = y * CELL;
        const t = map.terrain[cellKey(x, y)];
        if (!pattern && !bp) {
          ctx.fillStyle = hash2(x, y, 1) > .5 ? th.floor : th.floor2;
          ctx.fillRect(px, py, CELL, CELL);
          ctx.fillStyle = "rgba(0,0,0," + (hash2(x, y, 2) * 0.08).toFixed(3) + ")";
          ctx.fillRect(px, py, CELL, CELL);
          if (!t) floorDetail(ctx, map, x, y, px, py, th);
        }
        if (t === "wall") drawWall(ctx, map, x, y, px, py, th);
        else if (t === "water") drawWater(ctx, map, x, y, px, py);
        else if (t === "lava") drawLava(ctx, x, y, px, py);
        else if (t === "door") drawDoor(ctx, px, py);
        else if (t === "pit") drawPit(ctx, px, py);
        else if (t === "difficult") drawDifficult(ctx, map, x, y, px, py);
        else if (t === "arbre") drawTree(ctx, x, y, px, py);
        else if (t === "rocher") drawRock(ctx, x, y, px, py);
        else if (t === "escaliers") drawStairs(ctx, px, py);
        else if (t) {
          ctx.fillStyle = TERRAIN_TYPES[t].color;
          ctx.fillRect(px, py, CELL, CELL);
        }
        /* Grille */
        ctx.strokeStyle = th.grid;
        ctx.strokeRect(px + .5, py + .5, CELL, CELL);
      }
    }
    /* Vignette : assombrit doucement les bords de la carte */
    const vg = safeGradient(ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .45, w / 2, h / 2, Math.max(w, h) * .75));
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.38)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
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
      const displayName = opts.aliasMode && tk.alias ? tk.alias : tk.name;
      el.className = "token"
        + (tk.kind === "pc" ? " pc" : "")
        + (tk.prop ? " prop" : "")
        + (tk.hidden ? " hidden-token" : "")
        + (tk.loot ? " has-loot" : "")
        + (tk.maxHp && tk.hp <= 0 ? " dead" : "")
        + (opts.selectedId === tk.id ? " selected" : "")
        + (opts.turnTokenId === tk.id ? " turn-token" : "")
        + (opts.spawnId === tk.id ? " token-spawn" : "") + (tk.maxHp && tk.hp > 0 && tk.hp / tk.maxHp <= .3 ? " low-hp" : "");
      el.style.width = size + "px";
      el.style.height = size + "px";
      el.style.left = (tk.x * CELL) + "px";
      el.style.top = (tk.y * CELL) + "px";
      el.style.background = tk.color || "#8a5a2c";
      el.style.fontSize = Math.floor(size * 0.55) + "px";
      el.dataset.tokenId = tk.id;
      el.title = tk.prop ? displayName : `${displayName} — ${tk.hp}/${tk.maxHp} PV (CA ${tk.ac})`;
      const hpBar = (!tk.prop && tk.maxHp)
        ? `<div class="token-hp"><div style="width:${hpPercent(tk.hp, tk.maxHp)}%"></div></div>` : "";
      const hpTag = shouldShowHp(tk, opts)
        ? `<div class="token-hp-tag">${tk.hp}/${tk.maxHp}</div>` : "";
      const conds = (tk.conditions || []).map(c =>
        `<span class="token-cond" title="${esc(c)}" style="background:${CONDITIONS_COLORS[c] || "#888"}">${esc(COND_SHORT[c] || c.slice(0, 1))}</span>`).join("");
      el.innerHTML = `${tokenIconHTML(tk)}
        ${hpBar}
        ${hpTag}
        ${conds ? `<div class="token-conds">${conds}</div>` : ""}
        ${tk.loot ? '<div class="loot-badge" title="Butin à ramasser">✨</div>' : ""}
        <div class="token-label">${esc(displayName)}</div>`;
      layer.appendChild(el);
    }
  }

  /* ===== Pings ===== */
  function pingColor(who) {
    const COLORS = ["#e6b34a", "#4ad0e6", "#7fe64a", "#e64a86", "#a14ae6", "#e6824a"];
    let h = 0;
    for (const ch of String(who || "?")) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return COLORS[Math.abs(h) % COLORS.length];
  }

  function addPing(session, map, x, y, who) {
    session.pings = session.pings || [];
    const now = Date.now();
    session.pings = session.pings.filter(p => now - p.t < PING_MS);
    session.pings.push({ id: Store.uid("ping"), mapId: map.id, x, y, who: who || "?", color: pingColor(who), t: now });
    if (session.pings.length > 24) session.pings = session.pings.slice(-24);
    Store.save();
  }

  const seenPings = new Set();
  let onNewPing = null;

  function setPingNotifyCallback(fn) { onNewPing = fn; }

  function renderPings(layer, session, map) {
    if (!layer) return;
    const now = Date.now();
    session.pings = (session.pings || []).filter(p => now - p.t < PING_MS && p.mapId === map.id);
    layer.innerHTML = "";
    const fresh = [];
    for (const p of session.pings) {
      if (!seenPings.has(p.id)) { seenPings.add(p.id); fresh.push(p); }
      const el = document.createElement("div");
      el.className = "ping " + (p.who === "MJ" ? "ping-mj" : "ping-player");
      el.style.left = (p.x * CELL + CELL / 2) + "px";
      el.style.top = (p.y * CELL + CELL / 2) + "px";
      if (p.color) el.style.setProperty("--ping-color", p.color);
      el.innerHTML = `<span class="ping-ring"></span><span class="ping-ring ping-ring-2"></span><span class="ping-who">${esc(p.who)}</span>`;
      layer.appendChild(el);
    }
    if (fresh.length && typeof onNewPing === "function") {
      try { onNewPing(fresh[fresh.length - 1]); } catch (e) {}
    }
  }

  /* ===== v10 — zones de déclenchement de rencontre (MJ) ===== */
  function drawZones(canvas, map) {
    const zones = (map && map.zones) || [];
    if (!zones.length) return;
    const ctx = canvas.getContext("2d");
    for (const z of zones) {
      const x = z.x * CELL, y = z.y * CELL, w = z.w * CELL, h = z.h * CELL;
      ctx.fillStyle = z.fired ? "rgba(120,120,120,.20)" : "rgba(214,69,65,.24)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = z.fired ? "rgba(160,160,160,.7)" : "rgba(214,69,65,.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.setLineDash([]);
      if (!z.fired) {
        ctx.fillStyle = "rgba(214,69,65,.95)";
        ctx.fillRect(x, y, 14, 14);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText("!", x + 4, y + 11);
      }
    }
  }

  function zoomIn() { CELL = Math.min(ZOOM_MAX, CELL + ZOOM_STEP); return CELL; }
  function zoomOut() { CELL = Math.max(ZOOM_MIN, CELL - ZOOM_STEP); return CELL; }
  function zoomReset() { CELL = 34; return CELL; }

  function pixelToCell(evt, rect) {
    return {
      x: Math.floor((evt.clientX - rect.left) / CELL),
      y: Math.floor((evt.clientY - rect.top) / CELL),
    };
  }

  function setTextureReadyCallback(fn) { onTextureReady = fn; }

  /* ===== v7 — Ligne de vue & éclairage dynamique =====
     Les murs et portes bloquent la vision. Sources : jetons PJ non cachés.
     Rayon par jeton (vision, défaut 6 cases) ; "Aveuglé" -> 1 case. */
  const LOS_BLOCKERS = { wall: true, door: true };

  function tokenVisionRadius(tk) {
    if (tk.conditions && tk.conditions.includes("Aveuglé")) return 1;
    return tk.vision || 6;
  }

  function visionSources(map, tokens) {
    return (tokens || [])
      .filter(t => t.mapId === map.id && t.kind === "pc" && !t.hidden && !t.prop)
      .map(t => ({ x: t.x, y: t.y, radius: tokenVisionRadius(t) }));
  }

  function lineIsClear(map, x0, y0, x1, y1) {
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    while (!(x === x1 && y === y1)) {
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
      if (x === x1 && y === y1) break;
      const k = cellKey(x, y);
      if (map.terrain[k] === "door" && map.openDoors && map.openDoors[k]) continue;
      if (LOS_BLOCKERS[map.terrain[k]]) return false;
    }
    return true;
  }

  /* Calcule ce qui est éclairé : { sources, lit:Set("x,y"), inRadius:Set } */
  function computeVision(map, tokens) {
    const lit = new Set(), inRadius = new Set();
    const sources = visionSources(map, tokens);
    for (const src of sources) {
      const r = src.radius;
      for (let y = Math.max(0, src.y - r); y <= Math.min(map.rows - 1, src.y + r); y++) {
        for (let x = Math.max(0, src.x - r); x <= Math.min(map.cols - 1, src.x + r); x++) {
          const dx = x - src.x, dy = y - src.y;
          if (dx * dx + dy * dy > r * r + r) continue;
          inRadius.add(cellKey(x, y));
          if (lineIsClear(map, src.x, src.y, x, y)) lit.add(cellKey(x, y));
        }
      }
    }
    return { sources, lit, inRadius };
  }

  /* Voile d'obscurité + trous lumineux autour des PJ + cellules mémorisées. */
  function renderLighting(canvas, map, tokens) {
    const ctx = canvas.getContext("2d");
    const w = map.cols * CELL, h = map.rows * CELL;
    canvas.width = w; canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    const vis = computeVision(map, tokens);
    if (!vis.sources.length) return vis;

    ctx.fillStyle = "rgba(4,3,10,.72)";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    for (const src of vis.sources) {
      const cx = src.x * CELL + CELL / 2, cy = src.y * CELL + CELL / 2, R = src.radius * CELL;
      const g = safeGradient(ctx.createRadialGradient(cx, cy, CELL * .3, cx, cy, R));
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(.7, "rgba(0,0,0,.85)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    }
    ctx.restore();

    /* Cellules à portée mais derrière un mur : masquées. */
    ctx.fillStyle = "rgba(4,3,10,.82)";
    for (const k of vis.inRadius) {
      if (!vis.lit.has(k)) {
        const [x, y] = k.split(",");
        ctx.fillRect(+x * CELL, +y * CELL, CELL, CELL);
      }
    }
    /* Cellules mémorisées : brouillard levé mais hors de la lumière actuelle. */
    ctx.fillStyle = "rgba(4,3,10,.42)";
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const k = cellKey(x, y);
        if (!map.fog[k] && !vis.lit.has(k)) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    return vis;
  }

  /* ===== v7 — Mise à jour ciblée d'un jeton (sans tout redessiner) ===== */
  function updateToken(layer, tk, opts) {
    opts = opts || {};
    const el = layer.querySelector(`[data-token-id="${tk.id}"]`);
    if (!el) return false;
    const size = CELL * (tk.size || 1);
    el.style.left = (tk.x * CELL) + "px";
    el.style.top = (tk.y * CELL) + "px";
    el.style.width = size + "px";
    el.style.height = size + "px";
    el.classList.toggle("dead", !!(tk.maxHp && tk.hp <= 0));
    el.classList.toggle("hidden-token", !!tk.hidden);
    el.classList.toggle("has-loot", !!tk.loot);
    let condsWrap = el.querySelector(".token-conds");
    const condsNow = (tk.conditions || []);
    if (condsNow.length && !condsWrap) {
      condsWrap = document.createElement("div");
      condsWrap.className = "token-conds";
      el.appendChild(condsWrap);
    }
    if (condsWrap) {
      condsWrap.innerHTML = condsNow.map(c =>
        `<span class="token-cond" title="${esc(c)}" style="background:${CONDITIONS_COLORS[c] || "#888"}">${esc(COND_SHORT[c] || c.slice(0, 1))}</span>`).join("");
      if (!condsNow.length && condsWrap.parentNode) condsWrap.remove();
    }
    const bar = el.querySelector(".token-hp > div");
    if (bar && tk.maxHp) bar.style.width = hpPercent(tk.hp, tk.maxHp) + "%";
    const tag = el.querySelector(".token-hp-tag");
    if (tag) {
      if (shouldShowHp(tk, opts)) tag.textContent = tk.hp + "/" + tk.maxHp;
      else tag.remove();
    } else if (shouldShowHp(tk, opts)) {
      const t2 = document.createElement("div");
      t2.className = "token-hp-tag";
      t2.textContent = tk.hp + "/" + tk.maxHp;
      el.appendChild(t2);
    }
    el.title = tk.prop ? tk.name : `${tk.name} — ${tk.hp}/${tk.maxHp} PV (CA ${tk.ac})`;
    return true;
  }

  /* ===== v7 — Redessin incrémental : ne repeint que les cellules fournies ===== */
  function drawTerrainCells(canvas, map, cells) {
    if (!Array.isArray(cells) || !cells.length) return;
    const th = theme(map);
    const ctx = canvas.getContext("2d");
    const bp = bgCoverParams(map);
    let pattern = null;
    if (!bp && th.tex) {
      const cached = texCache[th.tex];
      if (cached) {
        pattern = typeof ctx.createPattern === "function" ? ctx.createPattern(cached, "repeat") : null;
        scalePattern(pattern, th, cached);
      }
      else themeTexture(th);
    }
    for (const c of cells) {
      const x = c.x, y = c.y;
      if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue;
      const px = x * CELL, py = y * CELL;
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, CELL, CELL); ctx.clip();
      if (bp) {
        ctx.drawImage(bp.img, (px - bp.ox) / bp.s, (py - bp.oy) / bp.s, CELL / bp.s, CELL / bp.s, px, py, CELL, CELL);
      } else if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(px, py, CELL, CELL);
      } else {
        ctx.fillStyle = hash2(x, y, 1) > .5 ? th.floor : th.floor2;
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = "rgba(0,0,0," + (hash2(x, y, 2) * 0.08).toFixed(3) + ")";
        ctx.fillRect(px, py, CELL, CELL);
      }
      const t = map.terrain[cellKey(x, y)];
      if (!pattern && !bp && !t) floorDetail(ctx, map, x, y, px, py, th);
      if (t === "wall") drawWall(ctx, map, x, y, px, py, th);
      else if (t === "water") drawWater(ctx, map, x, y, px, py);
      else if (t === "lava") drawLava(ctx, x, y, px, py);
      else if (t === "door") drawDoor(ctx, px, py);
      else if (t === "pit") drawPit(ctx, px, py);
      else if (t === "difficult") drawDifficult(ctx, map, x, y, px, py);
      else if (t === "arbre") drawTree(ctx, x, y, px, py);
      else if (t === "rocher") drawRock(ctx, x, y, px, py);
      else if (t === "escaliers") drawStairs(ctx, px, py);
      else if (t) {
        ctx.fillStyle = TERRAIN_TYPES[t].color;
        ctx.fillRect(px, py, CELL, CELL);
      }
      ctx.strokeStyle = th.grid;
      ctx.strokeRect(px + .5, py + .5, CELL, CELL);
      ctx.restore();
    }
  }

  /* ===== Effets visuels : dégâts flottants, flash de coup, météo ===== */
  function showDamage(layer, tk, delta) {
    if (!layer || !delta) return;
    const tokEl = layer.querySelector(`[data-token-id="${tk.id}"]`);
    if (tokEl && delta < 0) {
      tokEl.classList.add("token-shake");
      setTimeout(() => tokEl.classList.remove("token-shake"), 480);
    }
    const el = document.createElement("div");
    el.className = "float-dmg " + (delta < 0 ? "dmg" : "heal");
    el.textContent = (delta > 0 ? "+" : "") + delta;
    el.style.left = (tk.x * CELL + CELL * (tk.size || 1) / 2) + "px";
    el.style.top = (tk.y * CELL) + "px";
    layer.appendChild(el);
    setTimeout(() => { try { el.remove(); } catch (e) {} }, 1300);
  }

  function hitFlash(layer, tk) {
    if (!layer) return;
    const el = layer.querySelector(`[data-token-id="${tk.id}"]`);
    if (!el) return;
    el.classList.add("token-hit");
    setTimeout(() => el.classList.remove("token-hit"), 500);
  }

  const WEATHERS = {
    jour: "☀️ Jour", crepuscule: "🌆 Crépuscule", nuit: "🌙 Nuit",
    pluie: "🌧️ Pluie", orage: "⛈️ Orage", neige: "❄️ Neige",
  };

  function renderWeather(el, map) {
    if (!el) return;
    const w = map.weather || "jour";
    el.className = "weather-layer weather-" + w;
    if (w === "pluie" || w === "orage") {
      let drops = "";
      for (let i = 0; i < 60; i++) {
        drops += `<span class="drop" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 1.2).toFixed(2)}s;animation-duration:${(0.7 + Math.random() * 0.5).toFixed(2)}s"></span>`;
      }
      el.innerHTML = `<div class="rain">${drops}</div>` + (w === "orage" ? '<div class="lightning"></div>' : "");
    } else {
      el.innerHTML = "";
    }
  }

  function setBgReadyCallback(fn) { onBgReady = fn; }

  return { get CELL() { return CELL; }, ZOOM_MIN, ZOOM_MAX, zoomIn, zoomOut, zoomReset, PING_MS, THEMES, WEATHERS, MAP_BGS, theme, cellKey, hash2, drawTerrain, drawFogLayer, renderTokens, shouldShowHp, addPing, renderPings, pixelToCell, setTextureReadyCallback, setBgReadyCallback, showDamage, hitFlash, renderWeather, computeVision, renderLighting, updateToken, drawTerrainCells, tokenVisionRadius, drawZones, setPingNotifyCallback, pingColor, lineIsClear, LOS_BLOCKERS };
})();
