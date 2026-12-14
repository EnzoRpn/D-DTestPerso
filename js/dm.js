/* ===== dm.js — écran Maître du Jeu ===== */
"use strict";

const DM = (() => {
  let session = null;
  let tab = "map";
  let container = null;

  const st = {
    tool: "select",
    selectedTokenId: null,
    pending: null,
    painting: false,
    brush: 1,
    undoStack: [],
    rulerA: null,
    lastPlaced: null,
    escBound: false,
    bestiaryFilter: "",
    bestiaryType: "",
    bestiaryCr: "",
    bestiarySort: "cr",
    selectedMonsterId: null,
    multiIds: [],
    tplA: null,
    tplShape: "cercle:2",
    encSel: [],
  };

  let els = {};

  function map() {
    return session.maps.find(m => m.id === session.activeMapId) || session.maps[0];
  }
  function mapTokens() {
    const m = map();
    return m ? session.tokens.filter(t => t.mapId === m.id) : [];
  }
  function findMonster(id) {
    return PRESET_MONSTERS.find(m => m.id === id) || session.bestiary.find(m => m.id === id) || null;
  }

  function commit() { Store.save(); }

  /* ===== Chronique de campagne (journal automatique) ===== */
  function chron(icon, text) {
    if (!session) return;
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({ t: Date.now(), icon, text });
    if (session.chronicle.length > 200) session.chronicle.length = 200;
    commit();
  }

  /* ===== Effets automatiques des états ===== */
  function hpToZeroChron(who) {
    chron("☠️", `${who} tombe à 0 PV !`);
  }

  function openConditionsModalFor(tk, after) {
    openModal(`États — ${esc(tk.name)}`, `
      <div class="grid-3">
        ${CONDITIONS.map(cond => `<label class="row">
          <input type="checkbox" value="${cond}" ${(tk.conditions || []).includes(cond) ? "checked" : ""}> <span>${cond}</span>
        </label>`).join("")}
      </div>
      <div class="muted tiny mt">Effets automatiques : <b>Entravé / Paralysé</b> = déplacement bloqué · <b>Aveuglé</b> = vision réduite à 1 case · <b>0 PV</b> = jeton à terre ☠️</div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "OK";
      ok.addEventListener("click", () => {
        tk.conditions = [...modal.querySelectorAll("input:checked")].map(x => x.value);
        commit(); modal.closest(".modal-backdrop").remove(); redraw(); renderInspector();
        if (after) after();
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  function mount(c, sessionId, tabName) {
    container = c;
    session = Store.getSession(sessionId);
    if (!session) { location.hash = "#/"; return; }
    tab = tabName || "map";
    render();
  }

  function render() {
    const tabs = [
      ["map", "🗺️ Cartes"],
      ["bestiary", "📖 Bestiaire"],
      ["combat", "⚔️ Combat"],
      ["players", "👥 Personnages"],
      ["dice", "🎲 Dés & Notes"],
      ["handouts", "📜 Handouts"],
      ["chronicle", "📖 Chronique"],
      ["music", "🎵 Musique"],
    ];
    container.innerHTML = `
      <div class="row-between" style="margin-bottom:.8rem">
        <div class="row">
          <h1 style="margin:0">🎭 ${esc(session.name)}</h1>
          <button class="small ghost" id="btn-rename-session">✏️ Renommer</button>
        </div>
        <div class="row">
          <button class="small" id="btn-export">⬇️ Exporter</button>
        </div>
      </div>
      <div class="sheet-tabs" id="dm-tabs">
        ${tabs.map(([id, label]) => `<button data-tab="${id}" class="${tab === id ? "active" : ""}">${(window.UIIcons && UIIcons.has(id) ? UIIcons.get(id) + " " : "") + label}</button>`).join("")}
      </div>
      <div id="dm-content"></div>
    `;
    container.querySelector("#btn-rename-session").addEventListener("click", () => {
      openModal("Renommer la campagne", `<div class="field"><label>Nom</label><input id="mi-name" value="${esc(session.name)}"></div>`, (m) => {
        const actions = m.querySelector(".modal-actions");
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Enregistrer";
        ok.addEventListener("click", () => {
          session.name = m.querySelector("#mi-name").value.trim() || session.name;
          commit(); m.closest(".modal-backdrop").remove(); render();
        });
        actions.prepend(ok);
      });
    });
    container.querySelector("#btn-export").addEventListener("click", () => Store.exportSession(session.id));
    container.querySelectorAll("#dm-tabs button").forEach(b =>
      b.addEventListener("click", () => { tab = b.dataset.tab; render(); })
    );

    const content = container.querySelector("#dm-content");
    if (tab === "map") renderMapTab(content);
    else if (tab === "bestiary") renderBestiaryTab(content);
    else if (tab === "combat") renderCombatTab(content);
    else if (tab === "players") renderPlayersTab(content);
    else if (tab === "dice") renderDiceTab(content);
    else if (tab === "handouts") renderHandoutsTab(content);
    else if (tab === "chronicle") renderChronicleTab(content);
    else if (tab === "music") renderMusicTab(content);
    renderTopbarSession();
  }

  function renderTopbarSession() {
    const el = document.getElementById("topbar-session");
    if (el) el.innerHTML = `MJ — <strong>${esc(session.name)}</strong>`;
  }

  function openInviteModal() {
    const link = location.origin + location.pathname + "#/player/" + session.id;
    openModal("🔗 Inviter des joueurs", `
      <p>Vos amis ouvrent ce lien dans leur navigateur : la campagne apparaît sur leur accueil, ils créent leur personnage et rejoignent la table.</p>
      <div class="row" style="gap:.4rem">
        <input id="invite-link" readonly value="${esc(link)}" style="flex:1">
        <button class="small" id="invite-copy" title="Copier le lien">📋 Copier</button>
      </div>
      <div class="muted tiny mt">Code de la campagne : <strong>${esc(session.id)}</strong> (collable dans « Rejoindre par code » sur l'accueil).</div>
      <div class="muted tiny mt">📡 Pour jouer à distance, la synchronisation doit être active (lancez « node server.js » ou Docker) et vos amis doivent pouvoir atteindre votre machine (même réseau local, ou tunnel/port redirigé de votre côté).</div>
    `, (modal) => {
      const c = modal.querySelector("#invite-copy");
      if (c) c.addEventListener("click", () => {
        const inp = modal.querySelector("#invite-link");
        const done = () => toast("Lien copié — partagez-le avec vos joueurs");
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(done, () => { inp.select(); document.execCommand("copy"); done(); });
        else { inp.select(); document.execCommand("copy"); done(); }
      });
    });
  }

  function renderMapTab(content) {
    const m = map();
    content.innerHTML = `
      <div class="layout-3col">
        <div class="panel">
          <div class="panel-title"><h3>Cartes</h3><button class="small primary" id="btn-new-map">+ Nouvelle</button></div>
          <div id="maps-list"></div>
        </div>
        <div class="panel">
          <div class="panel-title">
            <h3 id="map-name">${esc(m ? m.name : "")}</h3>
            <div class="row">
              <button class="small" id="btn-rename-map" title="Renommer">✏️</button>
              <button class="small" id="btn-resize-map" title="Redimensionner">📐</button>
              <button class="small" id="btn-invite" title="Inviter des joueurs : copiez le lien de la campagne">🔗 Inviter</button>
              <button class="small" id="dm-voice" title="Vocal de table (expérimental) — audio pair-à-pair entre les appareils connectés à la campagne">🎙️ Vocal</button>
              <button class="small" id="btn-fullscreen" title="Plein écran (afficher la table)">⛶️</button>
              <button class="small" id="btn-table" title="Mode Table (v20) : carte plein cadre + ordre d'initiative en bandeau, conçu pour l'écran posé sur la table">🖥️ Table</button>
              <button class="small danger" id="btn-del-map" title="Supprimer">🗑️</button>
            </div>
          </div>
          <div class="map-settings" style="margin-bottom:.6rem">
            <div class="row" style="gap:.4rem">
              <label class="field"><span>Thème</span>
                <select id="map-theme">
                  ${Object.entries(MapView.THEMES).map(([k, t]) => `<option value="${k}" ${m.theme === k ? "selected" : ""}>${t.name}</option>`).join("")}
                </select>
              </label>
              <label class="field"><span>Météo</span>
                <select id="map-weather" title="Météo et heure (teinte + effets sur la carte, côté MJ et joueurs)">
                  ${Object.entries(MapView.WEATHERS).map(([k, label]) => `<option value="${k}" ${(m.weather || "jour") === k ? "selected" : ""}>${label}</option>`).join("")}
                </select>
              </label>
              <label class="field"><span>Fond</span>
                <select id="map-bg" title="Illustration de fond sous la grille (visible MJ + joueurs)">
                  <option value="">— Aucun —</option>
                  ${MapView.MAP_BGS.map(b => `<option value="${b.key}" ${m.bg === b.key ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
                  <option value="__custom" ${m.bgUrl ? "selected" : ""}>🖼️ Mon image…</option>
                </select>
              </label>
              <input type="file" id="map-bg-file" accept="image/*" hidden>
            </div>
            <div class="row" style="gap:.4rem">
              <label class="field toggle"><input type="checkbox" id="map-monster-hp" ${session.showMonsterHp ? "checked" : ""}>
                <span>PV monstres/PNJ</span>
              </label>
              <label class="field toggle" title="Vision et éclairage dynamiques des PJ"><input type="checkbox" id="map-light" ${(m.light !== false) ? "checked" : ""}>
                <span>🕯️ Éclairage</span>
              </label>
              <label class="field"><span>🎭 Scène</span>
                <select id="map-scene" title="Ambiance vivante de la table : particules + teinte, visibles par tous les écrans (v20)">
                  ${(window.Scenes ? Scenes.LIST : [{ key: "off", name: "— Aucune —" }]).map(s => `<option value="${s.key}" ${(session.scene || "off") === s.key ? "selected" : ""}>${s.name}</option>`).join("")}
                </select>
              </label>
            </div>
          </div>
          <div class="toolbar" id="toolbar" style="margin-bottom:.6rem"></div>
          <div class="map-frame">
          <div class="toolbar" id="token-toolbar" style="margin-bottom:.6rem">
            <button class="small" id="btn-encounter" title="Génère des créatures adaptées au niveau du groupe, placées aléatoirement">🎲 Rencontre aléatoire</button>
            <button class="small" id="btn-treasure" title="Tire un trésor selon le FP et place un coffre à butin">💰 Trésor &amp; butin</button>
            <button class="small" id="btn-dungeon" title="Génère un donjon complet : salles, couloirs, portes, monstres adaptés au niveau et coffres au trésor">🏰 Générer un donjon</button>
          </div>
          <div class="zoom-ctl">
            <button data-zoom="out" title="Dézoomer la carte">−</button>
            <span id="zoom-val" title="Taille d'une case en pixels">34</span>
            <button data-zoom="in" title="Zoomer la carte">+</button>
            <button data-zoom="reset" title="Taille normale">⟲</button>
            <button id="btn-fs2" title="Plein écran (mode TV)">⛶</button>
          </div>
          </div>
          <div class="map-wrap" id="map-wrap">
            <div id="map-stage" style="position:relative;pointer-events:none">
              <canvas id="map-canvas"></canvas>
              <div id="weather-layer" style="position:absolute;inset:0;pointer-events:none;z-index:9"></div>
              <div id="tokens-layer" style="position:absolute;inset:0;pointer-events:none"></div>
              <canvas id="fog-canvas" style="position:absolute;inset:0;pointer-events:none;opacity:.5;z-index:10"></canvas>
              <canvas id="light-canvas" style="position:absolute;inset:0;pointer-events:none;z-index:11"></canvas>
              <div id="pings-layer" style="position:absolute;inset:0;pointer-events:none;z-index:12"></div>
            </div>
          </div>
          <div class="muted tiny mt">Peignez le terrain au clic-glisser (taille de pinceau réglable, <b>clic droit = effacer</b>, <b>Ctrl+Z</b> pour annuler). Outil 🖐️ Select : déplacez les jetons. Outil 📏 Mesure : distance entre deux points (cases, mètres, pieds). Outil 📍 Ping : signalez un point (visible par tous). Le brouillard apparaît en voile côté MJ et masque tout côté joueur.</div>
        </div>
        <div class="panel" id="inspector"></div>
      </div>
    `;

    if (!m) return;

    renderMapsList();
    renderToolbar();
    renderTokenToolbar();
    bindZoomCtl();

    els.wrap = content.querySelector("#map-wrap");
    els.canvas = content.querySelector("#map-canvas");
    els.fogCanvas = content.querySelector("#fog-canvas");
    els.tokensLayer = content.querySelector("#tokens-layer");
    els.pingsLayer = content.querySelector("#pings-layer");
    els.weatherLayer = content.querySelector("#weather-layer");
    els.lightCanvas = content.querySelector("#light-canvas");
    els.inspector = content.querySelector("#inspector");

    content.querySelector("#map-theme").addEventListener("change", e => {
      m.theme = e.target.value; commit(); redraw();
      if (window.Sound) Sound.setAmbience(m.theme, m.weather, "dm:" + session.id);
    });
    content.querySelector("#map-weather").addEventListener("change", e => {
      m.weather = e.target.value; commit();
      MapView.renderWeather(els.weatherLayer, m);
    });
    /* v20 — scène d'ambiance vivante (particules + teinte, synchronisée) */
    const sceneSel = content.querySelector("#map-scene");
    if (sceneSel) sceneSel.addEventListener("change", e => {
      if (window.Scenes) Scenes.set(session, e.target.value);
      updateTableHud();
      toast("🎭 Scène appliquée pour toute la table : " + e.target.selectedOptions[0].textContent);
    });
    content.querySelector("#map-bg").addEventListener("change", e => {
      if (e.target.value === "__custom") { content.querySelector("#map-bg-file").click(); return; }
      m.bg = e.target.value || null; m.bgUrl = null; commit(); redraw();
    });
    content.querySelector("#map-bg-file").addEventListener("change", e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const apply = u => {
        if (!u) { toast("Image illisible \u2014 essayez un JPG/PNG"); return; }
        m.bg = null; m.bgUrl = u; commit(); redraw();
        toast("🖼️ Fond personnalisé appliqué (visible côté joueurs)");
      };
      if (window.Sync && Sync.isActive()) {
        Sync.uploadFile(file, u => {
          if (u) apply(u);
          else imageFileToDataURL(file, { max: 1920 }, apply);
        });
      } else {
        imageFileToDataURL(file, { max: 1920 }, apply);
      }
    });
    content.querySelector("#map-monster-hp").addEventListener("change", e => {
      session.showMonsterHp = e.target.checked; commit(); redraw();
    });
    content.querySelector("#map-light").addEventListener("change", e => {
      m.light = e.target.checked; commit(); redraw();
      toast(m.light ? "🕯️ Éclairage dynamique activé : obscurité autour des PJ, murs et portes bloquent la vision" : "Éclairage dynamique désactivé : tout est visible");
    });

    MapView.setTextureReadyCallback(redraw);
    MapView.setBgReadyCallback(redraw);
    MapView.setPingNotifyCallback(p => {
      if (p.who !== "MJ") {
        if (window.Sound) Sound.ping();
        toast("📍 " + p.who + " signale un point sur la carte");
      }
    });
    content.querySelector("#btn-fullscreen").addEventListener("click", toggleFullscreen);
    /* v20 — Mode Table : plein cadre pour l'écran posé sur la table */
    content.querySelector("#btn-table")?.addEventListener("click", toggleTableMode);
    content.querySelector("#btn-invite").addEventListener("click", openInviteModal);

    const vBtn = content.querySelector("#dm-voice");
    if (vBtn && window.Voice) {
      const label = () => {
        const n = Voice.peerNames().length;
        vBtn.textContent = Voice.isJoined() ? (Voice.isMuted() ? "🔇 Micro coupé (" + n + ")" : "🎙️ Vocal (" + n + ")") : "🎙️ Vocal";
      };
      label();
      vBtn.addEventListener("click", () => {
        if (Voice.isJoined()) { Voice.toggleMute(); label(); return; }
        Voice.join(session.id, "MJ", label).then(ok => { if (ok) label(); });
      });
    }

    redraw();
    bindCanvasEvents();
    renderInspector();
    MapView.renderWeather(els.weatherLayer, m);
    if (window.Sound) Sound.setAmbience(m.theme, m.weather, "dm:" + session.id);
  }

  function renderMapsList() {
    const list = container.querySelector("#maps-list");
    list.innerHTML = session.maps.length ? "" : `<div class="empty">Aucune carte</div>`;
    session.maps.forEach(mp => {
      const item = document.createElement("div");
      item.className = "list-item" + (mp.id === session.activeMapId ? " selected" : "");
      item.innerHTML = `<div class="grow ellip">${esc(mp.name)}</div><span class="badge">${mp.cols}×${mp.rows}</span><button class="small icon" data-dup="1" title="Dupliquer cette carte (jetons et zones compris)">⍉</button>`;
      item.querySelector("[data-dup]").addEventListener("click", e => {
        e.stopPropagation();
        duplicateMap(mp);
      });
      item.addEventListener("click", () => {
        session.activeMapId = mp.id; st.selectedTokenId = null; commit(); render();
      });
      list.appendChild(item);
    });
    container.querySelector("#btn-new-map").addEventListener("click", () => {
      openModal("Nouvelle carte", `
        <div class="grid-3">
          <div class="field"><label>Nom</label><input id="nm-name" value="Donjon niveau 2"></div>
          <div class="field"><label>Colonnes</label><input id="nm-cols" type="number" value="30" min="10" max="96"></div>
          <div class="field"><label>Lignes</label><input id="nm-rows" type="number" value="20" min="10" max="72"></div>
        </div>`, (modal) => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Créer";
        ok.addEventListener("click", () => {
          const newMap = Store.createMapObject(
            modal.querySelector("#nm-name").value,
            Math.min(96, Math.max(10, +modal.querySelector("#nm-cols").value || 30)),
            Math.min(72, Math.max(10, +modal.querySelector("#nm-rows").value || 20))
          );
          session.maps.push(newMap);
          session.activeMapId = newMap.id;
          commit(); modal.closest(".modal-backdrop").remove(); render();
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    container.querySelector("#btn-rename-map").addEventListener("click", () => {
      const m = map();
      openModal("Renommer la carte", `<div class="field"><label>Nom</label><input id="rm-name" value="${esc(m.name)}"></div>`, (modal) => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "OK";
        ok.addEventListener("click", () => {
          m.name = modal.querySelector("#rm-name").value.trim() || m.name;
          commit(); modal.closest(".modal-backdrop").remove(); render();
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    container.querySelector("#btn-resize-map").addEventListener("click", () => {
      const m = map();
      openModal("Redimensionner", `
        <div class="grid-2">
          <div class="field"><label>Colonnes</label><input id="rz-cols" type="number" value="${m.cols}" min="10" max="96"></div>
          <div class="field"><label>Lignes</label><input id="rz-rows" type="number" value="${m.rows}" min="10" max="72"></div>
        </div>`, (modal) => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Appliquer";
        ok.addEventListener("click", () => {
          m.cols = Math.min(96, Math.max(10, +modal.querySelector("#rz-cols").value || m.cols));
          m.rows = Math.min(72, Math.max(10, +modal.querySelector("#rz-rows").value || m.rows));
          commit(); modal.closest(".modal-backdrop").remove(); render();
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    container.querySelector("#btn-del-map").addEventListener("click", () => {
      if (session.maps.length <= 1) { toast("Gardez au moins une carte", "error"); return; }
      const m = map();
      session.tokens = session.tokens.filter(t => t.mapId !== m.id);
      session.maps = session.maps.filter(x => x.id !== m.id);
      session.activeMapId = session.maps[0].id;
      commit(); render();
    });
  }

  const TOOL_DEFS = [
    ["Outils", [
      ["select", "\u270b", "S\u00e9lection / d\u00e9placer (\u00c9chap pour revenir)"],
      ["ping", "\ud83d\udccd", "Ping (signaler un point aux joueurs)"],
      ["ruler", "\ud83d\udccf", "Mesure de distance"],
      ["gabarit", "\ud83c\udf00", "Gabarit de sort (zone d'effet)"],
      ["zone", "\ud83c\udfaf", "Zone de rencontre (dessiner un d\u00e9clencheur)"],
    ]],
    ["Terrain", [
      ["wall", "\ud83e\uddf1", "Mur (bloque la vision)"],
      ["floor", "\ud83d\udfeb", "Sol"],
      ["water", "\ud83c\udf0a", "Eau"],
      ["difficult", "\ud83c\udf3f", "Terrain difficile"],
      ["door", "\ud83d\udeaa", "Porte (clic pour ouvrir/fermer)"],
      ["pit", "\ud83d\udd73\ufe0f", "Fosse"],
      ["lava", "\ud83c\udf0b", "Lave"],
      ["arbre", "\ud83c\udf33", "Arbre"],
      ["rocher", "\ud83e\udea8", "Rocher"],
      ["escaliers", "\ud83e\ude9c", "Escaliers"],
      ["erase", "\ud83e\uddf9", "Gomme"],
    ]],
    ["Brouillard", [
      ["fog", "\ud83c\udf2b\ufe0f", "Peindre le brouillard"],
      ["unfog", "\ud83d\udca1", "R\u00e9v\u00e9ler"],
    ]],
  ];
  const TOOL_NAMES = {};
  TOOL_DEFS.forEach(([, items]) => items.forEach(([id, , lab]) => { TOOL_NAMES[id] = lab; }));

  function renderToolbar() {
    const tb = container.querySelector("#toolbar");
    tb.innerHTML =
      TOOL_DEFS.map(([label, items]) =>
        `<div class="tool-group">
          <span class="tool-group-label">${label}</span>
          ${items.map(([id, ic, lab]) =>
            `<button class="tool-btn ${st.tool === id ? "active" : ""}" data-tool="${id}" title="${lab}" aria-label="${lab}">${ic}</button>`).join("")}
        </div>`).join("") +
      `<div class="tool-sep"></div>
      <div class="tool-group">
        <span class="tool-group-label">R\u00e9glages</span>
        <select id="brush-size" class="mini-sel" title="Taille du pinceau (terrain, gomme, brouillard)">
          <option value="1">1 case</option>
          <option value="2">3\u00d73</option>
          <option value="3">5\u00d75</option>
        </select>
        <select id="template-shape" class="mini-sel" title="Forme du gabarit de sort (zone d'effet 5e)">
          <option value="cercle:1">Cercle 3 m</option>
          <option value="cercle:2">Cercle 6 m</option>
          <option value="cercle:3">Cercle 9 m</option>
          <option value="cone:2">C\u00f4ne 3 m</option>
          <option value="cone:4">C\u00f4ne 6 m</option>
          <option value="cone:6">C\u00f4ne 9 m</option>
          <option value="ligne:2">Ligne 3 m</option>
          <option value="ligne:4">Ligne 6 m</option>
          <option value="ligne:6">Ligne 9 m</option>
        </select>
      </div>
      <div class="tool-sep"></div>
      <div class="tool-group">
        <button class="small" id="btn-undo" title="Annuler la derni\u00e8re retouche (Ctrl+Z)">\u21a9\ufe0f Annuler</button>
        <button class="small" id="btn-clear-fog" title="Supprimer tout le brouillard">\ud83d\udc41\ufe0f Tout r\u00e9v\u00e9ler</button>
        <button class="small" id="btn-zones" title="G\u00e9rer les zones de d\u00e9clenchement de rencontre">\ud83c\udfaf Zones (${((map() && map().zones) || []).length})</button>
        <span class="tool-current" id="tool-current">${esc(TOOL_NAMES[st.tool] || "S\u00e9lection")}</span>
      </div>`;
    const bs = tb.querySelector("#brush-size");
    bs.value = String(st.brush);
    bs.addEventListener("change", () => { st.brush = +bs.value || 1; });
    const tsel = tb.querySelector("#template-shape");
    tsel.value = st.tplShape;
    tsel.addEventListener("change", () => { st.tplShape = tsel.value; });
    tb.querySelectorAll("[data-tool]").forEach(b => b.addEventListener("click", () => {
      st.tool = b.dataset.tool;
      tb.querySelectorAll("[data-tool]").forEach(x => x.classList.toggle("active", x.dataset.tool === st.tool));
      cancelPending(false);
      clearMulti();
      hideTemplate();
      updateCursor();
    }));
    container.querySelector("#btn-undo").addEventListener("click", undoPaint);
    container.querySelector("#btn-zones").addEventListener("click", openZonesModal);
    container.querySelector("#btn-clear-fog").addEventListener("click", () => {
      pushUndo(); map().fog = {}; commit(); redrawFog();
    });
  }

  function zoneGhostEl() {
    let g = els.wrap.querySelector("#zone-ghost");
    if (!g) {
      g = document.createElement("div");
      g.id = "zone-ghost";
      g.style.cssText = "position:absolute;display:none;pointer-events:none;z-index:10;background:rgba(214,69,65,.22);border:2px dashed rgba(214,69,65,.9);border-radius:6px";
      els.wrap.appendChild(g);
    }
    return g;
  }

  function showZoneGhost(a, b) {
    const g = zoneGhostEl();
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x) + 1, h = Math.abs(b.y - a.y) + 1;
    g.style.display = "block";
    g.style.left = (x * MapView.CELL) + "px";
    g.style.top = (y * MapView.CELL) + "px";
    g.style.width = (w * MapView.CELL) + "px";
    g.style.height = (h * MapView.CELL) + "px";
  }

  function hideZoneGhost() {
    if (!els.wrap) return;
    const g = els.wrap.querySelector("#zone-ghost");
    if (g) g.style.display = "none";
  }

  function openZoneModal(z) {
    const mons = PRESET_MONSTERS.concat(session.bestiary || []);
    openModal("Zone de déclenchement", `
      <div class="muted tiny">Zone de ${z.w}×${z.h} cases. Quand un personnage y entre, la rencontre se déclenche automatiquement : créatures placées dans la zone et ajoutées au combat.</div>
      <div class="grid-2 mt">
        <div class="field"><label>Monstre</label>
          <select id="zone-mon">${mons.map(mo => `<option value="${esc(mo.id)}">${esc(mo.name)} (FP ${mo.cr})</option>`).join("")}</select>
        </div>
        <div class="field"><label>Nombre</label><input id="zone-n" type="number" min="1" max="12" value="2"></div>
      </div>
      <div class="field"><label>Nom de la zone (chronique)</label><input id="zone-name" value="Embuscade"></div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Créer la zone";
      ok.addEventListener("click", () => {
        const m = map();
        m.zones = m.zones || [];
        m.zones.push({
          id: Store.uid("zone"), x: z.x, y: z.y, w: z.w, h: z.h, fired: false,
          monsters: [{ id: modal.querySelector("#zone-mon").value, n: Math.max(1, +modal.querySelector("#zone-n").value || 1) }],
          name: modal.querySelector("#zone-name").value.trim() || "Zone",
        });
        commit(); redraw();
        modal.closest(".modal-backdrop").remove();
        toast("🎯 Zone créée — elle se déclenchera quand un PJ y entrera (outil Select pour déplacer un jeton dessus afin de tester)");
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  function openZonesModal() {
    const m = map();
    const zones = m.zones || [];
    openModal("Zones de déclenchement — " + esc(m.name), `
      ${zones.length ? "" : '<div class="empty">Aucune zone. Outil 🎯 Zone : tracez un rectangle sur la carte.</div>'}
      ${zones.map(z => `
        <div class="list-item" style="opacity:${z.fired ? .55 : 1}">
          <div class="grow">
            <strong>${z.fired ? "✅" : "🎯"} ${esc(z.name || "Zone")}</strong>
            <div class="tiny muted">${z.w}×${z.h} cases à (${z.x};${z.y}) — ${z.monsters.map(mv => { const mo = PRESET_MONSTERS.concat(session.bestiary || []).find(x => x.id === mv.id); return (mo ? mo.name : mv.id) + " ×" + (mv.n || 1); }).join(", ")}</div>
          </div>
          ${z.fired ? '<button class="small" data-rearm="1">Réarmer</button>' : ""}
          <button class="small" data-zdup="1" title="Dupliquer la zone (décalée d'une case)">⍉</button>
          <button class="small danger" data-zdel="1">✕</button>
        </div>`).join("")}
    `, (modal) => {
      modal.querySelectorAll("[data-zdel]").forEach(b => b.addEventListener("click", () => {
        const row = b.closest(".list-item");
        const idx = [...modal.querySelectorAll(".list-item")].indexOf(row);
        m.zones.splice(idx, 1);
        commit(); redraw();
        row.remove();
      }));
      modal.querySelectorAll("[data-zdup]").forEach(b => b.addEventListener("click", () => {
        const row = b.closest(".list-item");
        const idx = [...modal.querySelectorAll(".list-item")].indexOf(row);
        const z = m.zones[idx];
        const nx = Math.min(m.cols - 1, z.x + 1), ny = Math.min(m.rows - 1, z.y + 1);
        m.zones.push({ ...JSON.parse(JSON.stringify(z)), id: Store.uid("zn"), x: nx, y: ny, fired: false });
        commit(); redraw();
        modal.closest(".modal-backdrop").remove();
        openZonesModal();
      }));
      modal.querySelectorAll("[data-rearm]").forEach(b => b.addEventListener("click", () => {
        const row = b.closest(".list-item");
        const idx = [...modal.querySelectorAll(".list-item")].indexOf(row);
        m.zones[idx].fired = false;
        commit(); redraw();
        modal.closest(".modal-backdrop").remove();
        openZonesModal();
      }));
    });
  }

  function freeCellInZone(m, z) {
    for (let tries = 0; tries < 60; tries++) {
      const x = z.x + Math.floor(Math.random() * z.w);
      const y = z.y + Math.floor(Math.random() * z.h);
      if (!session.tokens.some(t => t.mapId === m.id && t.x === x && t.y === y)) return { x, y };
    }
    return freeRandomCell();
  }

  function checkZones() {
    const m = map();
    if (!m || !Array.isArray(m.zones) || !m.zones.length) return;
    let changed = false;
    for (const z of m.zones) {
      if (z.fired || !Array.isArray(z.monsters) || !z.monsters.length) continue;
      const inside = session.tokens.some(t => t.mapId === m.id && t.kind === "pc" && !t.hidden && !t.prop
        && t.x >= z.x && t.x < z.x + z.w && t.y >= z.y && t.y < z.y + z.h);
      if (!inside) continue;
      z.fired = true; changed = true;
      let placed = 0;
      const mons = PRESET_MONSTERS.concat(session.bestiary || []);
      for (const mv of z.monsters) {
        const mon = mons.find(x => x.id === mv.id);
        if (!mon) continue;
        addMonsterToCombat(mon, mv.n || 1);
        for (let i = 0; i < (mv.n || 1); i++) {
          placeMonsterToken(mon, freeCellInZone(m, z));
          placed++;
        }
      }
      if (window.Sound) Sound.roar();
      chron("🎯", `${z.name || "Zone"} : la rencontre se déclenche ! ${placed} créature(s) placée(s) et ajoutée(s) au combat.`);
      toast("🎯 Rencontre déclenchée : créatures placées et ajoutées au combat !");
    }
    if (changed) { commit(); redraw(); }
  }

  function updateCursor() {
    if (els.wrap) els.wrap.style.cursor = (st.tool !== "select" || st.pending) ? "crosshair" : "default";
    const tc = container && container.querySelector("#tool-current");
    if (tc) tc.textContent = TOOL_NAMES[st.tool] || "Sélection";
  }

  function cancelPending(notify) {
    if (st.pending && notify) toast("Placement annulé");
    st.pending = null;
    hideGhost();
    updatePendingLabel();
    updateCursor();
  }

  function bindEscape() {
    if (st.escBound) return;
    st.escBound = true;
    document.addEventListener("keydown", ev => {
      if (ev.key === "z" && (ev.ctrlKey || ev.metaKey) && container && container.querySelector("#toolbar")) {
        ev.preventDefault();
        undoPaint();
        return;
      }
      if (ev.key !== "Escape") return;
      let used = false;
      /* v20 : Échap quitte d'abord le Mode Table */
      if (document.body.classList.contains("table-mode")) { toggleTableMode(); ev.preventDefault(); return; }
      if (st.pending) { cancelPending(true); used = true; }
      if (st.multiIds.length) { clearMulti(); renderInspector(); used = true; }
      hideTemplate();
      if (st.tool !== "select") {
        st.tool = "select";
        const tb = container && container.querySelector("#toolbar");
        if (tb) tb.querySelectorAll("[data-tool]").forEach(x => x.classList.toggle("active", x.dataset.tool === "select"));
        updateCursor();
        used = true;
      }
      if (used) ev.preventDefault();
    });
  }

  function renderTokenToolbar() {
    const tb = container.querySelector("#token-toolbar");
    tb.innerHTML = `
      <div class="tool-group">
        <span class="tool-group-label">Jetons</span>
        <button class="small" id="btn-place-custom">➕ Jeton personnalisé</button>
      <button class="small" id="btn-place-prop">🌳 Décor &amp; obstacles</button>
      <button class="small" id="btn-encounter" title="Génère des créatures adaptées au niveau du groupe, placées aléatoirement">🎲 Rencontre</button>
      <button class="small" id="btn-treasure" title="Tire un trésor selon le FP et place un coffre à butin">💰 Trésor</button>
      <button class="small" id="btn-dungeon" title="Génère un donjon complet : salles, couloirs, portes, monstres adaptés au niveau et coffres au trésor">🏰 Générer un donjon</button>
      </div>
      <div class="tool-group">
        <span class="tool-group-label">Personnage</span>
      <select id="quick-pc" style="width:auto">
        <option value="">— Placer un personnage —</option>
        ${session.characters.map(pc => `<option value="${pc.id}">${esc(pc.name)}</option>`).join("")}
      </select>
      <span class="muted tiny" id="pending-label"></span>
      </div>
    `;
    tb.querySelector("#btn-place-custom").addEventListener("click", openCustomTokenModal);
    tb.querySelector("#btn-place-prop").addEventListener("click", openPropsModal);
    tb.querySelector("#btn-encounter").addEventListener("click", randomEncounter);
    tb.querySelector("#btn-treasure").addEventListener("click", openTreasureModal);
    tb.querySelector("#btn-dungeon").addEventListener("click", () => openDungeonModal(container.querySelector("#dm-content")));
    tb.querySelector("#quick-pc").addEventListener("change", e => {
      const pc = session.characters.find(c => c.id === e.target.value);
      if (!pc) return;
      setPending(pcToPending(pc));
      tb.querySelector("#quick-pc").value = "";
    });
    updatePendingLabel();
  }

  function pcToPending(pc) {
    return {
      kind: "pc", name: pc.name, hp: pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax,
      maxHp: pc.hpMax, ac: armorAC(pc) || pc.ac, icon: pc.icon || "🧝", color: "#2f6f8f",
      size: 1, characterId: pc.id, showHp: true, prop: false,
    };
  }

  function openPropsModal() {
    openModal("Décor & obstacles", `
      <div class="muted tiny" style="margin-bottom:.6rem">Éléments de décor sans PV (arbres, rochers, mobilier…). Cliquez-en un puis placez-le sur la carte.</div>
      <div class="grid-3">
        ${ASSET_PROPS.map(p => `
          <button class="card clickable" data-prop="${p.id}" style="display:flex;align-items:center;gap:.5rem;text-align:left">
            <span style="width:28px;height:28px;border-radius:50%;background:${p.color};display:inline-flex;align-items:center;justify-content:center;flex:none">
              <img src="assets/icons/${esc(ASSET_ICONS[p.icon])}.svg" alt="" style="width:20px;height:20px">
            </span>
            <span>${esc(p.name)}</span>
          </button>`).join("")}
      </div>
    `, (modal) => {
      modal.querySelectorAll("[data-prop]").forEach(b => b.addEventListener("click", () => {
        const p = ASSET_PROPS.find(x => x.id === b.dataset.prop);
        if (!p) return;
        setPending({
          kind: "npc", prop: true, showHp: false, name: p.name,
          hp: 0, maxHp: 0, ac: 0, icon: "asset:" + p.icon, color: p.color,
          size: p.size,
        });
        modal.closest(".modal-backdrop").remove();
      }));
    });
  }

  function setPending(p) {
    st.pending = p;
    hideGhost();
    updatePendingLabel();
    updateCursor();
    toast(`${p.name} : cliquez sur la carte pour le poser (placement répétable, Échap pour quitter)`);
  }

  function updatePendingLabel() {
    const el = container.querySelector("#pending-label");
    if (!el) return;
    if (!st.pending) { el.innerHTML = ""; return; }
    el.innerHTML = `→ <b>${esc(st.pending.name)}</b> : cliquez pour le poser (autant de fois que voulu) <button class="small danger" id="pending-cancel" title="Annuler le placement (Échap)">✕</button>`;
    const c = el.querySelector("#pending-cancel");
    if (c) c.addEventListener("click", ev => { ev.stopPropagation(); cancelPending(true); });
  }

  function openCustomTokenModal() {
    let uploadedImg = null;
    openModal("Jeton personnalisé", `
      <div class="grid-3">
        <div class="field"><label>Nom</label><input id="ct-name" value="PNJ"></div>
        <div class="field"><label>PV max</label><input id="ct-hp" type="number" value="10" min="1"></div>
        <div class="field"><label>CA</label><input id="ct-ac" type="number" value="10" min="0"></div>
        <div class="field"><label>Icône</label>${iconPickerHTML("ct-icon", "👤")}</div>
        <div class="field"><label>Couleur</label><input id="ct-color" type="color" value="#8a5a2c"></div>
        <div class="field"><label>Taille</label><select id="ct-size">
          <option value="0.5">Petit (½)</option><option value="1" selected>Moyen</option>
          <option value="2">Grand (2)</option><option value="3">Très grand (3)</option>
        </select></div>
      </div>
      <div class="field mt" style="grid-column:1/-1"><label>Image personnalisée (facultatif — recadrée en carré)</label>
        <input type="file" id="ct-img" accept="image/*">
      </div>
      <label class="row tiny muted mt" style="cursor:pointer">
        <input type="checkbox" id="ct-showhp"> Afficher les PV au-dessus du jeton
      </label>`, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Placer";
      ok.addEventListener("click", () => {
        const hp = +modal.querySelector("#ct-hp").value || 10;
        st.pending = {
          kind: "npc",
          name: modal.querySelector("#ct-name").value || "PNJ",
          hp, maxHp: hp,
          ac: +modal.querySelector("#ct-ac").value || 10,
          icon: uploadedImg ? "img:" + uploadedImg : modal.querySelector("#ct-icon").value,
          color: modal.querySelector("#ct-color").value,
          size: +modal.querySelector("#ct-size").value || 1,
          showHp: modal.querySelector("#ct-showhp").checked,
          prop: false,
        };
        modal.closest(".modal-backdrop").remove();
        updatePendingLabel();
        toast("Cliquez sur la carte pour placer le jeton");
      });
      modal.querySelector(".modal-actions").prepend(ok);
      modal.querySelector("#ct-img").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        processTokenImage(file, dataUrl => {
          uploadedImg = dataUrl;
          modal.querySelector("#ct-icon").disabled = true;
          modal.querySelector("#ct-icon").title = "Image personnalisée sélectionnée";
          toast("Image chargée : elle sera utilisée comme jeton");
        });
      });
    });
  }

  function bindZoomCtl() {
    const ctl = document.querySelector(".zoom-ctl");
    if (!ctl) return;
    const apply = () => {
      try { redraw(); } catch (e) {}
      try {
        const m = map();
        if (m && els.weatherLayer) MapView.renderWeather(els.weatherLayer, m);
      } catch (e) {}
      try {
        const g = document.querySelector("#marquee-box");
        if (g) g.style.display = "none";
        if (st.marquee) st.marquee = null;
      } catch (e) {}
      const v = ctl.querySelector("#zoom-val");
      if (v) v.textContent = String(MapView.CELL);
    };
    const bi = ctl.querySelector('[data-zoom="in"]');
    const bo = ctl.querySelector('[data-zoom="out"]');
    const br = ctl.querySelector('[data-zoom="reset"]');
    if (bi) bi.addEventListener("click", () => { MapView.zoomIn(); apply(); });
    if (bo) bo.addEventListener("click", () => { MapView.zoomOut(); apply(); });
    if (br) br.addEventListener("click", () => { MapView.zoomReset(); apply(); });
    const fsb = ctl.querySelector("#btn-fs2");
    if (fsb) fsb.addEventListener("click", toggleFullscreen);
  }

  /* ===== v20 — Mode Table : la carte plein cadre + bandeau d'initiative pour l'écran de table ===== */
  function toggleTableMode() {
    const on = !document.body.classList.contains("table-mode");
    document.body.classList.toggle("table-mode", on);
    if (on) { buildTableHud(); toast("🖥️ Mode Table : Échap ou le bouton ✕ pour revenir"); }
    else { const h = document.getElementById("table-hud"); if (h) h.remove(); }
  }

  function updateTableHud() {
    if (!document.body.classList.contains("table-mode")) return;
    buildTableHud();
  }

  function buildTableHud() {
    let hud = document.getElementById("table-hud");
    if (!hud) {
      hud = document.createElement("div");
      hud.id = "table-hud";
      hud.setAttribute("aria-hidden", "false");
      document.body.appendChild(hud);
      const close = document.createElement("button");
      close.id = "table-hud-close";
      /* × (U+00D7) plutôt que ✕ (U+2715) : présent dans toutes les polices système */
      close.textContent = "× Quitter le mode Table";
      close.addEventListener("click", toggleTableMode);
      document.body.appendChild(close);
    }
    const cbs = (session.combatants || []).slice().sort((a, b) => (b.initiative || 0) - (a.initiative || 0));
    const cur = (session.combat && session.combat.active && session.combatants[session.combat.turnIndex]) || null;
    const sceneName = window.Scenes ? (Scenes.LIST.find(s => s.key === (session.scene || "off")) || {}).name || "" : "";
    hud.innerHTML = `
      <div class="th-scene">${sceneName && sceneName !== "— Aucune —" ? sceneName : ""}</div>
      <div class="th-title">${esc(session.name)}</div>
      <div class="th-init">
        ${cbs.length ? cbs.map(c => `
          <span class="th-chip${cur && c.id === cur.id ? " turn" : ""}">
            <b>${c.initiative != null ? c.initiative : "—"}</b> ${esc(c.name || "?")}${(c.hp != null && c.maxHp) ? `<i>${c.hp}/${c.maxHp}</i>` : ""}
          </span>`).join("") : `<span class="th-empty">Lancez l'initiative dans l'onglet ⚔️ Combat pour l'afficher ici</span>`}
      </div>`;
  }

  function toggleFullscreen() {
    if (!els.wrap) return;
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (els.wrap.requestFullscreen) {
        els.wrap.requestFullscreen().catch(() => {});
      }
    } catch (e) {}
  }

  function redraw() {
    const m = map();
    if (!m || !els.canvas) return;
    MapView.drawTerrain(els.canvas, m);
    MapView.drawZones(els.canvas, m);
    MapView.drawFogLayer(els.fogCanvas, m);
    if (els.lightCanvas) {
      if (m.light) { els.lightCanvas.style.display = ""; MapView.renderLighting(els.lightCanvas, m, session.tokens); }
      else els.lightCanvas.style.display = "none";
    }
    MapView.drawFogLayer(els.fogCanvas, m);
    MapView.renderTokens(els.tokensLayer, m, session.tokens, {
      selectedId: st.selectedTokenId, respectFog: false, hideInvisible: false,
      showMonsterHp: session.showMonsterHp,
      turnTokenId: turnTokenId(),
    });
    MapView.renderPings(els.pingsLayer, session, m);
    bindTokenEvents();
  }
  function turnTokenId() {
    if (!session.combat || !session.combat.active) return null;
    const c = session.combatants[session.combat.turnIndex];
    if (!c) return null;
    if (c.sourceTokenId) return c.sourceTokenId;
    if (c.characterId) {
      const t = session.tokens.find(x => x.characterId === c.characterId);
      return t ? t.id : null;
    }
    return null;
  }
  function duplicateMap(mp) {
    const clone = JSON.parse(JSON.stringify(mp));
    clone.id = Store.uid("map");
    clone.name = mp.name + " (copie)";
    clone.zones = (clone.zones || []).map(z => ({ ...z, id: Store.uid("zn") }));
    for (const t of session.tokens.filter(t => t.mapId === mp.id)) {
      session.tokens.push({ ...JSON.parse(JSON.stringify(t)), id: Store.uid("tok"), mapId: clone.id });
    }
    session.maps.push(clone);
    session.activeMapId = clone.id;
    commit(); render();
    toast("\u2349 Carte dupliqu\u00e9e : " + clone.name);
  }
  function redrawFog() {
    MapView.drawFogLayer(els.fogCanvas, map());
    if (els.lightCanvas) {
      const m2 = map();
      if (m2 && m2.light) MapView.renderLighting(els.lightCanvas, m2, session.tokens);
    }
  }

  function bindTokenEvents() {
    els.tokensLayer.querySelectorAll(".token").forEach(el => {
      el.addEventListener("pointerdown", ev => startDrag(ev, el));
    });
  }

  /* Écouteurs sur le conteneur #map-wrap : les clics fonctionnent quel que
     soit l'élément réellement touché (canvas, couche de jetons, brouillard…). */
  function bindCanvasEvents() {
    const m = map();
    updateCursor();
    bindEscape();

    const inMap = cell => cell.x >= 0 && cell.y >= 0 && cell.x < m.cols && cell.y < m.rows;

    els.wrap.addEventListener("pointerdown", ev => {
      if (ev.button === 2) return;
      const rect = els.canvas.getBoundingClientRect();
      const cell = MapView.pixelToCell(ev, rect);
      if (!inMap(cell)) return;

      if (st.pending) { placePending(cell); return; }
      if (st.tool === "ping") {
        MapView.addPing(session, m, cell.x, cell.y, "MJ");
        MapView.renderPings(els.pingsLayer, session, m);
        if (window.Sound) Sound.ping();
        return;
      }
      if (st.tool === "zone") {
        st.zoneA = cell;
        showZoneGhost(cell, cell);
        try { els.wrap.setPointerCapture(ev.pointerId); } catch (e) {}
        return;
      }
      if (st.tool === "select") { startMarquee(ev, cell); return; }
      if (st.tool === "ruler") {
        st.rulerA = cell;
        showRuler(cell, cell);
        try { els.wrap.setPointerCapture(ev.pointerId); } catch (e) {}
        return;
      }
      if (st.tool === "gabarit") {
        st.tplA = cell;
        drawTemplate(cell, cell);
        try { els.wrap.setPointerCapture(ev.pointerId); } catch (e) {}
        return;
      }
      st.painting = true;
      pushUndo();
      paintCell(cell);
      try { els.wrap.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    els.wrap.addEventListener("pointermove", ev => {
      const rect = els.canvas.getBoundingClientRect();
      const cell = MapView.pixelToCell(ev, rect);
      if (st.pending) { if (inMap(cell)) showGhost(cell); return; }
      if (st.tool === "ruler" && st.rulerA) { if (inMap(cell)) showRuler(st.rulerA, cell); return; }
      if (st.tool === "gabarit" && st.tplA) { if (inMap(cell)) drawTemplate(st.tplA, cell); return; }
      if (st.tool === "zone" && st.zoneA) { if (inMap(cell)) showZoneGhost(st.zoneA, cell); return; }
      if (st.marquee) { updateMarquee(ev, rect); return; }
      if (!st.painting) return;
      paintCell(cell);
    });
    els.wrap.addEventListener("pointerup", ev => {
      if (st.tool === "zone" && st.zoneA) {
        const rect = els.canvas.getBoundingClientRect();
        const cell = MapView.pixelToCell(ev, rect);
        const a = st.zoneA;
        st.zoneA = null;
        hideZoneGhost();
        if (inMap(cell)) {
          const z = { x: Math.min(a.x, cell.x), y: Math.min(a.y, cell.y), w: Math.abs(cell.x - a.x) + 1, h: Math.abs(cell.y - a.y) + 1 };
          if (z.w >= 1 && z.h >= 1) openZoneModal(z);
        }
        return;
      }
      if (st.tool === "ruler" && st.rulerA) { st.rulerA = null; hideRuler(); }
      if (st.tool === "gabarit") { st.tplA = null; }
      if (st.marquee) { finishMarquee(); }
      if (st.painting) { st.painting = false; commit(); }
    });
    els.wrap.addEventListener("pointerleave", () => { if (st.pending) hideGhost(); });
    els.wrap.addEventListener("click", ev => {
      if (!st.pending && st.tool === "select" && !(ev.target.closest && ev.target.closest(".token"))) {
        const rect = els.canvas.getBoundingClientRect();
        const cell = MapView.pixelToCell(ev, rect);
        if (inMap(cell)) {
          const m = map();
          const k = MapView.cellKey(cell.x, cell.y);
          if (m.terrain[k] === "door") {
            m.openDoors = m.openDoors || {};
            if (m.openDoors[k]) delete m.openDoors[k]; else m.openDoors[k] = true;
            commit(); redraw();
            if (window.Sound) Sound.door();
            toast(m.openDoors[k] ? "🚪 Porte ouverte (les joueurs la voient et la traversent)" : "🚪 Porte fermée (bloque la vue)");
            return;
          }
        }
      }
      if (!st.pending) return;
      if (st.lastPlaced && Date.now() - st.lastPlaced.t < 600) return;
      const rect = els.canvas.getBoundingClientRect();
      const cell = MapView.pixelToCell(ev, rect);
      if (!inMap(cell)) return;
      placePending(cell);
    });
    els.wrap.addEventListener("contextmenu", ev => {
      ev.preventDefault();
      if (st.pending || st.tool === "select" || st.tool === "ping" || st.tool === "ruler") return;
      const rect = els.canvas.getBoundingClientRect();
      const cell = MapView.pixelToCell(ev, rect);
      if (!inMap(cell)) return;
      pushUndo();
      paintErase(cell);
      commit();
    });
  }

  function forEachBrushCell(cell, fn) {
    const m = map();
    const r = (st.brush || 1) - 1;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cell.x + dx, y = cell.y + dy;
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
        fn(x, y);
      }
    }
  }

  function paintCell(cell) {
    const m = map();
    const touched = [];
    forEachBrushCell(cell, (x, y) => {
      const key = MapView.cellKey(x, y);
      if (st.tool === "fog") m.fog[key] = true;
      else if (st.tool === "unfog") delete m.fog[key];
      else if (st.tool === "erase" || st.tool === "floor") delete m.terrain[key];
      else if (TERRAIN_TYPES[st.tool]) m.terrain[key] = st.tool;
      touched.push({ x, y });
    });
    MapView.drawTerrainCells(els.canvas, m, expandCells(m, touched));
    redrawFog();
  }

  /* Redessin incrémental : repeint les cellules touchées + leur bordure
     (les murs voisins réagissent : ombre portée, arêtes, écume). */
  function expandCells(m, cells) {
    const out = [];
    for (const c of cells) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = c.x + dx, y = c.y + dy;
          if (x >= 0 && y >= 0 && x < m.cols && y < m.rows) out.push({ x, y });
        }
      }
    }
    return out;
  }

  function paintErase(cell) {
    const m = map();
    const touched = [];
    forEachBrushCell(cell, (x, y) => {
      delete m.terrain[MapView.cellKey(x, y)];
      touched.push({ x, y });
    });
    MapView.drawTerrainCells(els.canvas, m, expandCells(m, touched));
    redrawFog();
  }

  function pushUndo() {
    const m = map();
    st.undoStack.push({ mapId: m.id, terrain: { ...m.terrain }, fog: { ...m.fog } });
    if (st.undoStack.length > 40) st.undoStack.shift();
  }

  function undoPaint() {
    const snap = st.undoStack.pop();
    if (!snap) { toast("Rien à annuler"); return; }
    const m = session.maps.find(x => x.id === snap.mapId);
    if (!m) return;
    m.terrain = snap.terrain;
    m.fog = snap.fog;
    commit();
    redraw();
  }

  function ghostEl() {
    let g = els.wrap.querySelector("#pending-ghost");
    if (!g) {
      g = document.createElement("div");
      g.id = "pending-ghost";
      g.style.cssText = "position:absolute;display:none;pointer-events:none;z-index:11;border:2px dashed #ffd166;border-radius:8px;opacity:.85;align-items:center;justify-content:center;overflow:hidden";
      els.wrap.appendChild(g);
    }
    return g;
  }

  function showGhost(cell) {
    const p = st.pending;
    if (!p || !els.wrap) return;
    const g = ghostEl();
    const size = Math.round(MapView.CELL * (p.size || 1));
    g.style.display = "flex";
    g.style.width = size + "px";
    g.style.height = size + "px";
    g.style.left = (cell.x * MapView.CELL) + "px";
    g.style.top = (cell.y * MapView.CELL) + "px";
    g.style.background = (p.color || "#888888") + "aa";
    if (g.dataset.icon !== (p.icon || "")) {
      g.innerHTML = tokenIconHTML(p);
      g.dataset.icon = p.icon || "";
    }
  }

  function hideGhost() {
    if (!els.wrap) return;
    const g = els.wrap.querySelector("#pending-ghost");
    if (g) g.style.display = "none";
  }

  function showRuler(a, b) {
    const r = rulerLineEl();
    const cx = c => c.x * MapView.CELL + MapView.CELL / 2;
    const cy = c => c.y * MapView.CELL + MapView.CELL / 2;
    const dx = cx(b) - cx(a), dy = cy(b) - cy(a);
    const len = Math.sqrt(dx * dx + dy * dy);
    r.style.display = "block";
    r.style.left = cx(a) + "px";
    r.style.top = cy(a) + "px";
    r.style.width = len + "px";
    r.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    const lbl = rulerLabelEl();
    lbl.style.display = "block";
    lbl.style.left = (cx(b) + 10) + "px";
    lbl.style.top = (cy(b) - 24) + "px";
    const cases = Math.round((len / MapView.CELL) * 10) / 10;
    const metres = Math.round(cases * 1.5 * 10) / 10;
    lbl.textContent = `${cases} case${cases > 1 ? "s" : ""} — ${metres} m (${Math.round(cases * 5)} ft)`;
  }

  function rulerLineEl() {
    let r = els.wrap.querySelector("#ruler-line");
    if (!r) {
      r = document.createElement("div");
      r.id = "ruler-line";
      r.style.cssText = "position:absolute;display:none;pointer-events:none;z-index:11;background:rgba(255,209,102,.85);height:3px;border-radius:2px;transform-origin:0 50%;box-shadow:0 0 6px rgba(0,0,0,.6)";
      els.wrap.appendChild(r);
    }
    return r;
  }

  function rulerLabelEl() {
    let l = els.wrap.querySelector("#ruler-label");
    if (!l) {
      l = document.createElement("div");
      l.id = "ruler-label";
      l.style.cssText = "position:absolute;display:none;pointer-events:none;z-index:11;background:rgba(0,0,0,.85);color:#ffd166;font-size:.75rem;padding:2px 8px;border-radius:8px;white-space:nowrap";
      els.wrap.appendChild(l);
    }
    return l;
  }

  function hideRuler() {
    if (!els.wrap) return;
    ["#ruler-line", "#ruler-label"].forEach(s => {
      const e = els.wrap.querySelector(s);
      if (e) e.style.display = "none";
    });
  }

  /* ===== Gabarits de sorts (cercles, cône, ligne) ===== */
  function templateEl() {
    let s = els.wrap.querySelector("#template-overlay");
    if (!s) {
      const m = map();
      s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.id = "template-overlay";
      s.style.cssText = "position:absolute;left:0;top:0;display:none;pointer-events:none;z-index:11";
      s.setAttribute("width", m.cols * MapView.CELL);
      s.setAttribute("height", m.rows * MapView.CELL);
      els.wrap.appendChild(s);
    }
    return s;
  }

  function drawTemplate(a, b) {
    const [shape, sizeStr] = st.tplShape.split(":");
    const len = +sizeStr || 2;
    const svg = templateEl();
    const cx = c => c.x * MapView.CELL + MapView.CELL / 2;
    const cy = c => c.y * MapView.CELL + MapView.CELL / 2;
    let inner = "";
    if (shape === "cercle") {
      inner = `<circle cx="${cx(a)}" cy="${cy(a)}" r="${len * 2 * MapView.CELL}" fill="rgba(122,162,255,.16)" stroke="#7aa2ff" stroke-width="2" stroke-dasharray="6 4"/>`;
    } else if (shape === "cone") {
      const L = len * 2 * MapView.CELL;
      const ang = Math.atan2(cy(b) - cy(a), cx(b) - cx(a));
      const half = Math.PI / 4;
      const p1 = [cx(a) + L * Math.cos(ang - half), cy(a) + L * Math.sin(ang - half)];
      const p2 = [cx(a) + L * Math.cos(ang + half), cy(a) + L * Math.sin(ang + half)];
      inner = `<polygon points="${cx(a)},${cy(a)} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}" fill="rgba(122,162,255,.16)" stroke="#7aa2ff" stroke-width="2" stroke-dasharray="6 4"/>`;
    } else {
      const L = len * 2 * MapView.CELL;
      const w = MapView.CELL;
      const ang = Math.atan2(cy(b) - cy(a), cx(b) - cx(a)) * 180 / Math.PI;
      inner = `<rect x="${cx(a)}" y="${cy(a) - w / 2}" width="${L}" height="${w}" transform="rotate(${ang.toFixed(1)} ${cx(a)} ${cy(a)})" fill="rgba(122,162,255,.16)" stroke="#7aa2ff" stroke-width="2" stroke-dasharray="6 4"/>`;
    }
    svg.innerHTML = `<g>${inner}</g>`;
    svg.style.display = "block";
  }

  function hideTemplate() {
    if (!els.wrap) return;
    const s = els.wrap.querySelector("#template-overlay");
    if (s) s.style.display = "none";
    st.tplA = null;
  }

  /* ===== Sélection multiple au rectangle (marquee) ===== */
  function startMarquee(ev, cell) {
    st.marquee = { x0: cell.x, y0: cell.y, x1: cell.x, y1: cell.y };
    const g = marqueeEl();
    g.style.display = "block";
    updateMarqueeEl();
    try { els.wrap.setPointerCapture(ev.pointerId); } catch (e) {}
  }

  function marqueeEl() {
    let g = els.wrap.querySelector("#marquee-box");
    if (!g) {
      g = document.createElement("div");
      g.id = "marquee-box";
      g.style.cssText = "position:absolute;display:none;pointer-events:none;z-index:11;border:1px dashed #ffd166;background:rgba(255,209,102,.12)";
      els.wrap.appendChild(g);
    }
    return g;
  }

  function updateMarquee(ev, rect) {
    const c = MapView.pixelToCell(ev, rect);
    st.marquee.x1 = c.x;
    st.marquee.y1 = c.y;
    updateMarqueeEl();
  }

  function updateMarqueeEl() {
    const g = marqueeEl();
    const mq = st.marquee;
    const x = Math.min(mq.x0, mq.x1) * MapView.CELL;
    const y = Math.min(mq.y0, mq.y1) * MapView.CELL;
    const w = (Math.abs(mq.x1 - mq.x0) + 1) * MapView.CELL;
    const h = (Math.abs(mq.y1 - mq.y0) + 1) * MapView.CELL;
    g.style.left = x + "px";
    g.style.top = y + "px";
    g.style.width = w + "px";
    g.style.height = h + "px";
  }

  function finishMarquee() {
    const mq = st.marquee;
    st.marquee = null;
    const g = els.wrap.querySelector("#marquee-box");
    if (g) g.style.display = "none";
    const m = map();
    const minX = Math.min(mq.x0, mq.x1), maxX = Math.max(mq.x0, mq.x1);
    const minY = Math.min(mq.y0, mq.y1), maxY = Math.max(mq.y0, mq.y1);
    const ids = session.tokens
      .filter(t => t.mapId === m.id && t.x >= minX && t.x <= maxX && t.y >= minY && t.y <= maxY)
      .map(t => t.id);
    st.multiIds = ids;
    els.tokensLayer.querySelectorAll(".token").forEach(el => {
      el.classList.toggle("multi", ids.includes(el.dataset.tokenId));
    });
    st.selectedTokenId = ids.length === 1 ? ids[0] : null;
    renderInspector();
  }

  function clearMulti() {
    st.multiIds = [];
    if (els.tokensLayer) {
      els.tokensLayer.querySelectorAll(".token.multi").forEach(el => el.classList.remove("multi"));
    }
  }

  function placePending(cell) {
    const p = st.pending;
    const tok = {
      id: Store.uid("tok"), mapId: map().id, x: cell.x, y: cell.y,
      name: p.name, kind: p.kind, hp: p.hp, maxHp: p.maxHp, ac: p.ac,
      icon: p.icon, color: p.color, size: p.size, hidden: false,
      monsterId: p.monsterId || null, characterId: p.characterId || null, conditions: [],
      showHp: p.showHp !== undefined ? p.showHp : p.kind === "pc",
      prop: p.prop || false,
      loot: p.loot || null,
    };
    session.tokens.push(tok);
    st.selectedTokenId = tok.id;
    st.lastPlaced = { x: cell.x, y: cell.y, t: Date.now() };
    commit(); updatePendingLabel(); redraw(); renderInspector();
    const placed = els.tokensLayer.querySelector(`[data-token-id="${tok.id}"]`);
    if (placed) placed.classList.add("placed");
    if (tok.kind === "monster" && window.Sound) Sound.roar();
  }

  function startDrag(ev, el) {
    if (st.pending) return;
    if (st.tool !== "select") return;
    ev.preventDefault();
    ev.stopPropagation();
    const tk = session.tokens.find(t => t.id === el.dataset.tokenId);
    if (!tk) return;
    if (tk.conditions && (tk.conditions.includes("Paralysé") || tk.conditions.includes("Entravé"))) {
      toast(`${tk.name} est ${tk.conditions.includes("Paralysé") ? "paralysé" : "entravé"} : déplacement impossible`, "error");
      return;
    }
    if (!st.multiIds.includes(tk.id)) { st.multiIds = [tk.id]; }
    st.selectedTokenId = tk.id;
    try { el.setPointerCapture(ev.pointerId); } catch (e) {}
    el.classList.add("dragging");
    els.tokensLayer.querySelectorAll(".token").forEach(t => {
      t.classList.toggle("selected", t.dataset.tokenId === tk.id);
      t.classList.toggle("multi", st.multiIds.includes(t.dataset.tokenId));
    });
    renderInspector();

    const group = st.multiIds.length > 1
      ? st.multiIds.map(id => session.tokens.find(t => t.id === id)).filter(Boolean)
      : [tk];
    const origins = new Map(group.map(t => [t.id, { x: t.x, y: t.y }]));
    const rect = el.getBoundingClientRect();
    const offsetX = ev.clientX - rect.left;
    const offsetY = ev.clientY - rect.top;
    /* rAF : au plus une mise à jour DOM par frame pendant le glisser (perf) */
    const rafFn = typeof requestAnimationFrame === "function" ? requestAnimationFrame : fn => fn();
    const cafFn = typeof cancelAnimationFrame === "function" ? cancelAnimationFrame : () => {};
    let rafId = 0, lastE2 = null;
    const applyMove = e2 => {
      const wrap = els.tokensLayer.getBoundingClientRect();
      const m = map();
      const nx = Math.max(0, Math.min(m.cols - 1, Math.round((e2.clientX - offsetX - wrap.left) / MapView.CELL)));
      const ny = Math.max(0, Math.min(m.rows - 1, Math.round((e2.clientY - offsetY - wrap.top) / MapView.CELL)));
      const dx = nx - origins.get(tk.id).x;
      const dy = ny - origins.get(tk.id).y;
      group.forEach(g => {
        const o = origins.get(g.id);
        g.x = Math.max(0, Math.min(m.cols - 1, o.x + dx));
        g.y = Math.max(0, Math.min(m.rows - 1, o.y + dy));
        const gel = els.tokensLayer.querySelector(`[data-token-id="${g.id}"]`);
        if (gel) {
          gel.style.left = (g.x * MapView.CELL) + "px";
          gel.style.top = (g.y * MapView.CELL) + "px";
        }
      });
    };
    const move = e2 => {
      lastE2 = e2;
      if (rafId) return;
      rafId = rafFn(() => { rafId = 0; if (lastE2) applyMove(lastE2); });
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.classList.remove("dragging");
      cafFn(rafId); rafId = 0;
      if (lastE2) applyMove(lastE2);
      commit(); redraw(); renderInspector();
      checkZones();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  }

  function renderInspector() {
    if (!els.inspector) return;
    const box = els.inspector;
    if (st.multiIds && st.multiIds.length > 1) {
      const group = st.multiIds.map(id => session.tokens.find(t => t.id === id)).filter(Boolean);
      box.innerHTML = `
        <h3>Sélection multiple</h3>
        <div class="stack">
          <div class="muted tiny">${group.length} jetons : ${group.map(t => esc(t.name)).join(", ")}</div>
          <div class="row">
            <input type="number" id="multi-dmg" placeholder="Dégâts / soins" style="width:110px">
            <button class="small primary" id="multi-apply">Appliquer à tous</button>
          </div>
          <div class="row">
            <button class="small" id="multi-combat">⚔️ Tous au combat</button>
            <button class="small danger" id="multi-delete">🗑️ Supprimer tous</button>
          </div>
          <button class="small ghost" id="multi-clear">Désélectionner (Échap)</button>
        </div>
      `;
      box.querySelector("#multi-apply").addEventListener("click", () => {
        const v = +box.querySelector("#multi-dmg").value;
        if (!v) return;
        const deltas = new Map();
        group.forEach(t => {
          const before = t.hp;
          t.hp = Math.max(0, Math.min(t.maxHp, t.hp - v));
          deltas.set(t.id, t.hp - before);
          syncTokenToCombatant(t);
        });
        commit(); redraw(); renderInspector();
        group.forEach(t => {
          const d = deltas.get(t.id);
          if (d) MapView.showDamage(els.tokensLayer, t, d);
          if (v > 0) { MapView.hitFlash(els.tokensLayer, t); if (window.Sound) Sound.hit(); }
        });
      });
      box.querySelector("#multi-combat").addEventListener("click", () => {
        group.forEach(t => addTokenToCombat(t));
        toast("Jetons ajoutés au combat");
      });
      box.querySelector("#multi-delete").addEventListener("click", () => {
        session.tokens = session.tokens.filter(t => !st.multiIds.includes(t.id));
        st.selectedTokenId = null;
        st.multiIds = [];
        commit(); redraw(); renderInspector();
      });
      box.querySelector("#multi-clear").addEventListener("click", () => {
        clearMulti(); renderInspector();
      });
      return;
    }
    const tk = session.tokens.find(t => t.id === st.selectedTokenId);
    if (!tk) {
      box.innerHTML = `<h3>Jeton</h3><div class="empty">Sélectionnez un jeton sur la carte (outil 🖐️ Select), ou tirez un rectangle pour en sélectionner plusieurs.</div>`;
      return;
    }
    const inspHero = (tk.monsterId && typeof hasMonsterPortrait === "function" && hasMonsterPortrait(tk.monsterId))
      ? `<img class="monster-hero insp-hero" src="assets/monsters/${esc(tk.monsterId)}.jpg" alt="${esc(tk.name)}">` : "";
    box.innerHTML = `
      ${inspHero}
      <h3>${tokenIconHTML(tk)} ${esc(tk.name)}</h3>
      <div class="stack">
        <div class="row-between">
          <span class="badge ${tk.hp <= tk.maxHp * .3 ? "red" : "green"}">${tk.hp}/${tk.maxHp} PV</span>
          <span class="badge gold">CA ${tk.ac}</span>
        </div>
        <div class="hpbar ${tk.hp <= tk.maxHp * .3 ? "low" : tk.hp <= tk.maxHp * .6 ? "mid" : ""}"><div style="width:${hpPercent(tk.hp, tk.maxHp)}%"></div></div>
        <div class="row">
          <button class="small" data-hp="-1">−1</button><button class="small" data-hp="-5">−5</button>
          <input type="number" id="insp-dmg" placeholder="Dégâts / soins" style="width:110px">
          <button class="small primary" id="insp-apply">Appliquer</button>
        </div>
        <div class="row">
          <button class="small" id="insp-hide">${tk.hidden ? "👁️ Rendre visible" : "🙈 Masquer"}</button>
          <button class="small" id="insp-combat">⚔️ Ajouter au combat</button>
          <button class="small" id="insp-photo" title="Utiliser une image personnalisée comme jeton">🖼️ Image</button>
        </div>
        <div class="row">
          <button class="small" id="insp-loot" title="Attacher un butin : les joueurs pourront cliquer sur le jeton pour le ramasser">${tk.loot ? "✨ Modifier le butin" : "✨ Attacher un butin"}</button>
          ${tk.loot ? '<button class="small danger" id="insp-loot-del">Retirer le butin</button>' : ""}
        </div>
        <div class="row">
          <label class="row tiny muted" style="cursor:pointer">
            <input type="checkbox" id="insp-showhp" ${MapView.shouldShowHp(tk, { showMonsterHp: session.showMonsterHp }) ? "checked" : ""}>
            PV au-dessus du jeton
          </label>
          <div class="row">
            <span class="tiny muted" title="Les joueurs entendent cette ambiance selon la distance de leur personnage">🔊 Ambiance liée (spatiale) :</span>
            <select id="insp-amb" style="width:auto">
              <option value="">Aucune</option>
              ${Object.keys(Sound.AMBIENCE_FILES).map(k => `<option value="${k}" ${tk.amb === k ? "selected" : ""}>${esc((MapView.THEMES[k] && MapView.THEMES[k].name) || k)}</option>`).join("")}
              ${Object.keys(Sound.WEATHER_FILES).map(k => `<option value="${k}" ${tk.amb === k ? "selected" : ""}>${esc((MapView.WEATHERS[k] || k))}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="row" id="insp-conds">
          ${(tk.conditions || []).map(c => `<span class="cond-chip">${esc(c)} <button class="chip-x" data-cond-del="${esc(c)}" title="Retirer cet état">✕</button></span>`).join("") || '<span class="tiny muted">Aucun état</span>'}
          <button class="small" id="insp-cond-add">🏷️ États</button>
        </div>
        <div class="field"><label>Portée de vision (éclairage dynamique)</label>
          <select id="insp-vision" style="width:auto">
            <option value="3" ${+tk.vision === 3 ? "selected" : ""}>Torche — 3 cases</option>
            <option value="6" ${(+tk.vision || 6) === 6 ? "selected" : ""}>Normale — 6 cases</option>
            <option value="9" ${+tk.vision === 9 ? "selected" : ""}>Perception aiguisée — 9 cases</option>
            <option value="12" ${+tk.vision === 12 ? "selected" : ""}>Vision dans le noir — 12 cases</option>
          </select>
        </div>
        <div class="grid-2">
          <div class="field"><label>Nom</label><input id="insp-name" value="${esc(tk.name)}"></div>
          <div class="field"><label>Icône</label>${iconPickerHTML("insp-icon", tk.icon)}</div>
        </div>
        <div class="field"><label>Pseudonyme vu par les joueurs (facultatif — déguisement, mystère…)</label><input id="insp-alias" value="${esc(tk.alias || "")}" placeholder="Ex : Figure encapuchonnée"></div>
        <div class="row">
          <button class="small" id="insp-dup" title="Dupliquer le jeton sur une case libre adjacente">⍉ Dupliquer</button>
          <button class="small danger" id="insp-delete">🗑️ Supprimer le jeton</button>
        </div>
        ${tk.monsterId ? `<div class="muted tiny">Créature liée au bestiaire — <a href="#" id="insp-view-monster">voir la fiche</a></div>` : ""}
      </div>
    `;
    box.querySelectorAll("[data-hp]").forEach(b => b.addEventListener("click", () => {
      const before = tk.hp;
      tk.hp = Math.max(0, tk.hp + (+b.dataset.hp));
      syncTokenToCombatant(tk);
      const delta = tk.hp - before;
      commit(); redraw(); renderInspector();
      if (tk.hp <= 0 && before > 0) hpToZeroChron(tk.name);
      if (delta < 0) { MapView.showDamage(els.tokensLayer, tk, delta); MapView.hitFlash(els.tokensLayer, tk); if (window.Sound) Sound.hit(); }
      else if (delta > 0) MapView.showDamage(els.tokensLayer, tk, delta);
    }));
    box.querySelector("#insp-apply").addEventListener("click", () => {
      const v = +box.querySelector("#insp-dmg").value;
      if (!v) return;
      const before = tk.hp;
      tk.hp = Math.max(0, Math.min(tk.maxHp, tk.hp - v));
      syncTokenToCombatant(tk);
      const delta = tk.hp - before;
      commit(); redraw(); renderInspector();
      if (tk.hp <= 0 && before > 0) hpToZeroChron(tk.name);
      MapView.showDamage(els.tokensLayer, tk, delta);
      if (v > 0) { MapView.hitFlash(els.tokensLayer, tk); if (window.Sound) Sound.hit(); }
    });
    box.querySelector("#insp-cond-add").addEventListener("click", () => openConditionsModalFor(tk));
    box.querySelectorAll("[data-cond-del]").forEach(b => b.addEventListener("click", () => {
      tk.conditions = (tk.conditions || []).filter(c => c !== b.dataset.condDel);
      commit(); redraw(); renderInspector();
    }));
    box.querySelector("#insp-vision").addEventListener("change", e => {
      tk.vision = +e.target.value || 6; commit(); redraw();
    });
    box.querySelector("#insp-hide").addEventListener("click", () => {
      tk.hidden = !tk.hidden; commit(); redraw(); renderInspector();
    });
    box.querySelector("#insp-showhp").addEventListener("change", e => {
      tk.showHp = e.target.checked; commit(); redraw();
    });
    box.querySelector("#insp-amb").addEventListener("change", e => {
      tk.amb = e.target.value || null;
      commit(); redraw();
      toast(e.target.value ? "🔊 Ambiance « " + e.target.value + " » liée à ce jeton (audible près de lui, côté joueurs)" : "Ambiance du jeton retirée");
    });
    box.querySelector("#insp-combat").addEventListener("click", () => {
      addTokenToCombat(tk);
    });
    box.querySelector("#insp-photo").addEventListener("click", () => {
      openImageUploadModal(dataUrl => {
        if (!dataUrl) return;
        tk.icon = "img:" + dataUrl;
        commit(); redraw(); renderInspector();
        toast("Image du jeton mise à jour");
      });
    });
    box.querySelector("#insp-loot").addEventListener("click", () => {
      openLootEditModal(tk);
    });
    const ldel = box.querySelector("#insp-loot-del");
    if (ldel) ldel.addEventListener("click", () => {
      tk.loot = null; commit(); redraw(); renderInspector();
    });
    box.querySelector("#insp-alias").addEventListener("change", e => {
      tk.alias = e.target.value.trim() || null; commit(); redraw();
      toast(e.target.value.trim() ? "🎭 Les joueurs verront « " + e.target.value.trim() + " »" : "Pseudonyme retiré");
    });
    box.querySelector("#insp-dup").addEventListener("click", () => {
      const m = map();
      const spots = [[tk.x + 1, tk.y], [tk.x - 1, tk.y], [tk.x, tk.y + 1], [tk.x, tk.y - 1], [tk.x + 1, tk.y + 1], [tk.x - 1, tk.y - 1]];
      for (const [x, y] of spots) {
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
        if (session.tokens.some(t => t.mapId === m.id && t.x === x && t.y === y)) continue;
        session.tokens.push({ ...JSON.parse(JSON.stringify(tk)), id: Store.uid("tok"), x, y });
        commit(); redraw(); renderInspector();
        toast("⍉ Jeton dupliqué");
        return;
      }
      toast("Aucune case libre autour", "error");
    });
    box.querySelector("#insp-name").addEventListener("change", e => {
      tk.name = e.target.value; commit(); redraw();
    });
    box.querySelector("#insp-icon").addEventListener("change", e => {
      tk.icon = e.target.value; commit(); redraw();
    });
    box.querySelector("#insp-delete").addEventListener("click", () => {
      session.tokens = session.tokens.filter(t => t.id !== tk.id);
      st.selectedTokenId = null;
      commit(); redraw(); renderInspector();
    });
    const vm = box.querySelector("#insp-view-monster");
    if (vm) vm.addEventListener("click", e => {
      e.preventDefault(); tab = "bestiary"; st.selectedMonsterId = tk.monsterId; render();
    });
  }

  function syncTokenToCombatant(tk) {
    const cbt = session.combatants.find(c => c.sourceTokenId === tk.id);
    if (cbt) cbt.hp = tk.hp;
  }

  /* ===== Image personnalisée de jeton (upload redimensionnée en 128px) ===== */
  /* Image de jeton : serveur actif -> stockée sur le disque (data/uploads/),
     sinon recadrage local en dataURL 128px (fallback hors-ligne). */
  function processTokenImage(file, done) {
    if (window.Sync && Sync.isActive()) {
      Sync.uploadFile(file, url => {
        if (url) done(url);
        else fileToDataURL(file, done);
      });
    } else {
      fileToDataURL(file, done);
    }
  }

  function fileToDataURL(file, done) {
    if (typeof FileReader !== "function") { toast("Upload non supporté par ce navigateur", "error"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 128; c.height = 128;
          const ctx2 = c.getContext("2d");
          const s = Math.min(img.width, img.height);
          ctx2.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
          done(c.toDataURL("image/jpeg", 0.82));
        } catch (e) { done(String(reader.result)); }
      };
      img.onerror = () => done(String(reader.result));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function openImageUploadModal(done) {
    openModal("Image du jeton", `
      <div class="muted tiny" style="margin-bottom:.6rem">Choisissez une image (portrait, illustration…) : elle sera recadrée en carré et réduite pour la carte.</div>
      <input type="file" id="img-file" accept="image/*" style="width:100%">
      <div id="img-preview" class="mt" style="text-align:center"></div>
    `, (modal) => {
      let picked = null;
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Utiliser cette image"; ok.disabled = true;
      ok.addEventListener("click", () => {
        if (picked) { modal.closest(".modal-backdrop").remove(); done(picked); }
      });
      modal.querySelector(".modal-actions").prepend(ok);
      modal.querySelector("#img-file").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        processTokenImage(file, dataUrl => {
          picked = dataUrl;
          ok.disabled = false;
          modal.querySelector("#img-preview").innerHTML = `<img src="${dataUrl}" alt="" style="width:96px;height:96px;border-radius:50%;border:2px solid var(--accent,#ffd166);object-fit:cover">`;
        });
      });
    });
  }

  function openLootEditModal(tk) {
    openModal(`Butin — ${esc(tk.name)}`, `
      <div class="muted tiny" style="margin-bottom:.6rem">Description du butin (visible par les joueurs qui cliquent sur le jeton). Astuce : utilisez 💰 Trésor &amp; butin pour un tirage aléatoire.</div>
      <textarea id="loot-text" rows="5" placeholder="Ex : 120 po, une potion de soins, une dague ciselée…">${esc(tk.loot || "")}</textarea>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Attacher au jeton";
      ok.addEventListener("click", () => {
        const v = modal.querySelector("#loot-text").value.trim();
        tk.loot = v || null;
        commit(); modal.closest(".modal-backdrop").remove(); redraw(); renderInspector();
        if (v) toast("Butin attaché : un badge ✨ apparaît sur le jeton");
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  /* ===== Rencontre aléatoire ===== */
  function crNum(cr) {
    const v = String(cr == null ? "1" : cr);
    if (v.includes("/")) {
      const [a, b] = v.split("/").map(Number);
      return b ? a / b : 1;
    }
    const n = parseFloat(v);
    return isNaN(n) ? 1 : n;
  }

  function partyLevel() {
    if (!session.characters.length) return 1;
    return session.characters.reduce((s, pc) => s + (pc.level || 1), 0) / session.characters.length;
  }

  function freeCellFor(m, minDistFromPcs) {
    const occupied = new Set(session.tokens.filter(t => t.mapId === m.id).map(t => `${t.x},${t.y}`));
    const pcs = session.tokens.filter(t => t.mapId === m.id && t.kind === "pc");
    for (let tries = 0; tries < 120; tries++) {
      const x = Dice.rollDie(m.cols) - 1;
      const y = Dice.rollDie(m.rows) - 1;
      if (occupied.has(`${x},${y}`)) continue;
      if (minDistFromPcs && pcs.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < minDistFromPcs)) continue;
      return { x, y };
    }
    return { x: Dice.rollDie(m.cols) - 1, y: Dice.rollDie(m.rows) - 1 };
  }

  function randomEncounter() {
    const m = map();
    if (!m) return;
    const lvl = partyLevel();
    const pool = [...PRESET_MONSTERS, ...session.bestiary].filter(mon => crNum(mon.cr) <= lvl + 2);
    if (!pool.length) { toast("Aucune créature adaptée au niveau du groupe", "error"); return; }
    const groups = 1 + Dice.rollDie(2) - 1;
    let placed = 0;
    for (let g = 0; g < groups; g++) {
      const mon = pool[Dice.rollDie(pool.length) - 1];
      const n = 1 + Dice.rollDie(Math.min(3, Math.ceil(crNum(mon.cr) * 2 + 1))) - 1 + (crNum(mon.cr) <= 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const cell = freeCellFor(m, 5);
        session.tokens.push({
          id: Store.uid("tok"), mapId: m.id, x: cell.x, y: cell.y,
          name: n > 1 ? `${mon.name} ${i + 1}` : mon.name,
          kind: "monster", hp: mon.hp, maxHp: mon.hp, ac: mon.ac,
          icon: hasMonsterPortrait(mon.id) ? "portrait:" + mon.id : mon.icon,
          color: mon.color, size: mon.size === "G" ? 2 : mon.size === "P" ? 0.7 : 1,
          hidden: false, monsterId: mon.id, characterId: null,
          conditions: [], showHp: false, prop: false, loot: null,
        });
        placed++;
      }
    }
    if (window.Sound) Sound.ping();
    commit(); redraw();
    chron("🎲", `Rencontre aléatoire : ${placed} créature(s) surgissent sur « ${m.name} »`);
    toast(`🎲 Rencontre : ${placed} créature(s) placée(s) ! Ajoutez-les au combat depuis ⚔️ Combat.`);
  }

  /* ===== Trésor & butin ===== */
  function openTreasureModal() {
    const m = map();
    if (!m) return;
    const t = rollTreasure(partyLevel());
    const text = `${t.coins}. Autres trouvailles : ${t.items.join(" ; ")}.`;
    openModal("💰 Trésor tiré", `
      <div class="stack">
        <div class="card"><div class="tiny muted">Pièces</div><strong>${esc(t.coins)}</strong></div>
        <div class="card"><div class="tiny muted">Trouvailles</div><ul class="muted">${t.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
        <div class="muted tiny">Placez un coffre sur la carte : les joueurs cliqueront dessus pour découvrir le butin.</div>
      </div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "🗺️ Placer le coffre";
      ok.addEventListener("click", () => {
        modal.closest(".modal-backdrop").remove();
        chron("💰", `Trésor tiré et coffre placé : ${text.slice(0, 140)}`);
        setPending({
          kind: "npc", prop: false, showHp: false, name: "Coffre au trésor",
          hp: 1, maxHp: 1, ac: 10, icon: "asset:coffre", color: "#7a5a24",
          size: 1, loot: text,
        });
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  /* ================= ONGLET CHRONIQUE ================= */

  function renderChronicleTab(content) {
    content.innerHTML = `
      <div class="panel" style="max-width:820px">
        <div class="panel-title">
          <h3>📖 Chronique de la campagne</h3>
          <div class="row">
            <button class="small primary" id="btn-chron-add">✍️ Ajouter un événement</button>
            <button class="small danger" id="btn-chron-clear">Vider</button>
          </div>
        </div>
        <div class="muted tiny" style="margin-bottom:.6rem">Journal automatique : rencontres, trésors, combats, héros à terre, butin ramassé, personnages créés… (200 derniers événements, visible dans la sauvegarde de la campagne).</div>
        <div id="chronicle-list"></div>
      </div>
    `;
    const list = content.querySelector("#chronicle-list");
    const entries = session.chronicle || [];
    list.innerHTML = entries.length ? "" : `<div class="empty">Aucun événement pour l'instant. L'aventure écrira la suite…</div>`;
    entries.forEach(e => {
      const d = document.createElement("div");
      d.className = "chronicle-entry";
      d.innerHTML = `<span class="chron-icon">${e.icon || "•"}</span>
        <div class="grow"><div>${esc(e.text)}</div>
        <span class="tiny muted">${new Date(e.t).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></div>`;
      list.appendChild(d);
    });
    content.querySelector("#btn-chron-add").addEventListener("click", () => {
      openModal("Ajouter un événement", `
        <div class="field"><label>Texte</label><input id="ch-text" placeholder="Ex : Le groupe entre dans la crypte…"></div>`, (modal) => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Inscrire";
        ok.addEventListener("click", () => {
          const v = modal.querySelector("#ch-text").value.trim();
          modal.closest(".modal-backdrop").remove();
          if (!v) return;
          chron("✍️", v);
          renderChronicleTab(content);
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    content.querySelector("#btn-chron-clear").addEventListener("click", () => {
      session.chronicle = []; commit(); renderChronicleTab(content);
    });
  }

  /* ================= ONGLET HANDOUTS ================= */

  function renderHandoutsTab(content) {
    content.innerHTML = `
      <div class="panel" style="max-width:860px">
        <div class="panel-title">
          <h3>📜 Handouts (documents partagés)</h3>
          <button class="small primary" id="btn-handout-add">+ Nouveau document</button>
        </div>
        <div class="muted tiny" style="margin-bottom:.6rem">Lettres, plans, portraits, extraits de grimoires… Créez un document (texte ou image) puis « Pousser aux joueurs » : une notification s'affichera chez eux. Fonctionne aussi hors serveur (image réduite) ; avec le serveur, l'image est stockée sur le disque, en pleine qualité.</div>
        <div id="handouts-list"></div>
      </div>
    `;
    const list = content.querySelector("#handouts-list");
    const items = session.handouts || [];
    list.innerHTML = items.length ? "" : `<div class="empty">Aucun document. Créez une lettre scellée, un plan du donjon…</div>`;
    items.forEach(h => {
      const item = document.createElement("div");
      item.className = "list-item handout-row";
      item.innerHTML = `
        ${h.kind === "image" && h.content ? `<img class="handout-thumb" src="${esc(h.content)}" alt="">` : `<span class="chron-icon">${h.kind === "image" ? "🖼️" : "📜"}</span>`}
        <div class="grow">
          <strong>${esc(h.title)}</strong>
          <div class="tiny muted">${h.kind === "image" ? "Image" : "Texte"} · ${h.content && h.kind === "text" ? esc(h.content.slice(0, 60)) : ""}${(h.content || "").startsWith("data:") ? " · ⚠️ stocké dans le navigateur (lancez le serveur pour le partager entre appareils)" : ""}</div>
        </div>
        ${h.pushedAt ? '<span class="badge green" title="Déjà poussé aux joueurs">📤 poussé</span>' : ""}
        <button class="small" data-view="1">👁 Voir</button>
        <button class="small primary" data-push="1">📤 Pousser aux joueurs</button>
        <button class="small" data-edit="1">✏️</button>
        <button class="small danger" data-del="1">🗑️</button>
      `;
      item.querySelector("[data-view]").addEventListener("click", () => openHandoutView(h));
      item.querySelector("[data-push]").addEventListener("click", () => {
        h.pushedAt = Date.now(); commit(); toast(`« ${h.title} » poussé aux joueurs : ils recevront une notification`); renderHandoutsTab(content);
      });
      item.querySelector("[data-edit]").addEventListener("click", () => openHandoutModal(h, () => renderHandoutsTab(content)));
      item.querySelector("[data-del]").addEventListener("click", () => {
        session.handouts = items.filter(x => x.id !== h.id); commit(); renderHandoutsTab(content);
      });
      list.appendChild(item);
    });
    content.querySelector("#btn-handout-add").addEventListener("click", () => openHandoutModal(null, () => renderHandoutsTab(content)));
  }

  function openHandoutView(h) {
    openModal(esc(h.title), h.kind === "image"
      ? `<img src="${esc(h.content)}" alt="${esc(h.title)}" style="max-width:100%;border-radius:8px">`
      : `<div style="white-space:pre-wrap">${esc(h.content)}</div>`);
  }

  function openHandoutModal(existing, done) {
    let content = existing ? existing.content : "";
    let kind = existing ? existing.kind : "text";
    openModal(existing ? "Modifier le document" : "Nouveau document", `
      <div class="grid-2">
        <div class="field"><label>Titre</label><input id="hd-title" value="${esc(existing ? existing.title : "")}" placeholder="Ex : Lettre du guildemaster"></div>
        <div class="field"><label>Type</label><select id="hd-kind">
          <option value="text" ${kind === "text" ? "selected" : ""}>Texte</option>
          <option value="image" ${kind === "image" ? "selected" : ""}>Image</option>
        </select></div>
      </div>
      <div class="field mt"><label>Contenu (texte)</label><textarea id="hd-text" rows="6">${kind === "text" ? esc(content) : ""}</textarea></div>
      <div class="field mt"><label>Ou image (jpg/png — stockée sur le serveur si actif)</label><input type="file" id="hd-img" accept="image/*"></div>
      <div id="hd-preview" class="mt" style="text-align:center"></div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Enregistrer";
      ok.addEventListener("click", () => {
        const title = modal.querySelector("#hd-title").value.trim() || "Document";
        const finalKind = modal.querySelector("#hd-kind").value;
        const finalContent = finalKind === "image" ? content : modal.querySelector("#hd-text").value;
        if (!finalContent) { toast("Document vide", "error"); return; }
        if (existing) {
          existing.title = title; existing.kind = finalKind; existing.content = finalContent;
        } else {
          session.handouts = session.handouts || [];
          session.handouts.push({ id: Store.uid("hd"), title, kind: finalKind, content: finalContent, pushedAt: null });
        }
        commit(); modal.closest(".modal-backdrop").remove();
        if (done) done();
      });
      modal.querySelector(".modal-actions").prepend(ok);
      modal.querySelector("#hd-img").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        if (window.Sync && Sync.isActive()) {
          Sync.uploadFile(file, url => {
            if (!url) { toast("Téléversement impossible (serveur ?)", "error"); return; }
            content = url; kind = "image";
            modal.querySelector("#hd-kind").value = "image";
            modal.querySelector("#hd-preview").innerHTML = `<img src="${url}" style="max-width:120px;border-radius:8px">`;
            toast("Image stockée sur le serveur ✓");
          });
        } else if (typeof FileReader === "function") {
          const reader = new FileReader();
          reader.onload = () => {
            if (String(reader.result).length > 1500000) { toast("Image trop lourde pour le mode hors serveur (1,5 Mo max) — lancez node server.js", "error"); return; }
            content = String(reader.result); kind = "image";
            modal.querySelector("#hd-kind").value = "image";
            modal.querySelector("#hd-preview").innerHTML = `<img src="${content}" style="max-width:120px;border-radius:8px">`;
          };
          reader.readAsDataURL(file);
        }
      });
    });
  }

  /* ================= ONGLET MUSIQUE ================= */

  let dmAudio = null;

  /* ===== v9 — Musiques intégrées + bruitages ===== */
  const BUILTIN_MUSIC = [
    { id: "music-combat", name: "Combat — tambours de guerre", url: "assets/audio/music-combat.wav" },
    { id: "music-tension", name: "Tension — traquenard", url: "assets/audio/music-tension.wav" },
    { id: "music-victoire", name: "Victoire — fanfare", url: "assets/audio/music-victoire.wav" },
    { id: "music-repos", name: "Repos — feu de camp", url: "assets/audio/music-repos.wav" },
    { id: "music-exploration", name: "Exploration — voix des terres", url: "assets/audio/music-exploration.wav" },
    { id: "music-boss", name: "Boss — le dernier souffle", url: "assets/audio/music-boss.wav" },
  ,
    { id: "music-taverne", name: "Taverne", url: "assets/audio/music-taverne.wav" },
    { id: "music-poursuite", name: "Poursuite", url: "assets/audio/music-poursuite.wav" },
    { id: "music-ceremonie", name: "Cérémonie", url: "assets/audio/music-ceremonie.wav" },
    { id: "music-melancolie", name: "Mélancolie", url: "assets/audio/music-melancolie.wav" }];

  function renderMusicTab(content) {
    const serverOk = window.Sync && Sync.isActive();
    const mus = session.music;
    content.innerHTML = `
      <div class="panel" style="max-width:860px">
        <div class="panel-title">
          <h3>🎼 Bibliothèque intégrée</h3>
          <label class="row tiny muted" style="cursor:pointer">
            <input type="checkbox" id="music-chain" ${session.musicChain ? "checked" : ""}>
            Enchaîner automatiquement
          </label>
        </div>
        <div id="builtin-music-list"></div>
      </div>
      <div class="panel mt" style="max-width:860px">
        <div class="panel-title">
          <h3>🔊 Bruitages d'actions</h3>
          <span class="muted tiny">Joués sur votre poste (les joueurs entendent la musique et l'ambiance)</span>
        </div>
        <div class="row" style="flex-wrap:wrap;gap:.4rem" id="sfx-row">
          ${(window.Sound ? Sound.SFX : []).map(s => `<button class="small" data-sfx="${s.key}">${esc(s.label)}</button>`).join("")}
        </div>
      </div>
      <div class="panel mt" style="max-width:860px">
        <div class="panel-title">
          <h3>🎵 Ambiance sonore</h3>
          <div class="row">
            <input type="file" id="music-file" accept="audio/*" style="display:none">
            <button class="small primary" id="btn-music-add" ${serverOk ? "" : "disabled"} title="${serverOk ? "Téléverse un mp3/ogg/wav et le diffuse aux joueurs" : "Nécessite le serveur Node (node server.js ou CasaOS)"}">⬆️ Ajouter un morceau</button>
            <button class="small" id="btn-music-stop">⏹ Stop pour tous</button>
          </div>
        </div>
        ${serverOk ? "" : `<div class="empty">🎧 Le téléversement de musique nécessite le serveur (node server.js, Docker/CasaOS). Sans serveur, l'ambiance procédurale du bouton 🔊 reste disponible, et les thèmes de carte ont chacun leur nappe sonore.</div>`}
        ${mus && mus.playing ? `<div class="card mt" style="border-color:var(--accent,#ffd166)"><div class="tiny muted">En cours de diffusion</div><strong>🎵 ${esc(mus.name)}</strong></div>` : ""}
        <div id="music-list" class="mt"></div>
      </div>
    `;
    const list = content.querySelector("#music-list");
    const lib = session.musicLib || [];
    list.innerHTML = lib.length ? "" : (serverOk ? `<div class="empty">Bibliothèque vide — ajoutez votre premier morceau.</div>` : "");
    lib.forEach(m => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        <span style="font-size:1.2rem">🎵</span>
        <div class="grow"><strong>${esc(m.name)}</strong>${mus && mus.playing && mus.id === m.id ? ' <span class="badge green">en lecture</span>' : ""}</div>
        <button class="small primary" data-play="1">▶ Diffuser</button>
        <button class="small danger" data-del="1">🗑️</button>
      `;
      item.querySelector("[data-play]").addEventListener("click", () => {
        session.music = { id: m.id, name: m.name, url: m.url, playing: true, startedAt: Date.now() };
        playDmAudio(m.url);
        commit(); renderMusicTab(content);
        toast(`« ${m.name} » diffusé aux joueurs`);
      });
      item.querySelector("[data-del]").addEventListener("click", () => {
        session.musicLib = lib.filter(x => x.id !== m.id);
        if (session.music && session.music.id === m.id) session.music = null;
        commit(); renderMusicTab(content);
      });
      list.appendChild(item);
    });
    const builtinList = content.querySelector("#builtin-music-list");
    BUILTIN_MUSIC.forEach(bm => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        <span style="font-size:1.2rem">🎵</span>
        <div class="grow"><strong>${esc(bm.name)}</strong>${mus && mus.playing && mus.url === bm.url ? ' <span class="badge green">en lecture</span>' : ""}</div>
        <button class="small primary" data-play="1">▶ Diffuser</button>
      `;
      item.querySelector("[data-play]").addEventListener("click", () => {
        session.music = { id: bm.id, name: bm.name, url: bm.url, playing: true, startedAt: Date.now() };
        playDmAudio(bm.url);
        commit(); renderMusicTab(content);
        toast(`« ${bm.name} » diffusé aux joueurs`);
      });
      builtinList.appendChild(item);
    });
    content.querySelector("#music-chain").addEventListener("change", e => {
      session.musicChain = e.target.checked; commit();
      toast(session.musicChain ? "Enchaînement automatique activé" : "Enchaînement automatique désactivé");
    });
    if (window.Sound) {
      content.querySelectorAll("[data-sfx]").forEach(b => b.addEventListener("click", () => Sound.play(b.dataset.sfx)));
    }
    const fileInput = content.querySelector("#music-file");
    content.querySelector("#btn-music-add").addEventListener("click", () => { if (serverOk) fileInput.click(); });
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      if (!file) return;
      toast("Téléversement en cours…");
      Sync.uploadFile(file, url => {
        if (!url) { toast("Téléversement impossible", "error"); return; }
        session.musicLib = session.musicLib || [];
        session.musicLib.push({ id: Store.uid("mus"), name: file.name.replace(/\.[^.]+$/, ""), url });
        commit(); renderMusicTab(content);
        toast(`« ${file.name} » ajouté à la bibliothèque`);
      });
    });
    content.querySelector("#btn-music-stop").addEventListener("click", () => {
      session.music = null; stopDmAudio(); commit(); renderMusicTab(content);
      toast("Musique arrêtée pour tous");
    });
  }

  function playDmAudio(url) {
    if (typeof Audio === "undefined") return;
    try {
      const old = dmAudio;
      if (old) {
        const fadeOut = setInterval(() => {
          try {
            old.volume = Math.max(0, old.volume - 0.09);
            if (old.volume <= 0.001) { clearInterval(fadeOut); old.pause(); }
          } catch (e) { clearInterval(fadeOut); }
        }, 70);
      }
      dmAudio = new Audio(url);
      dmAudio.volume = 0.0001;
      dmAudio.loop = !session.musicChain;
      dmAudio.play().catch(() => {});
      const fadeIn = setInterval(() => {
        try {
          dmAudio.volume = Math.min(0.5, dmAudio.volume + 0.06);
          if (dmAudio.volume >= 0.5) clearInterval(fadeIn);
        } catch (e) { clearInterval(fadeIn); }
      }, 90);
      dmAudio.addEventListener("ended", () => {
        if (!session.musicChain) return;
        const list = BUILTIN_MUSIC.concat(session.musicLib || []);
        const idx = list.findIndex(x => x.url === url);
        const next = list[(idx + 1) % list.length];
        if (next) {
          session.music = { id: next.id, name: next.name, url: next.url, playing: true, startedAt: Date.now() };
          playDmAudio(next.url);
          commit();
        }
      });
    } catch (e) {}
  }

  function stopDmAudio() {
    try { if (dmAudio) dmAudio.pause(); } catch (e) {}
  }

  /* ================= ONGLET BESTIAIRE ================= */

  function renderBestiaryTab(content) {
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <div class="panel-title"><h3>Créatures</h3><button class="small primary" id="btn-add-monster">+ Créer</button></div>
          <input id="bestiary-search" placeholder="🔍 Rechercher…" value="${esc(st.bestiaryFilter)}">
          <div class="row mt" style="gap:.4rem;flex-wrap:wrap">
            <select id="bestiary-type" style="width:auto;flex:1;min-width:140px">
              <option value="">Tous les types</option>
              ${[...new Set(PRESET_MONSTERS.map(m => (m.type || "Autre").split(" (")[0]))].sort().map(t => `<option value="${esc(t)}" ${st.bestiaryType === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
            </select>
            <select id="bestiary-cr" style="width:auto">
              <option value="">FP : tous</option>
              ${["0", "1/8", "1/4", "1/2", "1", "2", "3", "5", "7", "10", "15", "20", "30"].map(c => `<option value="${c}" ${st.bestiaryCr === c ? "selected" : ""}>FP ≤ ${c}</option>`).join("")}
            </select>
            <select id="bestiary-sort" style="width:auto">
              <option value="cr">Tri : FP</option>
              <option value="name" ${st.bestiarySort === "name" ? "selected" : ""}>Tri : nom</option>
            </select>
          </div>
          <div class="tiny muted" id="bestiary-count"></div>
          <div id="bestiary-list" class="mt"></div>
        </div>
        <div class="panel" id="monster-detail"></div>
      </div>
    `;
    renderBestiaryList();
    const all = [...PRESET_MONSTERS, ...session.bestiary];
    const sel = all.find(m => m.id === st.selectedMonsterId) || null;
    renderMonsterDetail(sel);
    content.querySelector("#bestiary-search").addEventListener("input", e => {
      st.bestiaryFilter = e.target.value; renderBestiaryList();
    });
    content.querySelector("#btn-add-monster").addEventListener("click", () => openMonsterModal(null));
    content.querySelector("#bestiary-type").addEventListener("change", e => { st.bestiaryType = e.target.value; renderBestiaryList(); });
    content.querySelector("#bestiary-cr").addEventListener("change", e => { st.bestiaryCr = e.target.value; renderBestiaryList(); });
    content.querySelector("#bestiary-sort").addEventListener("change", e => { st.bestiarySort = e.target.value; renderBestiaryList(); });
  }

  function renderBestiaryList() {
    const list = container.querySelector("#bestiary-list");
    const q = st.bestiaryFilter.toLowerCase();
    const crMax = crNum(st.bestiaryCr || "");
    const items = [...PRESET_MONSTERS, ...session.bestiary].filter(m =>
      (!q || m.name.toLowerCase().includes(q) || (m.type || "").toLowerCase().includes(q))
      && (!st.bestiaryType || (m.type || "Autre").split(" (")[0] === st.bestiaryType)
      && (st.bestiaryCr === undefined || st.bestiaryCr === "" || crNum(m.cr) <= crMax)
    );
    if (st.bestiarySort === "name") items.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    else items.sort((a, b) => crNum(a.cr) - crNum(b.cr) || a.name.localeCompare(b.name, "fr"));
    const countEl = container.querySelector("#bestiary-count");
    if (countEl) countEl.textContent = items.length + " créature" + (items.length > 1 ? "s" : "") + " (sur " + (PRESET_MONSTERS.length + (session.bestiary || []).length) + " au total)";
    list.innerHTML = items.length ? ""
      : (q ? `<div class="empty">Aucune créature ne correspond à « ${esc(q)} ». Vérifiez l'orthographe ou ajoutez-la au bestiaire.</div>`
           : `<div class="empty">Bestiaire vide — parcourez les créatures SRD ci-dessous ou ajoutez la vôtre.</div>`);
    items.forEach(mon => {
      const isCustom = session.bestiary.some(b => b.id === mon.id);
      const item = document.createElement("div");
      item.className = "list-item" + (mon.id === st.selectedMonsterId ? " selected" : "");
      const portrait = hasMonsterPortrait(mon.id)
        ? `<img class="bestiary-thumb" src="assets/monsters/${esc(mon.id)}.jpg" alt="">`
        : `<span style="font-size:1.2rem">${mon.icon}</span>`;
      item.innerHTML = `
        ${portrait}
        <div class="grow ellip">${esc(mon.name)}<div class="tiny muted">${esc(mon.type || "")} · ${mon.hp} PV · CA ${mon.ac}</div></div>
        <span class="badge">FP ${mon.cr}</span>
        ${isCustom ? '<button class="small icon danger" data-del="1" title="Supprimer">🗑️</button>' : ""}
      `;
      item.addEventListener("click", e => {
        if (e.target.dataset.del) {
          session.bestiary = session.bestiary.filter(b => b.id !== mon.id);
          if (st.selectedMonsterId === mon.id) st.selectedMonsterId = null;
          commit(); renderBestiaryTab(container.querySelector("#dm-content"));
          return;
        }
        st.selectedMonsterId = mon.id;
        renderBestiaryList();
        renderMonsterDetail(mon);
      });
      list.appendChild(item);
    });
  }

  function renderMonsterDetail(mon) {
    const box = container.querySelector("#monster-detail");
    if (!mon) {
      box.innerHTML = `<div class="empty">Sélectionnez une créature pour voir sa fiche complète (stats, actions, capacités).</div>`;
      return;
    }
    const bigPortrait = hasMonsterPortrait(mon.id)
      ? `<img class="monster-hero" src="assets/monsters/${esc(mon.id)}.jpg" alt="${esc(mon.name)}">` : "";
    box.innerHTML = `
      ${bigPortrait}
      <div class="row-between">
        <h2>${mon.icon} ${esc(mon.name)}</h2>
        <span class="badge gold">FP ${mon.cr} · ${mon.xp} XP</span>
      </div>
      <div class="muted">${esc(mon.type || "")} · Taille ${esc(mon.size)} · Vitesse ${esc(mon.speed || "")}</div>
      <div class="row mt">
        <span class="badge red">${mon.hp} PV (${esc(mon.hitDice || "")})</span>
        <span class="badge blue">CA ${mon.ac}</span>
      </div>
      <div class="grid-6 mt">
        ${ABILITIES.map(a => `<div class="ability-box"><div class="ab-name">${a.short}</div>
          <div class="ab-score">${(mon.abilities || {})[a.key] != null ? mon.abilities[a.key] : "—"}</div>
          <div class="ab-mod">${Dice.fmtMod(Dice.abilityMod((mon.abilities || {})[a.key]))}</div></div>`).join("")}
      </div>
      <h3 class="mt">Actions</h3>
      ${(mon.attacks || []).map(at => `
        <div class="list-item">
          <div class="grow">
            <strong>${esc(at.name)}</strong> ${at.bonus ? `<span class="badge">${esc(at.bonus)} pour toucher</span>` : ""} ${at.range ? `<span class="badge">Portée ${esc(at.range)}</span>` : ""}
            ${at.damage ? `<div class="tiny muted">Dégâts : ${esc(at.damage)} ${esc(at.dmgType || "")}${at.note ? " — " + esc(at.note) : ""}</div>` : (at.note ? `<div class="tiny muted">${esc(at.note)}</div>` : "")}
          </div>
          ${at.damage ? `<button class="small" data-roll="${esc(at.damage)}">🎲 Lancer</button>` : ""}
        </div>`).join("")}
      ${(mon.traits || []).length ? `<h3 class="mt">Capacités</h3><ul class="muted">${mon.traits.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      <div class="row mt">
        <button class="primary" id="mon-place">🗺️ Placer sur la carte</button>
        <button id="mon-combat">⚔️ Ajouter au combat</button>
        <button id="mon-duplicate">📄 Dupliquer &amp; modifier</button>
      </div>
    `;
    box.querySelectorAll("[data-roll]").forEach(b => b.addEventListener("click", () => {
      DM.doRoll("MJ", b.dataset.roll);
    }));
    box.querySelector("#mon-place").addEventListener("click", () => {
      st.pending = {
        kind: "monster", monsterId: mon.id, name: mon.name,
        hp: mon.hp, maxHp: mon.hp, ac: mon.ac,
        icon: hasMonsterPortrait(mon.id) ? "portrait:" + mon.id : mon.icon, color: mon.color,
        size: mon.size === "G" ? 2 : mon.size === "P" ? 0.7 : 1,
        showHp: false, prop: false,
      };
      tab = "map"; render();
      updatePendingLabel();
    });
    box.querySelector("#mon-combat").addEventListener("click", () => {
      addMonsterToCombat(mon);
      tab = "combat"; render();
    });
    box.querySelector("#mon-duplicate").addEventListener("click", () => openMonsterModal(mon));
  }

  function openMonsterModal(source) {
    const isEdit = !!source && session.bestiary.some(b => b.id === source.id);
    const base = source ? JSON.parse(JSON.stringify(source)) : {
      name: "Nouvelle créature", cr: "1", xp: 200, hp: 20, hitDice: "3d8+3", ac: 13, speed: "9 m",
      type: "Humanoïde", size: "M", icon: "👹", color: "#7a8f3a",
      abilities: { for: 12, dex: 12, con: 12, int: 10, sag: 10, cha: 10 },
      attacks: [{ name: "Attaque", bonus: "+3", damage: "1d6+1", dmgType: "contondant" }], traits: [],
    };
    openModal((isEdit ? "Modifier : " : (source ? "Copier : " : "Créer : ")) + esc(base.name), `
      <div class="grid-3">
        <div class="field"><label>Nom</label><input id="mm-name" value="${esc(base.name)}"></div>
        <div class="field"><label>Type</label><input id="mm-type" value="${esc(base.type)}"></div>
        <div class="field"><label>Taille</label><input id="mm-size" value="${esc(base.size)}"></div>
        <div class="field"><label>FP</label><input id="mm-cr" value="${esc(base.cr)}"></div>
        <div class="field"><label>XP</label><input id="mm-xp" type="number" value="${base.xp}"></div>
        <div class="field"><label>Vitesse</label><input id="mm-speed" value="${esc(base.speed)}"></div>
        <div class="field"><label>PV</label><input id="mm-hp" type="number" value="${base.hp}"></div>
        <div class="field"><label>Dés de vie</label><input id="mm-hitdice" value="${esc(base.hitDice)}"></div>
        <div class="field"><label>CA</label><input id="mm-ac" type="number" value="${base.ac}"></div>
        <div class="field"><label>Icône</label>${iconPickerHTML("mm-icon", base.icon)}</div>
      </div>
      <div class="grid-6 mt">
        ${ABILITIES.map(a => `<div class="field"><label>${a.short}</label><input type="number" id="mm-ab-${a.key}" value="${base.abilities[a.key]}"></div>`).join("")}
      </div>
      <div class="field mt"><label>Attaques (une par ligne : Nom | bonus | dégâts | type)</label>
        <textarea id="mm-attacks" rows="4">${esc((base.attacks || []).map(a => [a.name, a.bonus, a.damage, a.dmgType].join(" | ")).join("\n"))}</textarea></div>
      <div class="field mt"><label>Capacités (une par ligne)</label>
        <textarea id="mm-traits" rows="3">${esc((base.traits || []).join("\n"))}</textarea></div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Enregistrer";
      ok.addEventListener("click", () => {
        const mon = {
          id: isEdit ? base.id : Store.uid("mon"),
          name: modal.querySelector("#mm-name").value || "Créature",
          type: modal.querySelector("#mm-type").value,
          size: modal.querySelector("#mm-size").value || "M",
          cr: modal.querySelector("#mm-cr").value || "1",
          xp: +modal.querySelector("#mm-xp").value || 0,
          speed: modal.querySelector("#mm-speed").value || "9 m",
          hp: +modal.querySelector("#mm-hp").value || 1,
          hitDice: modal.querySelector("#mm-hitdice").value || "",
          ac: +modal.querySelector("#mm-ac").value || 10,
          icon: modal.querySelector("#mm-icon").value,
          color: base.color || "#7a8f3a",
          abilities: Object.fromEntries(ABILITIES.map(a => [a.key, +modal.querySelector(`#mm-ab-${a.key}`).value || 10])),
          attacks: modal.querySelector("#mm-attacks").value.split("\n").filter(Boolean).map(line => {
            const parts = line.split("|").map(s => s.trim());
            return { name: parts[0], bonus: parts[1] || "", damage: parts[2] || "", dmgType: parts[3] || "" };
          }),
          traits: modal.querySelector("#mm-traits").value.split("\n").filter(Boolean),
        };
        if (isEdit) {
          const i = session.bestiary.findIndex(b => b.id === base.id);
          session.bestiary[i] = mon;
        } else {
          session.bestiary.push(mon);
        }
        st.selectedMonsterId = mon.id;
        commit(); modal.closest(".modal-backdrop").remove();
        renderBestiaryTab(container.querySelector("#dm-content"));
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  /* ================= ONGLET COMBAT ================= */

  function addTokenToCombat(tk) {
    if (session.combatants.some(c => c.sourceTokenId === tk.id)) { toast("Déjà dans le combat"); return; }
    let dexMod = 0;
    if (tk.monsterId) {
      const mon = findMonster(tk.monsterId);
      if (mon) dexMod = Dice.abilityMod(mon.abilities.dex);
    }
    session.combatants.push({
      id: Store.uid("cbt"), name: tk.name, sourceTokenId: tk.id, characterId: tk.characterId || null,
      initiative: null, hp: tk.hp, maxHp: tk.maxHp, ac: tk.ac, icon: tk.icon,
      conditions: [], dexMod,
    });
    commit(); toast(`${tk.name} ajouté au combat`);
    if (tab === "combat") render();
  }

  function addMonsterToCombat(mon, count) {
    const n = count || 1;
    for (let i = 0; i < n; i++) {
      session.combatants.push({
        id: Store.uid("cbt"), name: n > 1 ? `${mon.name} ${i + 1}` : mon.name,
        sourceTokenId: null, characterId: null, initiative: null,
        hp: mon.hp, maxHp: mon.hp, ac: mon.ac, icon: mon.icon, monsterId: mon.id,
        conditions: [], dexMod: Dice.abilityMod((mon.abilities || {}).dex),
      });
    }
    commit(); toast(`${mon.name} ×${n} ajouté au combat`);
  }

  /* ===== v9 — Composeur de rencontre (équilibrage FP, seuils DMG) ===== */
  const ENC_THRESHOLDS = {
    1: [25, 50, 75, 100], 2: [50, 100, 150, 200], 3: [75, 150, 225, 400], 4: [125, 250, 375, 500],
    5: [250, 500, 750, 1100], 6: [300, 600, 900, 1400], 7: [350, 750, 1100, 1700], 8: [450, 900, 1400, 2100],
    9: [550, 1100, 1600, 2400], 10: [600, 1200, 1900, 2800], 11: [800, 1600, 2400, 3600], 12: [1000, 2000, 3000, 4500],
    13: [1100, 2200, 3400, 5100], 14: [1250, 2500, 3800, 5700], 15: [1400, 2800, 4300, 6400], 16: [1600, 3200, 4800, 7200],
    17: [2000, 3900, 5900, 8800], 18: [2100, 4200, 6300, 9500], 19: [2400, 4900, 7300, 10900], 20: [2800, 5700, 8500, 12700],
  };

  function encEvaluate(pcCount, lvl, sel) {
    const th = ENC_THRESHOLDS[Math.min(20, Math.max(1, lvl | 0))] || ENC_THRESHOLDS[3];
    const monsters = sel.map(e => ({ mon: findMonster(e.id), n: e.n })).filter(x => x.mon);
    const totalXp = monsters.reduce((s, x) => s + x.mon.xp * x.n, 0);
    const n = monsters.reduce((s, x) => s + x.n, 0);
    const mult = n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 1.5 : n <= 6 ? 2 : n <= 10 ? 2.5 : n <= 14 ? 3 : 4;
    const adj = Math.round(totalXp * mult);
    const budget = th.map(t => t * Math.max(1, pcCount | 0));
    let label = "Triviale", cls = "";
    if (adj >= budget[3]) { label = "Mortelle"; cls = "red"; }
    else if (adj >= budget[2]) { label = "Difficile"; cls = "orange"; }
    else if (adj >= budget[1]) { label = "Moyenne"; cls = "gold"; }
    else if (adj >= budget[0]) { label = "Facile"; cls = "green"; }
    return { label, cls, adj, totalXp, n };
  }

  function renderEncBuilder(content) {
    const box = content.querySelector("#enc-list");
    if (!box) return;
    const sel = st.encSel || (st.encSel = []);
    box.innerHTML = sel.length ? "" : `<div class="tiny muted">Ajoutez des créatures pour évaluer la rencontre.</div>`;
    sel.forEach((e, i) => {
      const mon = findMonster(e.id);
      if (!mon) return;
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        ${listIconHTML(mon, "👹")}
        <div class="grow"><strong>${esc(mon.name)}</strong> <span class="tiny muted">FP ${mon.cr} · ${mon.xp} XP</span></div>
        <input type="number" min="1" max="30" value="${e.n}" data-enc-n="${i}" style="width:56px">
        <button class="small icon danger" data-enc-del="${i}" title="Retirer">✕</button>
      `;
      row.querySelector("[data-enc-n]").addEventListener("change", ev => {
        e.n = Math.max(1, Math.min(30, +ev.target.value || 1));
        renderEncBuilder(content);
      });
      row.querySelector("[data-enc-del]").addEventListener("click", () => {
        st.encSel.splice(i, 1);
        renderEncBuilder(content);
      });
      box.appendChild(row);
    });
    const budget = content.querySelector("#enc-budget");
    if (budget) {
      const pcCount = Math.max(1, +content.querySelector("#enc-pc").value || 4);
      const lvl = Math.max(1, +content.querySelector("#enc-lvl").value || 3);
      const ev = encEvaluate(pcCount, lvl, st.encSel);
      budget.innerHTML = ev.n
        ? `<span class="badge ${ev.cls}">Difficulté : ${ev.label}</span>
           <span class="badge">${ev.n} créature${ev.n > 1 ? "s" : ""}</span>
           <span class="badge gold">${ev.adj} XP ajustés</span>
           <span class="tiny muted">(${ev.totalXp} XP bruts · seuils DMG pour ${pcCount} PJ niv. ${lvl})</span>
           <button class="small primary" id="enc-grant-xp" title="Répartir l'XP également entre tous les personnages">🏅 Accorder l'XP (${Math.round(ev.totalXp / Math.max(1, (session.characters || []).length || 1))}/perso)</button>`
        : "";
      const grantBtn = budget.querySelector("#enc-grant-xp");
      if (grantBtn) grantBtn.onclick = () => {
        const chars = session.characters || [];
        const share = Math.round(ev.totalXp / Math.max(1, chars.length || 1));
        chars.forEach(pc => { pc.xp = (pc.xp || 0) + share; });
        chron("🏅", `Le groupe gagne ${ev.totalXp} XP (${share} chacun) — les joueurs peuvent monter de niveau depuis leur fiche`);
        toast(`🏅 +${share} XP accordés à chaque personnage`);
        commit();
      };
    }
  }

  function placeMonsterToken(mon, cell) {
    const m = map();
    session.tokens.push({
      id: Store.uid("tok"), mapId: m.id, x: cell.x, y: cell.y,
      name: mon.name, kind: "monster", hp: mon.hp, maxHp: mon.hp, ac: mon.ac,
      icon: hasMonsterPortrait(mon.id) ? "portrait:" + mon.id : mon.icon,
      color: mon.color, size: mon.size === "G" ? 2 : 1, hidden: false,
      monsterId: mon.id, characterId: null, conditions: [], showHp: false,
      prop: false, loot: null,
    });
  }

  function freeRandomCell() {
    const m = map();
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.floor(Math.random() * m.cols);
      const y = Math.floor(Math.random() * m.rows);
      if (!session.tokens.some(t => t.mapId === m.id && t.x === x && t.y === y)) return { x, y };
    }
    return { x: Math.floor(m.cols / 2), y: Math.floor(m.rows / 2) };
  }

  function macroAttack(c, mon, atk) {
    const bm = /^\+?(\d+)$/.exec((atk.bonus || "").trim());
    const bonus = bm ? parseInt(bm[1], 10) : 0;
    /* v18 : les conditions modifient le jet (Poisonné/À terre = désavantage, Invisible = avantage…) */
    const fxA = window.GameRules ? GameRules.condFx(c.conditions || []) : { attack: null };
    const mode = fxA.attack === "adv" ? "avantage" : fxA.attack === "dis" ? "desavantage" : "normal";
    const nat = Dice.d20(mode);
    const atkRoll = {
      total: nat.kept + bonus,
      detail: nat.rolls.join(", ") + (bonus ? Dice.fmtMod(bonus) : "") + (mode !== "normal" ? ` (${mode})` : ""),
      parts: [{ kind: "dice", count: nat.rolls.length, sides: 20, rolls: nat.rolls, kept: [nat.kept], dropped: nat.dropped != null ? [nat.dropped] : [], mode }],
      crit: nat.kept === 20, fail: nat.kept === 1,
    };
    const crit = atkRoll.crit;
    const fail = atkRoll.fail;
    /* v23 — cible désignée : jet contre la CA, dégâts appliqués automatiquement */
    const tgt = c.targetId ? session.combatants.find(x => x.id === c.targetId && x.id !== c.id) : null;
    let dmgTxt = "", vsTxt = "", dmgTotal = null;
    if (atk.damage) {
      const d1 = Dice.roll(atk.damage);
      dmgTotal = d1.total + (crit && tgt ? Dice.roll(atk.damage).total : 0);
      dmgTxt = ` — ${dmgTotal} dégâts ${atk.dmgType || ""}`.trim();
    }
    if (tgt && dmgTotal != null) {
      const hit = crit || (!fail && atkRoll.total >= (tgt.ac || 10));
      vsTxt = ` vs ${tgt.name} (CA ${tgt.ac}) → ${crit && hit ? "CRITIQUE — " : hit ? "touche — " : "échec"}`;
      if (hit) applyCombatDamage(tgt, dmgTotal, { atkName: atk.name, srcName: c.name });
    }
    if (window.Sound) { if (crit) Sound.crit(); else Sound.sword(); }
    addRollLog(c.name, `${atk.name} ${atk.bonus || ""} (attaque)`.trim(), atkRoll, crit, fail);
    chron("⚔️", `${c.name} : ${atk.name} → ${crit ? "COUP CRITIQUE" : fail ? "échec" : "attaque"} ${atkRoll.total}${vsTxt}${dmgTxt}`);
    toast(`${c.name} — ${atk.name} : ${atkRoll.total}${vsTxt}${dmgTxt}`);
  }

  /* ===== v23 — Combat avancé (inspiré Foundry/Roll20) ===== */

  function combatSaveMod(c2, ab) {
    if (c2.monsterId) {
      const m = findMonster(c2.monsterId);
      if (m && m.abilities && m.abilities[ab] != null) return Dice.abilityMod(m.abilities[ab]);
    }
    if (c2.characterId) {
      const pc = session.characters.find(p => p.id === c2.characterId);
      if (pc && pc.abilities && pc.abilities[ab] != null) return Dice.abilityMod(pc.abilities[ab]);
    }
    return 0;
  }

  /* Applique des dégâts à un combattant : PV temporaires d'abord, sauvegarde de
     concentration automatique, défaite des créatures à 0 PV. */
  function applyCombatDamage(c2, dmg, opts) {
    opts = opts || {};
    let left = Math.max(0, dmg | 0);
    const absorbed = Math.min(c2.tempHp || 0, left);
    if (absorbed > 0) { c2.tempHp -= absorbed; left -= absorbed; }
    const before = c2.hp;
    c2.hp = Math.max(0, c2.hp - left);
    if (c2.sourceTokenId) { const tk = session.tokens.find(t => t.id === c2.sourceTokenId); if (tk) tk.hp = c2.hp; }
    if (c2.characterId) { const pc = session.characters.find(p => p.id === c2.characterId); if (pc) pc.hpCurrent = c2.hp; }
    if (absorbed > 0) chron("🛡️", `${c2.name} : ${absorbed} PV temporaires absorbent une partie des dégâts`);
    if (left > 0 && window.Sound) Sound.hit();
    /* v23 — concentration : sauvegarde CON DD max(10, moitié des dégâts) */
    if (left > 0 && c2.concentration) {
      const dc = Math.max(10, Math.floor(left / 2));
      const r = Dice.d20("normal");
      const mod = combatSaveMod(c2, "con");
      const total = r.kept + mod;
      const ok = total >= dc;
      addRollLog(c2.name, `Concentration « ${c2.concentration} » — sauvegarde CON DD ${dc}`, { total, detail: r.rolls.join(", ") + Dice.fmtMod(mod) }, r.kept === 20, r.kept === 1);
      if (ok) chron("🌀", `${c2.name} garde sa concentration sur « ${c2.concentration} » (${total} ≥ DD ${dc})`);
      else {
        chron("💥", `${c2.name} perd sa concentration sur « ${c2.concentration} » (${total} < DD ${dc})`);
        toast(`💥 ${c2.name} perd sa concentration : ${c2.concentration}`, "error");
        c2.concentration = null;
      }
    }
    /* v23 — défaite automatique des créatures à 0 PV */
    if (c2.hp <= 0 && before > 0) {
      hpToZeroChron(c2.name);
      if (!c2.characterId) { c2.defeated = true; chron("☠️", `${c2.name} est mis hors de combat (défaite)`); }
    }
    if (c2.hp > 0) c2.defeated = false;
  }

  /* v23 — surligne le jeton du combattant actif sur la carte */
  function highlightActiveTurn() {
    if (!els || !els.tokensLayer) return;
    els.tokensLayer.querySelectorAll(".token.active-turn").forEach(el => el.classList.remove("active-turn"));
    if (!session.combat.active) return;
    const act = session.combatants[session.combat.turnIndex];
    if (!act) return;
    let tk = act.sourceTokenId ? session.tokens.find(t => t.id === act.sourceTokenId) : null;
    if (!tk && act.characterId) tk = session.tokens.find(t => t.characterId === act.characterId);
    if (!tk) return;
    const el = els.tokensLayer.querySelector(`.token[data-token-id="${tk.id}"]`);
    if (el) el.classList.add("active-turn");
  }

  /* v23 — dégâts de zone avec sauvegardes (boule de feu, souffle de dragon…) */
  function openAoeModal(content) {
    if (!session.combatants.length) { toast("Aucun combattant à affecter", "error"); return; }
    openModal("⚡ Dégâts de zone", `
      <div class="grid-2">
        <div class="field"><label>Dégâts (dés)</label><input id="aoe-dmg" value="8d6"></div>
        <div class="field"><label>Type de dégâts</label><input id="aoe-type" value="feu"></div>
        <div class="field"><label>Sauvegarde</label><select id="aoe-save"><option>DEX</option><option>CON</option><option>FOR</option><option>INT</option><option>SAG</option><option>CHA</option></select></div>
        <div class="field"><label>DD</label><input id="aoe-dc" type="number" value="13" min="1" max="30"></div>
      </div>
      <div class="tiny muted mt">Réussite = demi-dégâts. Décochez les cibles épargnées. Visualisez la zone avec le 🌀 Gabarit de sort sur la carte.</div>
      <div class="grid-2 mt" style="max-height:260px;overflow:auto">
        ${session.combatants.map(cc => `<label class="row"><input type="checkbox" value="${cc.id}" checked> <span>${esc(cc.name)} <span class="tiny muted">(CA ${cc.ac})</span></span></label>`).join("")}
      </div>
    `, modal => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "⚡ Appliquer";
      ok.addEventListener("click", () => {
        const dmgExpr = modal.querySelector("#aoe-dmg").value.trim() || "0";
        const dType = modal.querySelector("#aoe-type").value.trim();
        const ab = modal.querySelector("#aoe-save").value.toLowerCase();
        const dc = Math.max(1, +modal.querySelector("#aoe-dc").value || 13);
        const ids = [...modal.querySelectorAll("input[type=checkbox]:checked")].map(x => x.value);
        modal.closest(".modal-backdrop").remove();
        if (!ids.length) { toast("Aucune cible sélectionnée", "error"); return; }
        const total = Dice.roll(dmgExpr).total;
        if (window.Sound) Sound.fireball();
        chron("⚡", `Zone : ${dmgExpr} ${dType} — sauvegarde ${ab.toUpperCase()} DD ${dc} — ${ids.length} cible(s) — ${total} dégâts`);
        ids.forEach(id => {
          const c2 = session.combatants.find(x => x.id === id);
          if (!c2) return;
          const fxs = window.GameRules ? GameRules.condFx(c2.conditions || []) : {};
          const r = Dice.d20(fxs.saveDis ? "desavantage" : fxs.dexSave === "adv" && ab === "dex" ? "avantage" : "normal");
          const mod = combatSaveMod(c2, ab);
          const t = r.kept + mod;
          const okSave = t >= dc;
          const dealt = okSave ? Math.floor(total / 2) : total;
          addRollLog(c2.name, `Sauvegarde ${ab.toUpperCase()} DD ${dc} (zone)`, { total: t, detail: r.rolls.join(", ") + Dice.fmtMod(mod) }, r.kept === 20, r.kept === 1);
          applyCombatDamage(c2, dealt, { atkName: "Zone " + dType, srcName: "MJ" });
          chron(okSave ? "🛡️" : "🔥", `${c2.name} : ${t} vs DD ${dc} → ${okSave ? "réussite (demi-dégâts)" : "échec"} — ${dealt} dégâts ${dType}`);
        });
        commit();
        renderCombatTab(content);
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  /* ===== v9 — Calendrier de campagne ===== */
  function phaseLabel(h) {
    if (h < 6 || h >= 21) return "🌙 Nuit";
    if (h < 9) return "🌅 Aube";
    if (h < 18) return "☀️ Jour";
    return "🌇 Crépuscule";
  }

  function advanceTime(hours, longRest) {
    session.time = session.time || { day: 1, hour: 8 };
    session.time.hour += hours;
    while (session.time.hour >= 24) { session.time.hour -= 24; session.time.day++; }
    if (longRest) {
      let healed = 0;
      session.characters.forEach(pc => {
        pc.hpCurrent = pc.hpMax;
        pc.slotUsed = {};
        healed++;
      });
      session.combatants.forEach(c2 => { c2.tempHp = 0; }); /* v23 : les PV temporaires expirent au repos long */
      chron("🌙", `Repos long — Jour ${session.time.day}, ${session.time.hour}h00. ${healed} personnage${healed > 1 ? "s" : ""} récupère tous ses PV.`);
      if (window.Sound) Sound.loot();
    }
    commit();
  }

  function renderCombatTab(content) {
    const cb = session.combat;
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <div class="panel-title"><h3>Ajouter des combatants</h3></div>
          <div class="stack">
            <div class="row" style="flex-wrap:wrap;gap:.4rem;border-bottom:1px solid var(--border);padding-bottom:.7rem">
              <span class="muted tiny">💾 Modèles de rencontre :</span>
              <select id="cb-enc-select" style="width:auto">
                <option value="">— Choisir —</option>
                ${(session.encounters || []).map(e => `<option value="${e.id}">${esc(e.name)} (${e.combatants.length})</option>`).join("")}
              </select>
              <button class="small" id="cb-enc-save" title="Sauvegarder les combattants actuels comme modèle réutilisable">💾 Sauver</button>
              <button class="small" id="cb-enc-load" title="Ajouter les combattants du modèle choisi">▶ Charger</button>
              <button class="small danger" id="cb-enc-del" title="Supprimer le modèle">🗑️</button>
            </div>
            <div class="grid-2">
              <div class="field"><label>Nom</label><input id="cb-name" placeholder="Ex : Garde"></div>
              <div class="field"><label>PV max</label><input id="cb-hp" type="number" value="10" min="1"></div>
            </div>
            <button class="small" id="cb-add">+ Ajouter manuellement</button>
            <div class="row">
              <span class="muted tiny">Bestiaire :</span>
              <select id="cb-monster" style="width:auto">
                ${[...PRESET_MONSTERS, ...session.bestiary].map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}
              </select>
              <input id="cb-count" type="number" value="1" min="1" max="10" style="width:56px">
              <button class="small" id="cb-add-monster">+</button>
            </div>
            <div class="row">
              <span class="muted tiny">Jetons de la carte :</span>
              <select id="cb-token" style="width:auto">
                ${mapTokens().map(t => `<option value="${t.id}">${esc(t.icon)} ${esc(t.name)}</option>`).join("")}
              </select>
              <button class="small" id="cb-add-token">+</button>
              <button class="small" id="cb-add-all-pcs">Tous les PJ</button>
            </div>
            <div class="row mt" style="border-top:1px solid var(--border);padding-top:.7rem;flex-wrap:wrap">
              <span class="muted tiny">⚖️ Composeur de rencontre —</span>
              <span class="muted tiny">PJ :</span>
              <input id="enc-pc" type="number" value="${Math.max(1, session.characters.length || 4)}" min="1" max="12" style="width:54px">
              <span class="muted tiny">Niveau moyen :</span>
              <input id="enc-lvl" type="number" value="3" min="1" max="20" style="width:54px">
            </div>
            <div class="row">
              <select id="enc-monster" style="width:auto;flex:1">
                ${[...PRESET_MONSTERS, ...session.bestiary].map(mm => `<option value="${mm.id}">${esc(mm.name)} (FP ${mm.cr})</option>`).join("")}
              </select>
              <button class="small" id="enc-add">+ Ajouter</button>
            </div>
            <div id="enc-list" class="mt"></div>
            <div id="enc-budget" class="row" style="flex-wrap:wrap"></div>
            <div class="row mt">
              <button class="small" id="enc-place" title="Place les créatures à des positions libres sur la carte">🗺️ Placer sur la carte</button>
              <button class="small" id="enc-tocombat" title="Ajoute toutes les créatures au tracker d'initiative">⚔️ Ajouter au combat</button>
              <button class="small danger" id="enc-clear">Vider</button>
            </div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-title">
            <h3>⚔️ Ordre d'initiative</h3>
            <span class="badge ${cb.active ? "red" : ""}">${cb.active ? `Round ${cb.round}` : "Hors combat"}</span>
          </div>
          <div class="row" style="margin-bottom:.7rem">
            <button class="primary" id="cb-roll-all">🎲 Initiative pour tous</button>
            <button id="cb-start">${cb.active ? "⏹️ Terminer" : "▶️ Commencer"}</button>
            <button id="cb-next">⏭️ Tour suivant</button>
            <button class="small" id="cb-group-init" title="v23 — même initiative pour tous les monstres identiques (initiative groupée)">🧬 Grouper</button>
            <button class="small" id="cb-aoe" title="v23 — dégâts de zone avec sauvegardes (boule de feu, souffle…)">⚡ Zone</button>
            <button class="danger" id="cb-clear">Vider</button>
          </div>
          <div id="init-list"></div>
        </div>
      </div>
    `;

    bindDownedStrip(content);
    content.querySelector("#cb-add").addEventListener("click", () => {
      const name = content.querySelector("#cb-name").value.trim() || "Combatant";
      const hp = +content.querySelector("#cb-hp").value || 10;
      session.combatants.push({ id: Store.uid("cbt"), name, sourceTokenId: null, characterId: null, initiative: null, hp, maxHp: hp, ac: 10, icon: "👤", conditions: [], dexMod: 0 });
      commit(); renderCombatTab(content);
    });
    content.querySelector("#cb-add-monster").addEventListener("click", () => {
      const mon = findMonster(content.querySelector("#cb-monster").value);
      if (mon) {
        addMonsterToCombat(mon, Math.max(1, +content.querySelector("#cb-count").value || 1));
        renderCombatTab(content);
      }
    });
    content.querySelector("#cb-add-token").addEventListener("click", () => {
      const tk = session.tokens.find(t => t.id === content.querySelector("#cb-token").value);
      if (tk) { addTokenToCombat(tk); renderCombatTab(content); }
    });
    content.querySelector("#cb-add-all-pcs").addEventListener("click", () => {
      session.characters.forEach(pc => {
        if (!session.combatants.some(c => c.characterId === pc.id)) {
          session.combatants.push({
            id: Store.uid("cbt"), name: pc.name, characterId: pc.id, sourceTokenId: null,
            initiative: null, hp: pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax, maxHp: pc.hpMax,
            ac: pc.ac, icon: pc.icon || "🧝", conditions: [], dexMod: Dice.abilityMod(pc.abilities.dex),
          });
        }
      });
      commit(); renderCombatTab(content);
    });
    content.querySelector("#cb-roll-all").addEventListener("click", () => {
      session.combatants.forEach(c => {
        c.initiative = Dice.rollDie(20) + (c.dexMod || 0);
      });
      session.combatants.sort((a, b) => (b.initiative || 0) - (a.initiative || 0));
      commit(); renderCombatTab(content);
      toast("Initiatives lancées !");
    });
    /* v23 — initiative groupée : les monstres identiques partagent la même initiative */
    content.querySelector("#cb-group-init").addEventListener("click", () => {
      const byMon = {};
      session.combatants.forEach(c2 => { if (c2.monsterId) (byMon[c2.monsterId] = byMon[c2.monsterId] || []).push(c2); });
      let groups = 0;
      Object.values(byMon).forEach(list => {
        if (list.length < 2) return;
        const lead = list.find(x => x.initiative != null) || list[0];
        list.forEach(x => { x.initiative = lead.initiative; });
        groups++;
      });
      if (!groups) { toast("Aucun groupe de monstres identiques", "error"); return; }
      session.combatants.sort((a, b) => (b.initiative || 0) - (a.initiative || 0));
      commit(); renderCombatTab(content);
      toast(`🧬 Initiative groupée : ${groups} groupe(s) — un seul jet par type de monstre`);
    });
    content.querySelector("#cb-aoe").addEventListener("click", () => openAoeModal(content));

    content.querySelector("#cb-enc-save").addEventListener("click", () => {
      if (!session.combatants.length) { toast("Aucun combattant \u00e0 sauver", "error"); return; }
      openModal("Sauver le mod\u00e8le de rencontre", `<div class="field"><label>Nom</label><input id="enc-name" value="Rencontre ${((session.encounters || []).length || 0) + 1}"></div>`, modal => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Sauver";
        ok.addEventListener("click", () => {
          const name = modal.querySelector("#enc-name").value.trim() || "Rencontre";
          session.encounters = session.encounters || [];
          session.encounters.push({
            id: Store.uid("enc"), name,
            combatants: session.combatants.map(c => ({
              name: c.name, monsterId: c.monsterId || null, characterId: c.characterId || null,
              sourceTokenId: null, initiative: c.initiative, hp: c.maxHp, maxHp: c.maxHp,
              ac: c.ac, icon: c.icon, conditions: [], dexMod: c.dexMod || 0,
            })),
          });
          commit(); modal.closest(".modal-backdrop").remove(); renderCombatTab(content);
          toast("\U0001f4be Mod\u00e8le sauvegard\u00e9 : " + name);
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    content.querySelector("#cb-enc-load").addEventListener("click", () => {
      const id = content.querySelector("#cb-enc-select").value;
      const enc = (session.encounters || []).find(e => e.id === id);
      if (!enc) { toast("Choisissez un mod\u00e8le dans la liste", "error"); return; }
      enc.combatants.forEach(c => {
        session.combatants.push({
          id: Store.uid("cbt"), name: c.name, monsterId: c.monsterId, characterId: c.characterId,
          sourceTokenId: null, initiative: c.initiative, hp: c.hp, maxHp: c.maxHp, ac: c.ac,
          icon: c.icon, conditions: [], dexMod: c.dexMod || 0, moveUsed: 0, dashed: false,
        });
      });
      commit(); renderCombatTab(content);
      toast("\u25b6 Mod\u00e8le charg\u00e9 : " + enc.combatants.length + " combattant(s)");
    });
    content.querySelector("#cb-enc-del").addEventListener("click", () => {
      const id = content.querySelector("#cb-enc-select").value;
      session.encounters = (session.encounters || []).filter(e => e.id !== id);
      commit(); renderCombatTab(content);
      toast("Mod\u00e8le supprim\u00e9");
    });

    content.querySelector("#cb-start").addEventListener("click", () => {
      if (cb.active) { cb.active = false; cb.round = 0; cb.turnIndex = 0; }
      else {
        cb.active = true; cb.round = 1; cb.turnIndex = 0;
        session.combatants.forEach(c => { c.moveUsed = 0; c.dashed = false; });
        chron("⚔️", "Le combat commence !");
        if (session.musicChain && window.Sound && typeof Audio !== "undefined") {
          const combatTrack = BUILTIN_MUSIC.find(b => b.id === "music-combat");
          if (combatTrack && !(session.music && session.music.playing)) {
            session.music = { id: combatTrack.id, name: combatTrack.name, url: combatTrack.url, playing: true, startedAt: Date.now() };
            playDmAudio(combatTrack.url);
            chron("🎵", "Musique de combat lanc\u00e9e");
          }
        }
      }
      commit(); renderCombatTab(content);
    });
    content.querySelector("#cb-next").addEventListener("click", () => {
      if (!session.combatants.length) return;
      if (!cb.active) { toast("Commencez d'abord le combat"); return; }
      cb.turnIndex++;
      if (cb.turnIndex >= session.combatants.length) {
        cb.turnIndex = 0; cb.round++;
        chron("⏱️", `Round ${cb.round} !`);
        session.characters.forEach(pc => {
          pc.effects = (pc.effects || []).map(e => ({ ...e, rounds: e.rounds - 1 })).filter(e => e.rounds > 0);
        });
        /* v23 : actions légendaires rechargées, attaques en Recharge disponibles */
        session.combatants.forEach(c2 => { if (c2.legendary) c2.legendary.used = 0; c2.rechargeBlocked = false; });
      }
      const nxt = session.combatants[cb.turnIndex];
      if (nxt) { nxt.moveUsed = 0; nxt.dashed = false; }
      commit(); renderCombatTab(content);
    });
    content.querySelector("#cb-clear").addEventListener("click", () => {
      session.combatants = [];
      cb.active = false; cb.round = 0; cb.turnIndex = 0;
      if (session.musicChain && window.Sound && typeof Audio !== "undefined") {
        const rest = BUILTIN_MUSIC.find(b => b.id === "music-repos");
        if (rest) { session.music = { id: rest.id, name: rest.name, url: rest.url, playing: true, startedAt: Date.now() }; playDmAudio(rest.url); }
      }
      commit(); renderCombatTab(content);
    });

    content.querySelector("#enc-add").addEventListener("click", () => {
      const id = content.querySelector("#enc-monster").value;
      const existing = st.encSel.find(e => e.id === id);
      if (existing) existing.n++;
      else st.encSel.push({ id, n: 1 });
      renderEncBuilder(content);
    });
    content.querySelector("#enc-place").addEventListener("click", () => {
      if (!st.encSel.length) { toast("Ajoutez d'abord des créatures", "error"); return; }
      st.encSel.forEach(e => {
        const mon = findMonster(e.id);
        for (let i = 0; i < e.n; i++) placeMonsterToken(mon, freeRandomCell());
      });
      const ev = encEvaluate(Math.max(1, +content.querySelector("#enc-pc").value || 4), +content.querySelector("#enc-lvl").value || 3, st.encSel);
      chron("⚖️", `Rencontre placée : ${ev.n} créature(s) — ${ev.adj} XP (${ev.label})`);
      commit(); redraw();
      if (window.Sound) Sound.roar();
      tab = "map"; render();
      toast("Créatures placées sur la carte");
    });
    content.querySelector("#enc-tocombat").addEventListener("click", () => {
      if (!st.encSel.length) { toast("Ajoutez d'abord des créatures", "error"); return; }
      st.encSel.forEach(e => {
        const mon = findMonster(e.id);
        if (mon) addMonsterToCombat(mon, e.n);
      });
      renderCombatTab(content);
    });
    content.querySelector("#enc-clear").addEventListener("click", () => {
      st.encSel = [];
      renderEncBuilder(content);
    });
    content.querySelector("#enc-pc").addEventListener("change", () => renderEncBuilder(content));
    content.querySelector("#enc-lvl").addEventListener("change", () => renderEncBuilder(content));

    renderInitList(content.querySelector("#init-list"));
    renderEncBuilder(content);
  }

  function moveBadge(c) {
    const pc = session.characters.find(p => p.id === c.characterId);
    if (!pc) return "";
    const budget = speedToCells(pc.speed);
    const left = Math.max(0, budget - (c.moveUsed || 0));
    return ` <span class="badge gold" title="Déplacement restant ce tour (vitesse ${esc(pc.speed || "9 m")})">🏃 ${left}/${budget}</span>`;
  }

  function renderInitList(listEl) {
    listEl.innerHTML = session.combatants.length ? "" : `<div class="empty">Aucun combattant. Ajoutez des créatures, jetons ou PJ.</div>`;
    session.combatants.forEach((c, i) => {
      const isActive = session.combat.active && i === session.combat.turnIndex;
      const row = document.createElement("div");
      row.className = "init-row" + (isActive ? " active" : "") + (c.defeated ? " defeated" : ""); /* v23 : défaite grisée */
      const mon = c.monsterId ? findMonster(c.monsterId) : null;
      const macros = mon && mon.attacks && mon.attacks.length
        ? `<div class="row mt" style="flex-wrap:wrap;gap:.3rem">${mon.attacks.map((atk, ai) => `<button class="small${/Recharge\s*\d+\s*[-–]\s*\d+/i.test(atk.name || "") && c.rechargeBlocked ? " ghost" : ""}" data-macro="${ai}" title="Jette l'attaque (${atk.damage || "sans dégâts"})${/Recharge\s*\d+\s*[-–]\s*\d+/i.test(atk.name || "") ? " — Recharge : un d6 est tiré après usage (≥5 = réutilisable)" : ""}">⚔️ ${esc(atk.name)}${atk.bonus ? " " + esc(atk.bonus) : ""}${/Recharge\s*\d+\s*[-–]\s*\d+/i.test(atk.name || "") && c.rechargeBlocked ? " ⏳" : ""}</button>`).join("")}</div>`
        : "";
      /* v23 — cible désignée */
      const targetSel = `<select data-target class="mini-sel" style="max-width:140px" title="v23 — cible désignée : les attaques sont jetées contre sa CA et les dégâts lui sont infligés automatiquement">
          <option value="">🎯 Sans cible</option>
          ${session.combatants.filter(x => x.id !== c.id).map(x => `<option value="${x.id}" ${c.targetId === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}
        </select>`;
      row.innerHTML = `
        <div class="init-badge">${c.initiative == null ? "—" : c.initiative}</div>
        ${listIconHTML(c, "👤")}
        <div class="grow">
          <div class="row-between"><strong>${esc(c.name)}</strong> ${c.defeated ? '<span class="badge red" title="Hors de combat (0 PV)">☠️ Défaite</span>' : ""}<label class="tiny muted">CA <input type="number" data-ac-input value="${c.ac}" min="0" max="30" style="width:52px" title="Classe d'armure (modifiable en direct)"></label></div>
          <div class="hpbar ${c.hp <= c.maxHp * .3 ? "low" : c.hp <= c.maxHp * .6 ? "mid" : ""}"><div style="width:${hpPercent(c.hp, c.maxHp)}%"></div></div>
          <div class="tiny muted">${c.hp}/${c.maxHp} PV${c.tempHp ? ` · 🛡️ ${c.tempHp} temp` : ""}${c.concentration ? ` · 🌀 ${esc(c.concentration)}` : ""} ${c.conditions.length ? "· " + c.conditions.map(x => `<span class="cond-chip">${esc(x)}</span>`).join(" ") : ""}${isActive && c.characterId ? moveBadge(c) : ""}</div>
          <div class="row tiny" style="gap:.3rem;flex-wrap:wrap;margin-top:.2rem">
            <span class="legendary-chip" title="v23 — actions légendaires (rechargées chaque round)">⭐ <b>${(c.legendary && c.legendary.used) || 0}</b>/${(c.legendary && c.legendary.max) || 3}</span>
            <button class="small icon" data-leg="1" title="+1 action légendaire">+</button>
            <button class="small icon" data-leg="-1" title="−1 action légendaire">−</button>
          </div>
          ${macros}
        </div>
        <div class="row">
          <button class="small icon" data-up="1" title="Monter dans l'ordre des tours" ${i === 0 ? "disabled" : ""}>▲</button>
          <button class="small icon" data-down="1" title="Descendre dans l'ordre des tours" ${i === session.combatants.length - 1 ? "disabled" : ""}>▼</button>
          <button class="small icon" data-dmg="-1" title="-1 PV">−1</button>
          <button class="small icon" data-dmg="-5" title="-5 PV">−5</button>
          <input type="number" placeholder="±PV" data-hp-input style="width:64px">
          ${targetSel}
          <button class="small icon" data-conc="1" title="v23 — concentration (sort maintenu) : les dégâts déclenchent une sauvegarde CON automatique">🌀</button>
          <button class="small icon" data-temphp="1" title="v23 — PV temporaires (absorbent les dégâts en premier, expirent au repos long)">🛡️</button>
          <button class="small icon" data-delay="1" title="v23 — retarder : repousse ce combattant à la fin de l'ordre">⏳</button>
          <button class="small icon" data-cond="1" title="Conditions">🏷️</button>
          <button class="small icon danger" data-del="1" title="Retirer">✕</button>
        </div>
      `;
      const applyHp = delta => {
        if (delta < 0) applyCombatDamage(c, -delta, {}); /* v23 : PV temp + concentration + défaite */
        else {
          c.hp = Math.max(0, Math.min(c.maxHp, c.hp + delta));
          if (c.hp > 0) c.defeated = false;
        }
        commit(); renderInitList(listEl);
      };
      row.querySelectorAll("[data-macro]").forEach(b => b.addEventListener("click", () => {
        const m2 = findMonster(c.monsterId);
        if (!m2) return;
        const atk = m2.attacks[+b.dataset.macro];
        if (!atk) return;
        const rm = /Recharge\s*(\d+)\s*[-–]\s*(\d+)/i.exec(atk.name || "");
        if (rm && c.rechargeBlocked) { toast(`⏳ ${atk.name} : recharge non réussie — réutilisable au prochain round`, "error"); return; }
        macroAttack(c, m2, atk);
        /* v23 — Recharge : après usage, un d6 décide si l'attaque revient */
        if (rm) {
          const thr = +rm[1];
          const r6 = Dice.rollDie(6);
          if (r6 >= thr) { c.rechargeBlocked = false; chron("♻️", `${atk.name} : recharge réussie (${r6} ≥ ${thr}) — réutilisable au prochain round`); }
          else { c.rechargeBlocked = true; chron("♻️", `${atk.name} : recharge manquée (${r6} < ${thr}) — indisponible ce round`); }
        }
        commit(); renderInitList(listEl); /* v23 : rafraîchir le tracker après dégâts/recharge */
      }));
      /* v23 — cible désignée */
      const targetInput = row.querySelector("[data-target]");
      targetInput.value = c.targetId || "";
      targetInput.addEventListener("change", () => { c.targetId = targetInput.value || null; commit(); });
      /* v23 — concentration */
      row.querySelector("[data-conc]").addEventListener("click", () => {
        openModal(`Concentration — ${esc(c.name)}`, `
          <div class="field"><label>Sort maintenu (videz pour arrêter)</label><input id="conc-name" value="${esc(c.concentration || "")}" placeholder="Ex : Poigne gluante"></div>
          <div class="tiny muted mt">Tant qu'il concentre, chaque dégât subi déclenche une sauvegarde CON (DD max(10 ; dégâts/2)). Un échec interrompt le sort.</div>
        `, modal => {
          const ok = document.createElement("button");
          ok.className = "primary"; ok.textContent = "OK";
          ok.addEventListener("click", () => {
            const v = modal.querySelector("#conc-name").value.trim();
            c.concentration = v || null;
            if (v) chron("🌀", `${c.name} concentre « ${v} »`);
            commit(); modal.closest(".modal-backdrop").remove(); renderInitList(listEl);
          });
          modal.querySelector(".modal-actions").prepend(ok);
        });
      });
      /* v23 — PV temporaires */
      row.querySelector("[data-temphp]").addEventListener("click", () => {
        openModal(`PV temporaires — ${esc(c.name)}`, `
          <div class="field"><label>Montant (0 pour retirer)</label><input id="temp-hp" type="number" min="0" max="99" value="${c.tempHp || 0}"></div>
          <div class="tiny muted mt">Ils absorbent les dégâts en premier et disparaissent au repos long. En jeu, on ne les cumule pas : le nouveau montant remplace l'ancien.</div>
        `, modal => {
          const ok = document.createElement("button");
          ok.className = "primary"; ok.textContent = "OK";
          ok.addEventListener("click", () => {
            c.tempHp = Math.max(0, +modal.querySelector("#temp-hp").value || 0);
            if (c.tempHp) chron("🛡️", `${c.name} gagne ${c.tempHp} PV temporaires`);
            commit(); modal.closest(".modal-backdrop").remove(); renderInitList(listEl);
          });
          modal.querySelector(".modal-actions").prepend(ok);
        });
      });
      /* v23 — retarder son tour */
      row.querySelector("[data-delay]").addEventListener("click", () => {
        if (!session.combat.active) { toast("Le combat n'est pas actif", "error"); return; }
        if (!isActive) { toast("Ce n'est pas son tour — utilisez ▲/▼ pour réordonner", "error"); return; }
        const idx = session.combatants.indexOf(c);
        session.combatants.splice(idx, 1);
        session.combatants.push(c);
        if (session.combat.turnIndex >= session.combatants.length) session.combat.turnIndex = 0;
        chron("⏳", `${c.name} retarde son tour et agira en fin d'ordre`);
        toast(`⏳ ${c.name} retarde son tour`);
        commit(); renderInitList(listEl);
      });
      /* v23 — actions légendaires */
      row.querySelectorAll("[data-leg]").forEach(b => b.addEventListener("click", () => {
        c.legendary = c.legendary || { used: 0, max: 3 };
        const dir = +b.dataset.leg;
        c.legendary.used = Math.max(0, Math.min(c.legendary.max, c.legendary.used + dir));
        if (dir < 0) chron("⭐", `${c.name} dépense 1 action légendaire (${c.legendary.used}/${c.legendary.max})`);
        commit(); renderInitList(listEl);
      }));
      row.querySelectorAll("[data-dmg]").forEach(b => b.addEventListener("click", () => applyHp(+b.dataset.dmg)));
      row.querySelector("[data-ac-input]").addEventListener("change", e => {
        c.ac = Math.max(0, Math.min(40, +e.target.value || 0));
        if (c.sourceTokenId) { const tk = session.tokens.find(t => t.id === c.sourceTokenId); if (tk) tk.ac = c.ac; }
        commit();
      });
      row.querySelector("[data-hp-input]").addEventListener("change", e => {
        const v = +e.target.value;
        if (v) applyHp(-v);
      });
      row.querySelector("[data-cond]").addEventListener("click", () => {
        openModal(`Conditions — ${esc(c.name)}`, `
          <div class="grid-3">
            ${CONDITIONS.map(cond => `<label class="row">
              <input type="checkbox" value="${cond}" ${c.conditions.includes(cond) ? "checked" : ""}> <span>${cond}</span>
            </label>`).join("")}
          </div>`, (modal) => {
          const ok = document.createElement("button");
          ok.className = "primary"; ok.textContent = "OK";
          ok.addEventListener("click", () => {
            c.conditions = [...modal.querySelectorAll("input:checked")].map(x => x.value);
            commit(); modal.closest(".modal-backdrop").remove(); renderInitList(listEl);
          });
          modal.querySelector(".modal-actions").prepend(ok);
        });
      });
      row.querySelector("[data-del]").addEventListener("click", () => {
        session.combatants.splice(i, 1);
        if (session.combat.turnIndex >= session.combatants.length) session.combat.turnIndex = 0;
        commit(); renderInitList(listEl);
      });
      const reorder = dir => {
        const j = i + dir;
        if (j < 0 || j >= session.combatants.length) return;
        [session.combatants[i], session.combatants[j]] = [session.combatants[j], session.combatants[i]];
        if (session.combat.active) {
          if (session.combat.turnIndex === i) session.combat.turnIndex = j;
          else if (session.combat.turnIndex === j) session.combat.turnIndex = i;
        }
        commit(); renderInitList(listEl);
      };
      row.querySelector("[data-up]").addEventListener("click", () => reorder(-1));
      row.querySelector("[data-down]").addEventListener("click", () => reorder(1));
      listEl.appendChild(row);
    });
    /* v23 — jeton du combattant actif surligné sur la carte */
    highlightActiveTurn();
  }

  /* ================= ONGLET PERSONNAGES ================= */

  function renderPlayersTab(content) {
    content.innerHTML = `
      <div class="panel">
        <div class="panel-title">
          <h3>👥 Personnages de la campagne</h3>
          <div class="row">
            <button class="small" id="btn-import-pc" title="Importe un JSON exporté de D&D Beyond, AideDND…">⬆️ Importer JSON</button>
            <button class="small" id="btn-export-all" title="Télécharge toutes les campagnes et comptes (.json)">💾 Tout exporter</button>
            <button class="small" id="btn-restore-all" title="Restaure une sauvegarde .json (remplace tout)">♻️ Restaurer</button>
            <input type="file" id="restore-file" accept=".json" hidden>
            <button class="small primary" id="btn-add-pc">+ Créer un personnage</button>
          </div>
        </div>
        <div id="pc-list"></div>
        <div class="muted tiny mt">Les joueurs peuvent créer et gérer leurs fiches depuis le <a href="#/player/${session.id}">mode Joueur</a>. Les PV sont synchronisés avec le tracker de combat.</div>
      </div>
      <div class="panel mt">
        <div class="panel-title">
          <h3>🏪 PNJ & commerçants</h3>
          <button class="small primary" id="btn-add-npc">+ Nouveau PNJ</button>
        </div>
        <div id="npc-list"></div>
      </div>
      <div class="panel mt">
        <div class="panel-title"><h3>🗒️ Notes du groupe</h3></div>
        <div class="muted tiny" style="margin-bottom:.5rem">Écrites par les joueurs depuis l'onglet Table — journal partagé de la campagne.</div>
        <div id="party-notes"></div>
      </div>
    `;
    const pnEl = content.querySelector("#party-notes");
    const pnotes = (session.partyNotes || []).slice();
    pnEl.innerHTML = pnotes.length ? "" : `<div class="empty">Aucune note du groupe pour l'instant.</div>`;
    pnotes.forEach(n => {
      const d = document.createElement("div");
      d.className = "list-item";
      d.innerHTML = `<div class="grow"><strong>${esc(n.who || "?")}</strong><div style="white-space:pre-wrap">${esc(n.text || "")}</div></div><span class="tiny muted">${new Date(n.t).toLocaleString("fr-FR")}</span>`;
      pnEl.appendChild(d);
    });
    content.querySelector("#btn-export-all").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(Store.exportAll(), null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "griffes-sortileges-sauvegarde.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast("💾 Sauvegarde complète téléchargée");
    });
    const restoreInput = content.querySelector("#restore-file");
    content.querySelector("#btn-restore-all").addEventListener("click", () => restoreInput.click());
    restoreInput.addEventListener("change", () => {
      const f = restoreInput.files[0];
      if (!f) return;
      if (!confirm("Remplacer TOUTES les campagnes par cette sauvegarde ?")) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          if (Store.importAll(JSON.parse(r.result))) { toast("♻️ Sauvegarde restaur\u00e9e".replace("\\u00e9", "\u00e9")); renderPlayersTab(content); }
          else toast("Fichier invalide", "error");
        } catch (e) { toast("Fichier invalide", "error"); }
      };
      r.readAsText(f);
    });
    const list = content.querySelector("#pc-list");
    list.innerHTML = session.characters.length ? "" : `<div class="empty">Aucun personnage pour l'instant.</div>`;
    session.characters.forEach(pc => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        ${listIconHTML(pc, "🧝")}
        <div class="grow">
          <strong>${esc(pc.name)}</strong>
          <div class="tiny muted">${esc(pc.race || "?")} ${esc(pc.className || "?")} niv. ${pc.level || 1} · CA ${pc.ac}</div>
        </div>
        <span class="badge ${pc.hpCurrent <= pc.hpMax * .3 ? "red" : "green"}">${pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax}/${pc.hpMax} PV</span>
        <button class="small" data-edit="1">✏️</button>
        <button class="small" data-place="1">🗺️ Placer</button>
      `;
      item.querySelector("[data-edit]").addEventListener("click", () => {
        Player.openSheetEditor(pc, () => { commit(); renderPlayersTab(content); });
      });
      item.querySelector("[data-place]").addEventListener("click", () => {
        setPending(pcToPending(pc));
        tab = "map"; render();
      });
      list.appendChild(item);
    });
    content.querySelector("#btn-add-pc").addEventListener("click", () => {
      Player.openCharacterWizard(pc => {
        session.characters.push(pc);
        chron("🧝", `${pc.name} rejoint la campagne`);
        commit();
        renderPlayersTab(content);
        toast("Personnage créé ! Placez son jeton depuis l'onglet Cartes.");
      });
    });
    content.querySelector("#btn-import-pc").addEventListener("click", () => {
      Player.openImportCharacterModal(pc => {
        session.characters.push(pc);
        chron("🧝", `${pc.name} rejoint la campagne (import JSON)`);
        commit();
        renderPlayersTab(content);
        toast(`${pc.name} importé !`);
      });
    });
    content.querySelector("#btn-add-npc").addEventListener("click", () => openNpcModal(content, null));
    renderNpcList(content.querySelector("#npc-list"), content);
  }

  /* ===== v9 — PNJ & commerçants ===== */
  function openNpcModal(content, npc) {
    const isEdit = !!npc;
    openModal(isEdit ? `PNJ — ${esc(npc.name)}` : "Nouveau PNJ", `
      <div class="grid-2">
        <div class="field"><label>Nom</label><input id="npc-name" value="${isEdit ? esc(npc.name) : "Marchand"}"></div>
        <div class="field" style="grid-column:1/-1"><label>Icône</label>${iconPickerHTML("npc-icon", isEdit ? (npc.icon || "🧑") : "🧑")}</div>
      </div>
      <div class="field"><label>Pièces d'or en caisse</label><input id="npc-gold" type="number" value="${isEdit ? (npc.gold || 0) : 50}" min="0"></div>
      <div class="field"><label>Inventaire — une ligne par objet : <kbd>Nom | prix PO</kbd> (prix optionnel)</label>
        <textarea id="npc-items" rows="4" placeholder="Potion de soin | 50\nCorde de chanvre (15 m) | 2\nClé rouillée">${isEdit ? esc((npc.items || []).map(it => it.price != null ? `${it.name} | ${it.price}` : it.name).join("\n")) : ""}</textarea></div>
      <div class="field"><label>Notes (habitude, humeur, rumeurs…)</label><textarea id="npc-notes" rows="2">${isEdit ? esc(npc.notes || "") : ""}</textarea></div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = isEdit ? "Enregistrer" : "Créer";
      ok.addEventListener("click", () => {
        const items = modal.querySelector("#npc-items").value.split("\n").map(l => l.trim()).filter(Boolean).map(l => {
          const parts = l.split("|").map(s => s.trim());
          const price = parts.length > 1 && /^\d+([.,]\d+)?$/.test(parts[1]) ? parseFloat(parts[1].replace(",", ".")) : null;
          return { name: parts[0], price };
        });
        const data = {
          name: modal.querySelector("#npc-name").value.trim() || "PNJ",
          icon: modal.querySelector("#npc-icon").value.trim() || "🧑",
          gold: Math.max(0, +modal.querySelector("#npc-gold").value || 0),
          items, notes: modal.querySelector("#npc-notes").value.trim(),
        };
        if (isEdit) Object.assign(npc, data);
        else {
          session.npcs = session.npcs || [];
          session.npcs.push(Object.assign({ id: Store.uid("npc") }, data));
        }
        commit(); modal.closest(".modal-backdrop").remove(); renderPlayersTab(content);
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  function renderNpcList(listEl, content) {
    const npcs = session.npcs || [];
    listEl.innerHTML = npcs.length ? "" : `<div class="empty">Aucun PNJ. Créez un marchand, un aubergiste, un informateur…</div>`;
    npcs.forEach(npc => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        ${listIconHTML(npc, "🧑")}
        <div class="grow">
          <strong>${esc(npc.name)}</strong>
          <div class="tiny muted">💰 ${npc.gold || 0} PO · ${npc.items.length} objet${npc.items.length > 1 ? "s" : ""}${npc.notes ? " · " + esc(npc.notes) : ""}</div>
          <div class="tiny mt">${npc.items.map(it => `<span class="cond-chip">${esc(it.name)}${it.price != null ? " · " + it.price + " PO" : ""}</span>`).join(" ")}</div>
        </div>
        <button class="small" data-give="1" ${npc.items.length && session.characters.length ? "" : "disabled"} title="Offrir ou vendre un objet à un personnage">🎁 Donner</button>
        <button class="small" data-edit="1">✏️</button>
        <button class="small icon danger" data-del="1" title="Supprimer">✕</button>
      `;
      item.querySelector("[data-edit]").addEventListener("click", () => openNpcModal(content, npc));
      item.querySelector("[data-del]").addEventListener("click", () => {
        session.npcs = npcs.filter(x => x.id !== npc.id);
        commit(); renderNpcList(listEl, content);
      });
      item.querySelector("[data-give]").addEventListener("click", () => {
        openModal(`Donner un objet — ${esc(npc.name)}`, `
          <div class="field"><label>Objet</label><select id="give-item">${npc.items.map((it, ii) => `<option value="${ii}">${esc(it.name)}${it.price != null ? " (" + it.price + " PO)" : ""}</option>`).join("")}</select></div>
          <div class="field"><label>Destinataire</label><select id="give-pc">${session.characters.map(pc => `<option value="${pc.id}">${esc(iconGlyph(pc.icon, "🧙"))} ${esc(pc.name)}</option>`).join("")}</select></div>
        `, (modal) => {
          const ok = document.createElement("button");
          ok.className = "primary"; ok.textContent = "Donner";
          ok.addEventListener("click", () => {
            const pc = session.characters.find(p => p.id === modal.querySelector("#give-pc").value);
            const it = npc.items[+modal.querySelector("#give-item").value];
            if (pc && it) {
              pc.equipment = pc.equipment || [];
              pc.equipment.push(it.name);
              chron("✨", `${pc.name} reçoit « ${it.name} » de ${npc.name}.`);
              if (window.Sound) Sound.coin();
              commit(); toast(`« ${it.name} » donné à ${pc.name}`);
            }
            modal.closest(".modal-backdrop").remove();
          });
          modal.querySelector(".modal-actions").prepend(ok);
        });
      });
      listEl.appendChild(item);
    });
  }

  /* ================= ONGLET DÉS & NOTES ================= */

  function renderDiceTab(content) {
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <h3>🎲 Plateau de dés</h3>
          <div class="dice-tray">
            ${[4, 6, 8, 10, 12, 20, 100].map(s => `<button class="die-btn" data-die="1d${s}">d${s}</button>`).join("")}
          </div>
          <div class="row mt">
            <input id="dice-notation" placeholder="Notation : ex 2d6+3" style="flex:1">
            <button class="primary" id="dice-roll">Lancer</button>
          </div>
          <div class="row mt">
            <span class="muted tiny">d20 :</span>
            <button class="small" data-d20="normal">Normal</button>
            <button class="small" data-d20="avantage">Avantage</button>
            <button class="small" data-d20="desavantage">Désavantage</button>
          </div>
          <h3 class="mt">📜 Journal des dés (partagé)</h3>
          <div id="dm-roll-log" class="roll-log scroll-y" style="max-height:260px"></div>
          <div class="card mt" id="dc-panel">
            <div class="row-between"><strong>📣 Appel aux dés</strong><span class="tiny muted">toute la table lance en même temps</span></div>
            <div class="row mt" style="flex-wrap:wrap;gap:6px">
              <select id="dc-type" class="small">
                <option value="save">Sauvegarde</option>
                <option value="skill">Compétence</option>
                <option value="initiative">Initiative</option>
                <option value="d20">d20 brut</option>
              </select>
              <select id="dc-ability" class="small">${ABILITIES.map(a => `<option value="${a.key}">${a.name}</option>`).join("")}</select>
              <select id="dc-skill" class="small" style="display:none">${SKILLS.map(s => `<option>${s.name}</option>`).join("")}</select>
              <input id="dc-dd" type="number" min="1" max="30" placeholder="DD (optionnel)" style="width:120px" title="Difficulté — laissez vide pour un jet sans DD">
              <select id="dc-mode" class="small">
                <option value="normal">Normal</option>
                <option value="avantage">Avantage</option>
                <option value="desavantage">Désavantage</option>
              </select>
            </div>
            <div class="row mt">
              <button class="small primary" id="dc-start">📣 Lancer l'appel</button>
              <button class="small" id="dc-close">Clore l'appel</button>
            </div>
            <div id="dc-results" class="mt"></div>
          </div>
          <h3 class="mt">📊 Statistiques de la table</h3>
          <div id="dice-stats" class="mt"></div>
          <h3 class="mt">🗒️ Statistiques de campagne</h3>
          <div id="camp-stats" class="mt"></div>
        </div>
        <div class="panel">
          <h3>📅 Calendrier de campagne</h3>
          <div class="row" style="flex-wrap:wrap">
            <span class="badge gold" id="time-badge"></span>
            <button class="small" id="time-plus1" title="Avance le temps de 1 heure">⏱️ +1 h</button>
            <button class="small" id="time-short" title="Repos court : 1 heure">☕ Repos court</button>
            <button class="small" id="time-long" title="Repos long : 8 heures, soigne tous les PJ">🌙 Repos long</button>
          </div>
          <h3 class="mt">🎲 Générateurs du MJ</h3>
          <div class="row" style="flex-wrap:wrap;gap:.35rem">
            <button class="small" id="gen-pnj" title="Nom, surnom et trait d'un PNJ">👤 PNJ</button>
            <button class="small" id="gen-rumeur" title="Rumeur de taverne">💬 Rumeur</button>
            <button class="small" id="gen-complication" title="Complication de scène">⚠️ Complication</button>
            <button class="small" id="gen-objet" title="Objet intrigant">💍 Objet</button>
            <button class="small" id="gen-tresor" title="Trésor adapté au niveau du groupe (tables DMG)">💰 Trésor</button>
            <button class="small" id="gen-grimoire" title="Bibliothèque SRD complète">📖 Grimoire</button>
          </div>
          <div id="gen-output" class="mt" style="min-height:2.2rem"></div>
          <h3 class="mt">📝 Notes de session</h3>
          <textarea id="dm-notes" rows="10" placeholder="Scène en cours, PNJ rencontrés, trésors distribués, quêtes…">${esc(session.notes)}</textarea>
          <div class="muted tiny mt">Sauvegarde automatique.</div>
          <h3 class="mt">💬 Chat de table</h3>
          <div id="dm-chat" class="chat-log scroll-y"></div>
          <div class="row mt">
            <input id="dm-chat-input" placeholder="Message aux joueurs…" style="flex:1" maxlength="500">
            <button class="small primary" id="dm-chat-send">Envoyer</button>
          </div>
        </div>
      </div>
    `;
    const timeBadge = content.querySelector("#time-badge");
    const renderTime = () => {
      const t = session.time || { day: 1, hour: 8 };
      timeBadge.textContent = `Jour ${t.day} · ${t.hour}h00 — ${phaseLabel(t.hour)}`;
    };
    renderTime();
    content.querySelector("#time-plus1").addEventListener("click", () => { advanceTime(1); renderTime(); });
    content.querySelector("#time-short").addEventListener("click", () => { advanceTime(1); renderTime(); chron("☕", "Repos court — Jour " + session.time.day + ", " + session.time.hour + "h00."); toast("Repos court (+1 h)"); });
    content.querySelector("#time-long").addEventListener("click", () => { advanceTime(8, true); renderTime(); toast("Repos long : tous les PJ récupèrent leurs PV (+8 h)"); });

    bindDiceUI(content, "MJ");
    bindDiceCall(content);
    bindGenerators(content);
    const notesEl = content.querySelector("#dm-notes");
    notesEl.addEventListener("input", () => { session.notes = notesEl.value; commit(); });
    renderDiceStats(content.querySelector("#dice-stats"));
    renderCampaignStats(content.querySelector("#camp-stats"));
    bindChatUI(content.querySelector("#dm-chat"), content.querySelector("#dm-chat-input"), content.querySelector("#dm-chat-send"), "MJ");
  }

  /* ===== v18 — Générateur de donjon & statistiques de campagne ===== */

  function rngFactory(seed) {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function genDungeonMap(name, groupLevel, floors, floorIdx, rng) {
    const cols = 44, rows = 32;
    const map = Store.createMapObject(name, cols, rows);
    map.theme = "donjon";
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) map.terrain[MapView.cellKey(x, y)] = "wall";
    const rooms = [];
    for (let i = 0; i < 60 && rooms.length < 6 + Math.floor(rng() * 3); i++) {
      const w = 4 + Math.floor(rng() * 5), h = 3 + Math.floor(rng() * 4);
      const x = 2 + Math.floor(rng() * (cols - w - 4)), y = 2 + Math.floor(rng() * (rows - h - 4));
      if (rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
      rooms.push({ x, y, w, h });
    }
    const carve = (x, y) => { delete map.terrain[MapView.cellKey(x, y)]; };
    rooms.forEach(r => { for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) carve(xx, yy); });
    /* Couloirs en L (2 cases de large) entre salles consécutives */
    const corridorCells = [];
    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1], b = rooms[i];
      const ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2);
      const bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) { carve(x, ay); corridorCells.push([x, ay]); }
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) { carve(bx, y); corridorCells.push([bx, y]); }
    }
    /* Portes : quelques cellules de couloir deviennent des portes (ouvrables) */
    corridorCells.forEach(([x, y]) => {
      if (rng() < 0.12) map.terrain[MapView.cellKey(x, y)] = "door";
    });
    /* Monstres et trésors */
    const pool = PRESET_MONSTERS.filter(mon => crNum(mon.cr) <= groupLevel + 1);
    let monsters = 0, treasures = 0;
    rooms.forEach((r, idx) => {
      if (idx === 0) return; /* salle d'arrivée sûre */
      const n = rng() < 0.65 ? 1 + Math.floor(rng() * 2) : 0;
      for (let i = 0; i < n && pool.length; i++) {
        const mon = pool[Math.floor(rng() * pool.length)];
        const x = r.x + Math.floor(rng() * r.w), y = r.y + Math.floor(rng() * r.h);
        session.tokens.push({
          id: Store.uid("tok"), mapId: map.id, x, y,
          name: mon.name, kind: "monster", hp: mon.hp, maxHp: mon.hp, ac: mon.ac,
          icon: mon.icon, color: mon.color, size: mon.size === "G" ? 2 : 1, hidden: false,
          monsterId: mon.id, characterId: null, conditions: [], showHp: false, prop: false, loot: null,
        });
        monsters++;
      }
      if (rng() < 0.4) {
        const x = r.x + Math.floor(rng() * r.w), y = r.y + Math.floor(rng() * r.h);
        session.tokens.push({
          id: Store.uid("tok"), mapId: map.id, x, y,
          name: "Coffre au trésor", kind: "prop", hp: 1, maxHp: 1, ac: 99,
          icon: "💰", color: "#c9a227", size: 1, hidden: false,
          monsterId: null, characterId: null, conditions: [], showHp: false, prop: true,
          loot: "Po : " + (groupLevel * 25 + Math.floor(rng() * 50)) + " · objet magique mineur possible",
        });
        treasures++;
      }
    });
    /* Escaliers vers l'étage suivant */
    if (floorIdx < floors - 1 && rooms.length) {
      const r = rooms[rooms.length - 1];
      map.terrain[MapView.cellKey(r.x, r.y)] = "escaliers";
    }
    return { map, monsters, treasures };
  }

  function openDungeonModal(content) {
    openModal("🏰 Générateur de donjon", `
      <div class="grid-2">
        <div class="field"><label>Nombre d'étages (1-3)</label><input id="dg-floors" type="number" min="1" max="3" value="1"></div>
        <div class="field"><label>Niveau du groupe (1-20)</label><input id="dg-lvl" type="number" min="1" max="20" value="3"></div>
      </div>
      <p class="tiny muted mt">Génère des salles, couloirs, portes, des créatures adaptées au niveau du groupe (bestiaire SRD) et des coffres au trésor. La carte active devient l'étage 1 — les PJ devront être replacés si besoin.</p>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "🏰 Générer";
      ok.addEventListener("click", () => {
        const floors = Math.max(1, Math.min(3, +modal.querySelector("#dg-floors").value || 1));
        const lvl = Math.max(1, Math.min(20, +modal.querySelector("#dg-lvl").value || 3));
        const rng = rngFactory((Date.now() ^ (Math.random() * 4294967296)) >>> 0);
        let mons = 0, tres = 0;
        const firstNew = session.maps.length;
        for (let i = 0; i < floors; i++) {
          const res = genDungeonMap(`Donjon — Étage ${i + 1}`, lvl, floors, i, rng);
          session.maps.push(res.map);
          mons += res.monsters; tres += res.treasures;
        }
        session.activeMapId = session.maps[firstNew].id;
        chron("🏰", `Donjon généré : ${floors} étage(s), ${mons} créature(s), ${tres} coffre(s) (niveau ${lvl})`);
        toast(`🏰 Donjon prêt : ${floors} étage(s), ${mons} monstres, ${tres} coffres`);
        if (window.Sound) { try { Sound.horn(); } catch (e) {} }
        commit();
        modal.closest(".modal-backdrop").remove();
        renderMapTab(content);
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  function renderCampaignStats(el) {
    if (!el) return;
    const log = session.diceLog || [];
    const byWho = {};
    log.forEach(e => {
      const w = byWho[e.who] = byWho[e.who] || { n: 0, crit: 0, fail: 0 };
      w.n++; if (e.crit) w.crit++; if (e.fail) w.fail++;
    });
    const total = log.length;
    const crits = log.filter(e => e.crit).length;
    const fails = log.filter(e => e.fail).length;
    const chr = session.chronicle || [];
    const deaths = chr.filter(c => /MORT|est mort/.test(c.text)).length;
    const rests = chr.filter(c => /Repos long|Repos court/.test(c.text)).length;
    const xpGrants = chr.filter(c => /XP/.test(c.text)).length;
    const dungeons = chr.filter(c => /Donjon généré/.test(c.text)).length;
    const calls = chr.filter(c => /Appel aux dés/.test(c.text)).length;
    el.innerHTML = `
      <div class="grid-3">
        <div class="card"><div class="tiny muted">🎲 Jets de dés</div><strong>${total}</strong> <span class="tiny muted">· ⭐ ${crits} crit · 💀 ${fails} éch. crit</span></div>
        <div class="card"><div class="tiny muted">☠️ Morts / 🛏️ Repos</div><strong>${deaths}</strong> <span class="tiny muted">· ${rests} repos</span></div>
        <div class="card"><div class="tiny muted">🏅 XP · 🏰 Donjons · 📣 Appels</div><strong>${xpGrants}</strong> <span class="tiny muted">· ${dungeons} · ${calls}</span></div>
      </div>
      ${Object.keys(byWho).length
        ? `<div class="mt">${Object.entries(byWho).sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([who, w]) => `
            <div class="stats-row"><strong>${esc(who)}</strong>
              <div class="grow tiny muted">${w.n} jets · ${Math.round(100 * w.crit / Math.max(1, w.n))}% critiques</div>
              ${w.crit ? `<span class="badge gold">⭐ ${w.crit}</span>` : ""}
              ${w.fail ? `<span class="badge">💀 ${w.fail}</span>` : ""}</div>`).join("")}</div>`
        : `<div class="tiny muted mt">Les lancers, morts, repos, XP et donjons alimentent ce tableau de bord.</div>`}
    `;
  }

  /* ===== v17 — Appels aux dés & personnages à terre ===== */

  function renderDiceCallPanel(content) {
    const box = content.querySelector("#dc-results");
    if (!box) return;
    const call = session.diceCall;
    if (!call || !call.open) {
      box.innerHTML = `<div class="tiny muted">Aucun appel en cours. Configurez le jet puis lancez l'appel : chaque joueur verra une bannière dorée sur sa fiche et lancera son propre d20. Les résultats remontent ici, compilés.</div>`;
      return;
    }
    const chars = session.characters || [];
    box.innerHTML = chars.length
      ? chars.map(pc => {
          const r = (call.results || {})[pc.name];
          let badge;
          if (!r) badge = `<span class="badge">⏳ en attente</span>`;
          else if (r.pass === true) badge = `<span class="badge green">✅ ${r.v} réussi</span>`;
          else if (r.pass === false) badge = `<span class="badge red">❌ ${r.v} raté</span>`;
          else badge = `<span class="badge">🎲 ${r.v}</span>`;
          if (r && r.crit) badge += ` <span class="badge gold">NAT 20</span>`;
          if (r && r.fail) badge += ` <span class="badge red">NAT 1</span>`;
          return `<div class="list-item"><div class="grow">${esc(pc.name)}</div>${badge}</div>`;
        }).join("")
      : `<div class="tiny muted">Aucun personnage dans la session.</div>`;
  }

  function bindDiceCall(content) {
    const typeSel = content.querySelector("#dc-type");
    if (!typeSel) return;
    const abSel = content.querySelector("#dc-ability");
    const skSel = content.querySelector("#dc-skill");
    const syncType = () => {
      abSel.style.display = typeSel.value === "save" ? "" : "none";
      skSel.style.display = typeSel.value === "skill" ? "" : "none";
    };
    syncType();
    typeSel.addEventListener("change", syncType);
    content.querySelector("#dc-start").addEventListener("click", () => {
      session.diceCall = {
        open: true, ts: Date.now(),
        type: typeSel.value,
        ability: abSel ? abSel.value : "dex",
        skill: skSel ? skSel.value : "",
        dd: +content.querySelector("#dc-dd").value || null,
        mode: content.querySelector("#dc-mode").value,
        results: {},
      };
      const lbl = GameRules.diceCallLabel(session.diceCall);
      chron("📣", `Appel aux dés du MJ : ${lbl}${session.diceCall.dd ? " (DD " + session.diceCall.dd + ")" : ""}${session.diceCall.mode !== "normal" ? " — " + session.diceCall.mode : ""}`);
      toast("📣 Appel lancé — les joueurs voient la bannière dorée");
      if (window.Sound) { try { Sound.horn(); } catch (e) {} }
      commit(); renderDiceCallPanel(content);
    });
    content.querySelector("#dc-close").addEventListener("click", () => {
      if (session.diceCall) {
        chron("📣", `Appel aux dés clos (${Object.keys(session.diceCall.results || {}).length} réponse(s) reçue(s))`);
      }
      session.diceCall = null;
      commit(); renderDiceTab(content);
    });
    renderDiceCallPanel(content);
  }

  function bindDownedStrip(content) {
    const downed = (session.characters || []).filter(pc => pc.dead || pc.hpCurrent <= 0);
    const old = content.querySelector("#downed-strip");
    if (old) old.remove();
    if (!downed.length) return;
    const initList = content.querySelector("#init-list");
    if (!initList) return;
    const strip = document.createElement("div");
    strip.className = "card mt";
    strip.id = "downed-strip";
    strip.innerHTML = `
      <div class="row-between"><strong>☠️ Personnages à terre</strong><span class="tiny muted">Médecine CD 10 pour stabiliser</span></div>
      ${downed.map(pc => {
        const d = pc.death || { s: 0, f: 0, stable: false };
        const status = pc.dead ? "☠️ Mort" : d.stable ? "🩹 Stable" : `🟢${d.s}/3 🔴${d.f}/3`;
        return `<div class="list-item" data-ds-id="${pc.id}">
          <div class="grow"><strong>${esc(pc.name)}</strong> <span class="tiny muted">${status}</span></div>
          ${!pc.dead && !d.stable ? `<button class="small" data-ds-med>🩹 Stabiliser</button>` : ""}
          <button class="small primary" data-ds-up>✨ Relever</button>
        </div>`;
      }).join("")}
    `;
    initList.parentNode.insertBefore(strip, initList.nextSibling);
    strip.querySelectorAll("[data-ds-id]").forEach(row => {
      const pc = downed.find(x => x.id === row.dataset.dsId);
      const med = row.querySelector("[data-ds-med]");
      if (med) med.addEventListener("click", () => {
        const r = Dice.d20("normal");
        const mod = Dice.abilityMod((pc.abilities || {}).sag);
        const total = r.kept + mod;
        const ok = total >= 10;
        if (ok) { pc.death = GameRules.healReset(); pc.death.stable = true; }
        else { pc.death = GameRules.damageAtZero(pc.death); if (pc.death.dead) pc.dead = true; }
        addRollLog("MJ", `Médecine sur ${pc.name} (CD 10${Dice.fmtMod(mod)})`, { total, detail: r.rolls.join(", ") }, r.kept === 20, r.kept === 1);
        chron("🩹", `${pc.name} : tentative de stabilisation → ${total} (${ok ? "stabilisé" : "échec"})`);
        toast(ok ? `🩹 ${pc.name} stabilisé (${total})` : `💀 Échec — ${pc.name} ${pc.dead ? "est mort" : "s'aggrave"}`, ok ? "" : "error");
        syncHpToCombatPC(pc);
        commit(); renderCombatTab(content);
      });
      const up = row.querySelector("[data-ds-up]");
      if (up) up.addEventListener("click", () => {
        pc.dead = false;
        pc.death = GameRules.healReset();
        pc.hpCurrent = Math.max(1, pc.hpCurrent);
        chron("✨", `${pc.name} est relevé d'urgence par le MJ (1 PV)`);
        toast(`✨ ${pc.name} est relevé (1 PV)`);
        syncHpToCombatPC(pc);
        commit(); renderCombatTab(content);
      });
    });
  }

  /* Le MJ soigne/relève : répercute les PV dans le combat si le PJ y est */
  function syncHpToCombatPC(pc) {
    try {
      const cbt = (session.combatants || []).find(c => c.characterId === pc.id);
      if (cbt) { cbt.hp = Math.max(0, pc.hpCurrent); cbt.dead = !!pc.dead; }
    } catch (e) {}
  }

  /* ===== v15 — Générateurs d'inspiration du MJ ===== */
  const GEN_PNJ_PRENOMS = ["Aldaric", "Berthe", "Cédric", "Dahlia", "Émeric", "Faustine", "Gauvain", "Hersende", "Ismaël", "Jehanne", "Kaelan", "Léone", "Maël", "Néra", "Osric", "Perrine", "Quentin", "Roxane", "Séverin", "Théa", "Ulf", "Vesna", "Wandrille", "Yvaine", "Zorahn"];
  const GEN_PNJ_SURNOMS = ["le Borgne", "des Sept Chênes", "la Ronde", "Griffenoir", "le Léger", "de la Basse-Cour", "Trois-Doigts", "la Pâle", "Brise-Bouclier", "l'Éveillé", "Main-d'Argent", "la Courtoise", "Cuistre", "Pieds-Nus", "la Silencieuse"];
  const GEN_PNJ_TRAITS = ["parle à voix basse et se retourne souvent", "compte obsessivement ses pièces", "répond par des devinettes", "sent bon le goudron et la mandragore", "tousse et cache une cicatrice au cou", "ne regarde jamais droit dans les yeux", "mange sans arrêt des noisettes", "a une bague trop grande à l'annulaire", "cite un proverbe différent à chaque phrase", "porte un chapeau détrempé qu'il refuse d'ôter", "a les manches cousues de fils de couleur", "siffle une même mélodie en boucle"];
  const GEN_RUMORS = ["Un château s'est mis à luire dans la lande, trois nuits par mois.", "Le vieux puits du village refuse l'eau : on y a jeté une clef d'or.", "Les loups ont fui la forêt — et ils couraient tous du même côté.", "Un nain achète, à prix d'or, tout ce qui provient des cryptes.", "La lune a un cratère en forme d'œil, et il s'est ouvert hier.", "On ne trouve plus de mouches dans le moulin depuis l'été dernier.", "Un troubadour cherche six musiciens pour une « dernière tournée ».", "Le baron a suspendu toutes les exécutions — sans jamais dire pourquoi.", "Des champignons lumineux poussent là où un camp s'est tenu.", "Un caravanier jure que sa boussole pointe vers un enfant perdu.", "La veuve du pharmacien vend des potions… qui fonctionnent vraiment.", "Deux familles se disputent un trésor qui n'existe peut-être pas.", "On dit que le pont-levis chante quand on y ment.", "Un corbeau suit le groupe depuis trois jours, toujours à gauche.", "L'auberge tient une chambre louée pour cent ans d'avance.", "Un fermier a trouvé des empreintes qui remontent vers le ciel."];
  const GEN_COMPLICATIONS = ["Le contact n'arrive pas — et la porte est gardée.", "Un rival du groupe a déjà franchi la porte.", "L'objet convoité est une contrefaçon posée en piège.", "Un allié exige une dette avant d'ouvrir la voie.", "La sortie s'est refermée : il faut une autre issue.", "Un garde a reconnu un visage et court en prévenir quelqu'un.", "La porte que le groupe ouvre réveille quelque chose de l'autre côté.", "Le guide change d'avis à mi-chemin.", "Un enfant suit le groupe en cachette.", "Le prix demandé a doublé depuis hier.", "Le ciel tourne à l'orage — et le rituel exige la nuit claire.", "Un mort a laissé un message qui accuse un compagnon."];
  const GEN_OBJECTS = ["Une clé de bronze sans serrure, tiède au toucher.", "Une boussole qui indique toujours le nord… du sud.", "Un carnet dont l'encre disparaît à la lumière du jour.", "Une bouteille scellée contenant une tempête miniature.", "Une pièce d'argent datée de l'an prochain.", "Un miroir de poche qui montre la pièce sans vous.", "Une plume qui écrit ce qu'elle entend.", "Un dé à six faces qui ne sort jamais le 1.", "Une lanterne qui brûle sous l'eau.", "Un gant droit en soie, brodé d'un nom effacé.", "Une clochette qui sonne quand un mensonge est prononcé à moins de 3 m.", "Une carte au trésor des rues d'une ville inconnue."];
  function genPick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function genOutput(content, icon, text) {
    const out = content.querySelector("#gen-output");
    if (!out) return;
    out.innerHTML = `<div class="list-item"><div class="grow"><strong>${icon} ${esc(text)}</strong></div>
      <button class="small ghost icon" id="gen-chron" title="Ajouter à la chronique">📜</button></div>`;
    const b = out.querySelector("#gen-chron");
    if (b) b.addEventListener("click", () => { chron(icon, text); toast("📜 Ajouté à la chronique"); });
  }
  function bindGenerators(content) {
    const defs = {
      "gen-pnj": () => ["👤", `${genPick(GEN_PNJ_PRENOMS)} ${genPick(GEN_PNJ_SURNOMS)} — ${genPick(GEN_PNJ_TRAITS)}.`],
      "gen-rumeur": () => ["💬", genPick(GEN_RUMORS)],
      "gen-complication": () => ["⚠️", genPick(GEN_COMPLICATIONS)],
      "gen-objet": () => ["💍", genPick(GEN_OBJECTS)],
      "gen-tresor": () => { const t = rollTreasure(partyLevel()); return ["💰", `Butin : ${t.coins} · ${t.items.join(" · ")}`]; },
    };
    Object.entries(defs).forEach(([id, fn]) => {
      const btn = content.querySelector("#" + id);
      if (btn) btn.addEventListener("click", () => genOutput(content, ...fn()));
    });
    const gr = content.querySelector("#gen-grimoire");
    if (gr) gr.addEventListener("click", () => { if (window.SpellLibrary) SpellLibrary.openGrimoire(); });
  }

  function renderDiceStats(el) {
    if (!el) return;
    const byWho = {};
    (session.diceLog || []).forEach(e => {
      const w = byWho[e.who] = byWho[e.who] || { n: 0, crit: 0, fail: 0 };
      w.n++;
      if (e.crit) w.crit++;
      if (e.fail) w.fail++;
    });
    const rows = Object.entries(byWho).sort((a, b) => b[1].n - a[1].n);
    el.innerHTML = rows.length ? "" : `<div class="tiny muted">Les lancers de dés alimenteront ces statistiques (300 derniers).</div>`;
    rows.forEach(([who, w]) => {
      const d = document.createElement("div");
      d.className = "stats-row";
      d.innerHTML = `<strong>${esc(who)}</strong>
        <div class="grow tiny muted">${w.n} lancer${w.n > 1 ? "s" : ""}</div>
        ${w.crit ? `<span class="badge gold">⭐ ${w.crit} crit.</span>` : ""}
        ${w.fail ? `<span class="badge">💀 ${w.fail} éch.</span>` : ""}`;
      el.appendChild(d);
    });
  }

  function renderChatLog(el) {
    if (!el) return;
    const msgs = session.chat || [];
    el.innerHTML = msgs.length ? "" : `<div class="tiny muted" style="padding:.4rem">Aucun message. Discutez ici — les joueurs voient la même conversation.</div>`;
    msgs.forEach(m => {
      const d = document.createElement("div");
      d.className = "chat-msg" + (m.who === "MJ" ? " mj" : "");
      d.innerHTML = `<div class="chat-who">${esc(m.who)}</div><div class="chat-text">${esc(m.text)}</div>`;
      el.appendChild(d);
    });
    el.scrollTop = el.scrollHeight;
  }

  function sendChat(who, text) {
    const v = (text || "").trim();
    if (!v) return;
    session.chat = session.chat || [];
    session.chat.push({ t: Date.now(), who, text: v });
    if (session.chat.length > 200) session.chat = session.chat.slice(-200);
    commit();
    renderChatLog(document.getElementById("dm-chat"));
  }

  function bindChatUI(logEl, input, btn, who) {
    if (!logEl || !input || !btn) return;
    renderChatLog(logEl);
    const send = () => { sendChat(who, input.value); input.value = ""; input.focus(); };
    btn.addEventListener("click", send);
    input.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  }

  function bindDiceUI(scope, who) {
    scope.querySelectorAll("[data-die]").forEach(b => b.addEventListener("click", () => {
      DM.doRoll(who, b.dataset.die);
    }));
    scope.querySelectorAll("[data-d20]").forEach(b => b.addEventListener("click", () => {
      const r = Dice.d20(b.dataset.d20);
      const crit = r.kept === 20, fail = r.kept === 1;
      if (window.Sound) {
        if (crit) Sound.crit(); else if (fail) Sound.fail(); else Sound.dice();
      }
      addRollLog(who, `d20 ${b.dataset.d20}${r.dropped != null ? ` (${r.rolls.join(" vs ")})` : ""}`, { total: r.kept, detail: r.rolls.join(", ") }, crit, fail);
      toast(`${b.dataset.d20} : ${r.kept}${crit ? " ⭐ CRITIQUE !" : fail ? " 💀 Échec critique !" : ""}`);
      rerenderRollLogs();
    }));
    const notation = scope.querySelector("#dice-notation");
    const btn = scope.querySelector("#dice-roll");
    if (btn) btn.addEventListener("click", () => DM.doRoll(who, notation.value));
    if (notation) notation.addEventListener("keydown", e => { if (e.key === "Enter") DM.doRoll(who, notation.value); });
    rerenderRollLogs();
  }

  function doRollInternal(who, notation) {
    if (!notation) return;
    const r = Dice.roll(notation);
    const crit = notation.includes("d20") && r.parts.some(p => p.kind === "dice" && p.sides === 20 && p.rolls.includes(20));
    const fail = notation.includes("d20") && r.parts.some(p => p.kind === "dice" && p.sides === 20 && p.rolls.includes(1));
    if (window.Sound) {
      if (crit) Sound.crit(); else if (fail) Sound.fail(); else Sound.dice();
    }
    addRollLog(who, notation, r, crit, fail);
    toast(`${notation} → ${r.total} ${r.detail}`);
    rerenderRollLogs();
  }

  function addRollLog(who, notation, r, crit, fail) {
    if (typeof window.showDice3D === "function") {
      try { window.showDice3D({ who, notation, total: r.total, crit: !!crit, fail: !!fail }); } catch (e) {}
    }
    /* v17 : côté joueur, le module DM n'est pas monté (session interne null).
       On adopte alors la session courante depuis l'URL (#/dm/<id> ou #/player/<id>)
       pour que le journal des dés partagé reste alimenté et synchronisé. */
    if (!session) {
      try {
        const hashParts = (location.hash || "").replace(/^#\//, "").split("/").filter(Boolean);
        const sid = hashParts[1];
        /* Store est une const lexicale (jamais exposée sur window) */
        if (sid && typeof Store !== "undefined") session = Store.getSession(sid);
      } catch (e) {}
      if (!session) return;
    }
    session.diceLog.unshift({
      who, notation, total: r.total, detail: r.detail,
      crit: !!crit, fail: !!fail,
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    });
    session.diceLog = session.diceLog.slice(0, 300);
    commit();
  }

  function rerenderRollLogs() {
    document.querySelectorAll(".roll-log").forEach(el => {
      el.innerHTML = session.diceLog.length ? "" : `<div class="empty">Aucun lancer</div>`;
      session.diceLog.slice(0, 25).forEach(entry => {
        const d = document.createElement("div");
        d.className = "roll-entry" + (entry.crit ? " crit" : entry.fail ? " fail" : "");
        d.innerHTML = `<span class="muted tiny">${entry.time} · ${esc(entry.who)}</span> <strong>${esc(entry.notation)}</strong> → <span class="roll-total">${entry.total}</span> <span class="muted tiny">${esc(entry.detail || "")}${entry.crit ? " ⭐" : entry.fail ? " 💀" : ""}</span>`;
        el.appendChild(d);
      });
    });
  }

  return {
    mount,
    doRoll: doRollInternal,
    addRollLog,
    checkZones,
    rerenderRollLogs,
    stopDmAudio,
  };
})();
