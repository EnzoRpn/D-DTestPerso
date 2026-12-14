/* ===== app.js — routeur + accueil ===== */
"use strict";

/* ===== v20 — Théâtre des dés : gros résultat animé + sons, lisible d'en face ===== */
window.showDice3D = function (roll) {
  try {
    const rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cls = roll.crit ? " crit" : roll.fail ? " fail" : "";
    const who = String(roll.who || "").replace(/</g, "&lt;");
    const nota = String(roll.notation || "").replace(/</g, "&lt;");
    /* sons : claquement de dés, puis fanfare / glas */
    try { if (window.Sound) { if (roll.crit) Sound.crit(); else if (roll.fail) Sound.fail(); else Sound.dice(); } } catch (e) {}
    let back = document.querySelector("#dice3d-backdrop");
    if (back) back.remove();
    back = document.createElement("div");
    back.id = "dice3d-backdrop";
    back.innerHTML = `
      <div class="dice3d-box${cls}" role="status" aria-label="${who ? who + " — " : ""}${nota} : ${roll.total}${roll.crit ? " critique" : roll.fail ? " échec critique" : ""}">
        ${who ? `<div class="dice3d-who">${who}</div>` : ""}
        <div class="dice3d-die${cls}">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <polygon points="50,3 95,27 95,73 50,97 5,73 5,27" />
          </svg>
          <span class="dice3d-face">20</span>
        </div>
        <div class="dice3d-total">${roll.total}</div>
        <div class="dice3d-nota">${nota}${roll.crit ? " ⭐ COUP CRITIQUE" : roll.fail ? " 💀 échec critique" : ""}</div>
      </div>`;
    document.body.appendChild(back);
    /* cadence des faces pendant le lancer, puis le vrai résultat */
    const face = back.querySelector(".dice3d-face");
    if (face && !rm) {
      const t0 = Date.now();
      const iv = setInterval(() => {
        const el = (t0 - Date.now()) / 1000;
        face.textContent = String(1 + Math.floor(Math.random() * 20));
        if (el >= 0.75) { clearInterval(iv); face.textContent = String(roll.total); }
      }, 70);
      setTimeout(() => { clearInterval(iv); face.textContent = String(roll.total); }, 800);
    } else if (face) face.textContent = String(roll.total);
    const remove = () => { if (back.parentNode) back.remove(); };
    back.addEventListener("click", remove);
    setTimeout(remove, rm ? 1200 : 2300);
  } catch (e) {}
};

(() => {
  /* PWA : service worker (cache hors-ligne des fichiers de l'appli) */
  try {
    if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
      let bannerShown = false;
      const showUpdateBanner = () => {
        if (bannerShown || document.querySelector(".update-banner")) return;
        bannerShown = true;
        const b = document.createElement("div");
        b.className = "update-banner";
        b.innerHTML = `🆕 Nouvelle version disponible ! `;
        const btn = document.createElement("button");
        btn.className = "small primary";
        btn.textContent = "Recharger";
        btn.addEventListener("click", () => location.reload());
        b.appendChild(btn);
        document.body.appendChild(b);
      };
      navigator.serviceWorker.addEventListener("message", e => {
        if (e.data && e.data.type === "sw-updated") showUpdateBanner();
      });
      navigator.serviceWorker.addEventListener("controllerchange", showUpdateBanner);
    }
  } catch (e) {}
  const app = () => document.getElementById("app");

  const versionEl = document.getElementById("app-version");
  if (versionEl) console.log("Griffes & Sortilèges " + versionEl.textContent + " — si ce log n'apparaît pas ou si le badge manque dans la barre du haut, vous êtes sur une ancienne copie (Ctrl+F5 ou re-cloner).");

  const helpBtn = document.getElementById("btn-help");
  if (helpBtn) helpBtn.addEventListener("click", openHelp);

  const muteBtn = document.getElementById("btn-mute");
  const ambVol = document.getElementById("amb-vol");
  if (ambVol && window.Sound) {
    ambVol.value = Math.round(Sound.getAmbienceVolume() * 100);
    ambVol.addEventListener("input", () => { try { Sound.setAmbienceVolume(ambVol.value / 100); } catch (e) {} });
  }
  if (muteBtn) {
    const updateMute = () => { muteBtn.textContent = (window.Sound && Sound.isMuted()) ? "🔇" : "🔊"; };
    updateMute();
    muteBtn.addEventListener("click", () => {
      if (!window.Sound) return;
      Sound.toggleMute();
      updateMute();
      toast(Sound.isMuted() ? "Sons coupés" : "Sons activés");
    });
  }

  function openHelp() {
    openModal("❓ Aide & raccourcis", `
      <div class="help-row"><span>Quitter un mode (placement, outil, ping…)</span><span><kbd>Échap</kbd></span></div>
      <div class="help-row"><span>Annuler la dernière retouche de carte</span><span><kbd>Ctrl</kbd> + <kbd>Z</kbd></span></div>
      <div class="help-row"><span>Effacer le terrain sous le curseur</span><span><kbd>Clic droit</kbd></span></div>
      <div class="help-row"><span>Peindre / déplacer au clic-glisser</span><span><kbd>Clic gauche</kbd></span></div>
      <div class="help-row"><span>Sélectionner plusieurs jetons (déplacement ou dégâts de groupe)</span><span>outil 🖐️ Select + rectangle</span></div>
      <div class="help-row"><span>Zone de sort (cercles, cône, ligne)</span><span>outil 🎯 Gabarit</span></div>
      <div class="help-row"><span>Mesurer une distance sur la carte</span><span>outil 📏 Mesure</span></div>
      <div class="help-row"><span>Sons (dés, critique, ambiance)</span><span>bouton 🔊 de la barre du haut</span></div>
      <div class="help-row"><span>Météo & heure de la carte</span><span>sélecteur 🌦️ au-dessus de la carte</span></div>
      <div class="help-row"><span>Obscurité & vision (murs/portes bloquent)</span><span>case 🕯️ Éclairage dynamique</span></div>
      <div class="help-row"><span>Chat, documents, musique, chronique</span><span>onglets 💬 📜 🎵 📖</span></div>
      <div class="help-row"><span>États bloquants automatiques</span><span>Entravé / Paralysé = déplacement impossible</span></div>
      <div class="help-row"><span>Rencontre aléatoire / trésor</span><span>boutons 🎲 et 💰 au-dessus de la carte</span></div>
      <div class="help-row"><span>Valider un champ / créer une campagne</span><span><kbd>Entrée</kbd></span></div>
      <p class="muted tiny mt">Vos données sont enregistrées automatiquement dans ce navigateur (localStorage), avec une sauvegarde de sécurité toutes les 12 heures (voir 💾 Sauvegardes sur l'accueil). Lancez <code>node server.js</code> pour jouer à plusieurs appareils en temps réel.</p>
    `);
  }

  function route() {
    const hash = location.hash || "#/";
    /* Ambiance : stoppée quand on change de vue (accueil, autre campagne, autre mode) */
    const parts0 = hash.replace(/^#\//, "").split("/").filter(Boolean);
    const ambKey = parts0[0] === "dm" && parts0[1] ? "dm:" + parts0[1]
      : parts0[0] === "player" && parts0[1] ? "pl:" + parts0[1]
      : "home";
    try { if (window.Sound) Sound.ambienceContext(ambKey); } catch (e) {}
    if (parts0[0] !== "player" && window.Player && Player.stopMusic) { try { Player.stopMusic(); } catch (e) {} }
    if (parts0[0] !== "dm" && window.DM && DM.stopDmAudio) { try { DM.stopDmAudio(); } catch (e) {} }
    const parts = hash.replace(/^#\//, "").split("/").filter(Boolean);
    const nav = document.getElementById("topnav");
    document.querySelectorAll(".modal-backdrop").forEach(m => m.remove());
    Auth.renderWidget();

    if (parts[0] === "dm" && parts[1]) {
      nav.innerHTML = `<a class="btn small ghost" href="#/">🏠 Accueil</a>`;
      DM.mount(app(), parts[1], parts[2]);
      const sess = Store.getSession(parts[1]);
      try { if (window.Scenes) Scenes.syncFrom(sess); } catch (e) {}
      if (sess && !parts[2]) showTitleCard(sess);
    } else if (parts[0] === "player" && parts[1]) {
      nav.innerHTML = `<a class="btn small ghost" href="#/">🏠 Accueil</a>`;
      Player.mount(app(), parts[1], { charId: parts[2], tab: parts[3] });
      const sess2 = Store.getSession(parts[1]);
      try { if (window.Scenes) Scenes.syncFrom(sess2); } catch (e) {}
      if (sess2 && !parts[2]) showTitleCard(sess2);
    } else {
      nav.innerHTML = "";
      document.getElementById("topbar-session").innerHTML = "";
      try { if (window.Scenes) Scenes.apply("off"); } catch (e) {}
      renderHome();
    }
  }

  function renderHome() {
    const sessions = Store.listSessions();
    app().innerHTML = `
      <div class="hero hero-banner">
        <div class="hero-content">
          <span class="hero-kicker">⚔️ Outil de table virtuel</span>
          <h1>Griffes &amp; Sortilèges</h1>
          <p class="subtitle">Créez et gérez vos sessions de Donjons &amp; Dragons : cartes tactiques, bestiaire, tracker d'initiative, fiches de personnage et lanceur de dés. Inspiré de Roll20 et AideDND.</p>
          <div class="row hero-cta">
            <button class="primary" id="hero-create">⚔️ Créer une campagne</button>
            <a class="btn" href="#campaigns">📜 Voir mes campagnes</a>
          </div>
          <div class="hero-chips">
            <span class="hero-chip">🗺️ Éditeur de cartes</span>
            <span class="hero-chip">🐉 Bestiaire SRD</span>
            <span class="hero-chip">🎲 Lanceur de dés</span>
            <span class="hero-chip">🌫️ Brouillard de guerre</span>
            <span class="hero-chip">📡 Pings MJ &amp; joueurs</span>
            <span class="hero-chip">🛡️ Armes &amp; armures SRD</span>
            <span class="hero-chip">👤 Comptes locaux</span>
          </div>
        </div>
      </div>
      <div class="mode-cards">
        <div class="card mode-card">
          <div class="mc-icon">🎭</div>
          <h3>Mode Maître du Jeu</h3>
          <ul>
            <li>Éditeur de cartes : murs, eau, portes, brouillard de guerre</li>
            <li>Thèmes de carte (donjon, plaine, caverne, désert, neige) + décor</li>
            <li>Bestiaire SRD + créatures personnalisées</li>
            <li>Tracker d'initiative, PV, conditions, pings</li>
            <li>Notes de session & journal de dés partagé</li>
          </ul>
        </div>
        <div class="card mode-card">
          <div class="mc-icon">🛡️</div>
          <h3>Mode Joueur</h3>
          <ul>
            <li>Fiche de personnage complète (6 caractéristiques, compétences)</li>
            <li>Armes & armures SRD avec bonus calculés automatiquement</li>
            <li>Lanceur de dés : avantage, désavantage, notation 2d6+3</li>
            <li>Vue de la carte avec brouillard, pings, PV au-dessus des jetons</li>
            <li>Sorts, attaques, équipement, notes personnelles</li>
          </ul>
        </div>
      </div>
      <div class="panel" id="campaigns" style="max-width:900px;margin:0 auto 2rem">
        <div class="panel-title">
          <h3>📜 Vos campagnes</h3>
          <div class="row">
            <input id="home-new-name" placeholder="Nom de la campagne" style="width:220px">
            <button class="primary" id="home-create">+ Nouvelle campagne</button>
            <button id="home-import">⬆️ Importer</button>
          </div>
        </div>
        <div id="sessions-list"></div>
        <input type="file" id="home-import-file" accept=".json" class="hidden">
        <div class="row mt" style="margin-top:.8rem;gap:.4rem">
          <input id="join-code" placeholder="🔗 Code ou lien de campagne reçu d'un ami" style="flex:1" title="Collez l'identifiant de la campagne ou le lien d'invitation complet">
          <button id="home-join" title="Rejoindre une campagne partagée">Rejoindre</button>
        </div>
      </div>
      <div class="panel" id="ready-campaigns" style="max-width:900px;margin:0 auto 2rem">
        <div class="panel-title"><h3>📜 Campagnes prêtes à jouer</h3></div>
        <div class="muted tiny" style="margin-bottom:.6rem">Chaque campagne est générée avec ses cartes déjà murées (murs, portes, salles), ses monstres placés, ses PNJ, ses zones de rencontre et ses notes de scénario. Lancez-en une, ajoutez vos joueurs et jouez !</div>
        <div class="mode-cards" id="tpl-list"></div>
      </div>
      <div class="panel" id="backups" style="max-width:900px;margin:0 auto 2rem">
        <div class="panel-title">
          <h3>💾 Sauvegardes</h3>
          <button class="small primary" id="btn-backup-now">Sauvegarder maintenant</button>
        </div>
        <div class="muted tiny" style="margin-bottom:.6rem">Une sauvegarde automatique est créée toutes les 12 heures (8 conservées). En cas de souci, restaurez-en une ci-dessous — la situation actuelle sera remplacée.</div>
        <div id="backups-list"></div>
      </div>
      <div class="app-footer">
        🐉 Griffes &amp; Sortilèges — v22.0 · Icônes de jeu par
        <a href="https://game-icons.net/" target="_blank" rel="noopener">game-icons.net</a> (CC BY 3.0) ·
        Illustrations générées par IA · Règles inspirées du SRD 5.1 (CC BY 4.0) ·
        <span id="sync-indicator" title="Lancez « node server.js » pour synchroniser plusieurs appareils en temps réel">📱 Multi-appareils : inactif</span>
      </div>
    `;

    const list = app().querySelector("#sessions-list");
    if (!sessions.length) {
      list.innerHTML = `<div class="empty">Aucune campagne. Créez-en une pour commencer votre aventure !</div>`;
    }
    sessions.forEach(s => {
      const item = document.createElement("div");
      item.className = "list-item";
      item.innerHTML = `
        <div class="grow">
          <strong>${esc(s.name)}</strong>
          <div class="tiny muted">${s.characters.length} personnage(s) · ${s.maps.length} carte(s) · créée le ${new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>
        </div>
        ${s.owner ? `<span class="badge blue" title="Campagne créée par ce compte">👤 ${esc(s.owner)}</span>` : ""}
        <a class="btn small" href="#/dm/${s.id}">🎭 Ouvrir en MJ</a>
        <a class="btn small" href="#/player/${s.id}">🛡️ Ouvrir en Joueur</a>
        <button class="small" data-export="1" title="Exporter (.json)">⬇️</button>
        <button class="small danger" data-delete="1" title="Supprimer">🗑️</button>
      `;
      item.querySelector("[data-export]").addEventListener("click", () => Store.exportSession(s.id));
      item.querySelector("[data-delete]").addEventListener("click", () => {
        if (confirm(`Supprimer définitivement « ${s.name} » ?`)) {
          Store.deleteSession(s.id);
          renderHome();
        }
      });
      list.appendChild(item);
    });

    app().querySelector("#hero-create").addEventListener("click", () => {
      const input = app().querySelector("#home-new-name");
      app().querySelector("#campaigns").scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus();
    });
    app().querySelector("#home-create").addEventListener("click", () => {
      const name = app().querySelector("#home-new-name").value.trim() || "Nouvelle campagne";
      const s = Store.createSession(name);
      location.hash = `#/dm/${s.id}`;
    });
    app().querySelector("#home-new-name").addEventListener("keydown", e => {
      if (e.key === "Enter") app().querySelector("#home-create").click();
    });

    const fileInput = app().querySelector("#home-import-file");
    app().querySelector("#home-import").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const s = Store.importSession(reader.result);
        if (s) { toast("Campagne importée !"); renderHome(); }
      };
      reader.readAsText(file);
    });

    const tplList = app().querySelector("#tpl-list");
    if (tplList) {
      (window.CAMPAIGN_TEMPLATES || []).forEach(tpl => {
        const card = document.createElement("div");
        card.className = "card mode-card";
        card.innerHTML = `
          <div class="mc-icon">${tpl.cover || "🗺️"}</div>
          <h3>${esc(tpl.name)}</h3>
          <div class="tiny muted" style="min-height:2.6em">${esc(tpl.tagline)}</div>
          <div class="row" style="gap:.4rem;margin:.5rem 0">
            <span class="badge blue">Niveaux ${esc(tpl.levels)}</span>
            <span class="badge">${(tpl.maps || []).length} carte(s)</span>
          </div>
          <button class="primary" data-launch="${esc(tpl.id)}">▶️ Lancer cette campagne</button>
        `;
        card.querySelector("[data-launch]").addEventListener("click", () => {
          if (!window.Campaigns) { toast("Modules de campagnes indisponibles"); return; }
          const tpl2 = (Campaigns.list() || []).find(t => t.id === tpl.id) || tpl;
          const s = Campaigns.build(tpl2);
          toast("📜 Campagne créée : " + s.name);
          location.hash = "#/dm/" + s.id;
        });
        tplList.appendChild(card);
      });
    }

    const joinBtn = app().querySelector("#home-join");
    if (joinBtn) joinBtn.addEventListener("click", () => {
      const inp = app().querySelector("#join-code");
      let code = (inp.value || "").trim();
      const mHash = code.match(/#\/player\/([A-Za-z0-9_-]+)/);
      if (mHash) code = mHash[1];
      if (!code) { toast("Collez le code ou le lien de la campagne"); return; }
      const tryGo = () => {
        if (Store.getSession(code)) { location.hash = "#/player/" + code; return true; }
        return false;
      };
      if (tryGo()) return;
      if (window.Sync && Sync.isActive()) {
        toast("🔎 Recherche de la campagne sur le serveur…");
        fetch("/api/sessions").then(r => r.json()).then(d => {
          if (d && d.data && Array.isArray(d.data.sessions)) Store.importAll(d.data);
          if (tryGo()) toast("✅ Campagne rejointe !");
          else toast("Campagne introuvable — vérifiez le code");
        }).catch(() => toast("Serveur de synchronisation injoignable"));
      } else {
        toast("Campagne introuvable — la synchronisation multi-appareils doit être active");
      }
    });

    const syncInd = app().querySelector("#sync-indicator");
    if (syncInd && window.Sync && Sync.isActive()) syncInd.textContent = "📱 Multi-appareils : actif";

    const renderBackups = () => {
      const bList = app().querySelector("#backups-list");
      if (!bList) return;
      const backups = Store.listBackups();
      bList.innerHTML = backups.length ? "" : `<div class="empty">Aucune sauvegarde pour l'instant.</div>`;
      backups.forEach(b => {
        const item = document.createElement("div");
        item.className = "list-item";
        item.innerHTML = `
          <div class="grow">
            <strong>${new Date(b.t).toLocaleString("fr-FR")}</strong>
            <div class="tiny muted">${b.label === "auto" ? "🤖 automatique" : "🖐️ manuelle"} · ${b.data.sessions ? b.data.sessions.length : 0} campagne(s)</div>
          </div>
          <button class="small" data-restore="1">Restaurer</button>
          <button class="small danger" data-del="1" title="Supprimer">🗑️</button>
        `;
        item.querySelector("[data-restore]").addEventListener("click", () => {
          if (!confirm("Restaurer cette sauvegarde ? La situation actuelle sera remplacée.")) return;
          if (Store.restoreBackup(b.id)) { toast("Sauvegarde restaurée"); route(); }
          else toast("Restauration impossible", "error");
        });
        item.querySelector("[data-del]").addEventListener("click", () => {
          Store.deleteBackup(b.id);
          renderBackups();
        });
        bList.appendChild(item);
      });
    };
    renderBackups();
    app().querySelector("#btn-backup-now").addEventListener("click", () => {
      if (Store.backupAll("manuel")) { toast("Sauvegarde créée"); renderBackups(); }
      else toast("Sauvegarde impossible", "error");
    });
  }

  /* Synchronisation multi-appareils : on re-affiche la vue quand un autre
     appareil a modifié les campagnes (sauf pendant une saisie). */
  let syncRenderTimer = null;
  window.addEventListener("sync-update", ev => {
    const d = ev.detail || {};
    if (window.Sync && d.from === Sync.clientId) return;
    let changed = false;
    if (d.type === "sessions" && Array.isArray(d.upserts)) changed = Store.importSessions(d.upserts);
    else if (d.type === "sessions" && d.data && Array.isArray(d.data.sessions)) changed = Store.importAll(d.data);
    if (!changed) return;
    if (window.Player && Player.followMusic) try { Player.followMusic(); } catch (e) {}
    /* v20 : la scène d'ambiance suit la campagne synchronisée */
    try {
      const hp2 = (location.hash || "").replace(/^#\//, "").split("/").filter(Boolean);
      const sess2 = (hp2[0] === "dm" || hp2[0] === "player") && hp2[1] && typeof Store !== "undefined" ? Store.getSession(hp2[1]) : null;
      if (window.Scenes) Scenes.syncFrom(sess2);
    } catch (e) {}
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
    clearTimeout(syncRenderTimer);
    syncRenderTimer = setTimeout(() => route(), 700);
  });
  window.addEventListener("sync-ready", () => {
    const el = document.getElementById("sync-indicator");
    if (el) el.textContent = "📱 Multi-appareils : actif";
  });

  /* ===== v14.0 — écran titre animé + carte de campagne + icônes d'onglets ===== */
  const shownTitles = new Set();
  function hideSplash() {
    const sp = document.getElementById("splash");
    if (!sp) return;
    sp.classList.add("gone");
    setTimeout(() => { try { sp.remove(); } catch (e) {} }, 700);
  }
  function showTitleCard(session) {
    if (!session || shownTitles.has(session.id)) return;
    shownTitles.add(session.id);
    const el = document.createElement("div");
    el.className = "titlecard";
    const tag = (session.notes || "").split(/[.!?\n]/)[0].trim();
    el.innerHTML = `
      <div class="titlecard-inner">
        <div class="titlecard-orn">❦</div>
        <h2>${esc(session.name)}</h2>
        ${tag ? `<p class="fell">${esc(tag.length > 140 ? tag.slice(0, 140) + "…" : tag)}</p>` : ""}
        <div class="titlecard-enter">— Entrer à la table —</div>
      </div>`;
    document.body.appendChild(el);
    const close = () => { try { el.classList.add("gone"); setTimeout(() => { try { el.remove(); } catch (e) {} }, 600); } catch (e) {} };
    el.addEventListener("click", close);
    setTimeout(close, 2600);
  }
  function applyTabIcons() {
    if (typeof window.UIIcons !== "object") return;
    document.querySelectorAll(".sheet-tabs button[data-tab]").forEach(b => {
      if (b.querySelector("svg")) return;
      const k = b.dataset.tab;
      if (UIIcons.has(k)) b.insertAdjacentHTML("afterbegin", UIIcons.get(k));
    });
  }
  let tabIconsPending = false;
  function scheduleTabIcons() {
    if (tabIconsPending) return;
    tabIconsPending = true;
    setTimeout(() => { tabIconsPending = false; try { applyTabIcons(); } catch (e) {} }, 60);
  }
  function prefetchAssets() {
    const load = () => {
      try {
        if (typeof PRESET_MONSTERS === "object" && typeof hasMonsterPortrait === "function") {
          PRESET_MONSTERS.forEach(m => {
            if (!hasMonsterPortrait(m.id)) return;
            const im = new Image();
            im.src = "assets/monsters/" + m.id + ".jpg";
          });
        }
        ["assets/textures/parch.jpg", "assets/textures/wood.jpg", "assets/audio/music-combat.wav"].forEach(u => {
          const im = new Image(); im.src = u;
        });
      } catch (e) {}
    };
    if (typeof requestIdleCallback === "function") requestIdleCallback(load, { timeout: 4000 });
    else setTimeout(load, 2500);
  }
  function initAmbientFX() {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let box = document.getElementById("ambient-fx");
      if (!box) {
        box = document.createElement("div");
        box.id = "ambient-fx";
        box.setAttribute("aria-hidden", "true");
        document.body.appendChild(box);
      }
      const N = 22;
      for (let i = 0; i < N; i++) {
        const w = document.createElement("span");
        w.className = "wisp";
        w.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
        w.style.setProperty("--d", (10 + Math.random() * 14).toFixed(1) + "s");
        w.style.setProperty("--delay", (-Math.random() * 20).toFixed(1) + "s");
        w.style.setProperty("--s", (0.4 + Math.random() * 1.6).toFixed(2));
        w.style.setProperty("--o", (0.35 + Math.random() * 0.55).toFixed(2));
        w.style.setProperty("--sway", String(Math.round((Math.random() * 90 - 45))));
        box.appendChild(w);
      }
    } catch (e) { /* jamais bloquant */ }
  }
  prefetchAssets();
  /* v19 « Le Codex » : pas de particules ambiantes — le fond texture suffit. */
  setTimeout(hideSplash, 350);
  document.getElementById("brand").addEventListener("click", () => { location.hash = "#/"; });
  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", route);
  if (typeof MutationObserver === "function") {
    const mo = new MutationObserver(scheduleTabIcons);
    const target = document.getElementById("app") || document.body;
    mo.observe(target, { childList: true, subtree: true });
    setTimeout(applyTabIcons, 120);
  }
  window.addEventListener("auth-changed", () => {
    Auth.renderWidget();
    if (!location.hash.startsWith("#/dm/") && !location.hash.startsWith("#/player/")) route();
  });
  if (document.readyState !== "loading") route();
})();
