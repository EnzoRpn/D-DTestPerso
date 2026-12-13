/* ===== player.js — écran Joueur : fiche de personnage, dés, vue carte ===== */
"use strict";

const Player = (() => {
  let session = null;
  let container = null;
  let tab = "sheet";
  let charId = null;
  let pingMode = false;
  let movePath = [];
  let spawnFlashId = null;

  function createCharacter() {
    return {
      id: Store.uid("pc"),
      name: "Nouveau héros",
      race: "Humain", className: "Guerrier", level: 1, background: "", alignment: "",
      icon: "🧝",
      abilities: { for: 10, dex: 10, con: 10, int: 10, sag: 10, cha: 10 },
      hpMax: 10, hpCurrent: 10, hpTemp: 0, ac: 10, speed: "9 m", initMisc: 0,
      skills: {},
      weapons: [],
      armor: null, shield: false,
      attacks: [{ name: "Attaque", bonus: "+2", damage: "1d8" }],
      equipment: "", features: "",
      spells: [],
      money: { pp: 0, po: 10, pc: 0 },
      personalNotes: "",
    };
  }

  /* ===== Héros pré-tirés (pour jouer immédiatement) ===== */
  const HIT_DIE = { Guerrier: 10, Barbare: 12, Paladin: 10, Rôdeur: 10, "Prêtre": 8, Druide: 8, Barde: 8, Moine: 8, Roublard: 8, Magicien: 6, Occultiste: 8, Sorcier: 6 };

  const PRESET_HEROES = [
    {
      name: "Guerrier nain", race: "Nain", className: "Guerrier", icon: "🛡️",
      abilities: { for: 16, dex: 12, con: 15, int: 8, sag: 12, cha: 10 },
      armor: "cotte-mailles", shield: true, weapon: "epee-longue", hpMax: 13,
      equipment: "Épée longue, cotte de mailles, bouclier, sac d'aventurier",
      features: "Vision dans le noir (18 m), résistance naine aux poisons, second souffle (1d10+1 PV par repos court).",
    },
    {
      name: "Mage elfe", race: "Elfe", className: "Magicien", icon: "🧙",
      abilities: { for: 8, dex: 15, con: 12, int: 16, sag: 12, cha: 12 },
      armor: null, shield: false, weapon: "baton", hpMax: 7,
      equipment: "Bâton, livre de sorts, sac de composantes, robe de voyage",
      features: "Vision dans le noir (18 m), sens aiguisés, récupération arcanique. Sorts : rayon de givre, main de mage, projectile magique.",
    },
    {
      name: "Roublard humain", race: "Humain", className: "Roublard", icon: "🗡️",
      abilities: { for: 11, dex: 16, con: 13, int: 12, sag: 12, cha: 12 },
      armor: "cuir", shield: false, weapon: "rapiere", hpMax: 9,
      equipment: "Rapière, armure de cuir, 2 dagues, outils de voleur, torche",
      features: "Attaque sournoise (1d6), expertise (Discrétion, Crochetage), audace rogienne.",
    },
  ];

  function presetToPC(p, name) {
    const pc = createCharacter();
    pc.name = name || p.name;
    pc.race = p.race;
    pc.className = p.className;
    pc.icon = p.icon;
    pc.abilities = { ...p.abilities };
    pc.hpMax = p.hpMax;
    pc.hpCurrent = p.hpMax;
    pc.armor = p.armor;
    pc.shield = p.shield;
    pc.equipment = p.equipment;
    pc.features = p.features;
    pc.ac = armorAC(pc);
    const w = WEAPONS.find(x => x.id === p.weapon);
    if (w) {
      const wa = weaponAttack(pc, w);
      pc.attacks = [{ name: w.name, bonus: wa.bonus, damage: wa.damage, dmgType: w.dmgType }];
      pc.weapons = [w.id];
    }
    if (p.className === "Roublard") {
      pc.skills = { "Discrétion": true, "Perception": true, "Escalade": true, "Crochetage": true };
    } else if (p.className === "Guerrier") {
      pc.skills = { "Athlétisme": true, "Intimidation": true, "Perception": true };
    } else {
      pc.skills = { "Arcanes": true, "Investigation": true, "Perception": true };
    }
    return pc;
  }

  const RACE_GLYPHS = {
    "Humain": "🧑", "Elfe": "🧝", "Nain": "🧔", "Halfelin": "🍀",
    "Drakéide": "🐉", "Gnome": "⚙️", "Demi-elfe": "🌓", "Demi-orc": "🪓",
    "Tieffelin": "😈", "Orc": "🧌", "Aarakocra": "🪶", "Goliath": "🗿", "Tabaxi": "🐈",
  };
  const CLASS_GLYPHS = {
    "Barbare": "🪓", "Barde": "🎻", "Druide": "🌿", "Ensorceleur": "✨",
    "Guerrier": "⚔️", "Invocateur": "🐉", "Magicien": "📖", "Moine": "👊",
    "Paladin": "🛡️", "Rôdeur": "🏹", "Roublard": "🗡️", "Occultiste": "🔮", "Clerc": "🙏",
  };

  /* ===== Assistant de création de personnage (4 étapes) ===== */
  function openCharacterWizard(done) {
    const pc = createCharacter();
    let step = 1;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    document.body.appendChild(backdrop);

    const stepNames = ["Identité", "Caractéristiques", "Équipement", "Récapitulatif"];
    let wizPortrait = null;

    function closeModal() { backdrop.remove(); }

    function renderStep() {
      let body = "";
      if (step === 1) {
        body = `
          <div class="grid-2">
            <div class="field"><label>Nom du héros</label><input id="wz-name" value="${esc(pc.name)}"></div>
            <div class="field"><label>Niveau</label><input id="wz-level" type="number" min="1" max="20" value="${pc.level}"></div>
            <div class="field" style="grid-column:1/-1"><label>Race</label>
              <div class="pick-grid" id="wz-race-grid">
                ${RACES.map(r => `<button type="button" class="pick-card ${r === pc.race ? "active" : ""}" data-race="${esc(r)}" title="${esc(r)}"><span class="pick-glyph">${RACE_GLYPHS[r] || "🧝"}</span><span class="pick-name">${esc(r)}</span></button>`).join("")}
              </div>
              <input type="hidden" id="wz-race" value="${esc(pc.race)}">
            </div>
            <div class="field" style="grid-column:1/-1"><label>Classe</label>
              <div class="pick-grid" id="wz-class-grid">
                ${CLASSES.map(r => `<button type="button" class="pick-card ${r === pc.className ? "active" : ""}" data-class="${esc(r)}" title="${esc(r)}"><span class="pick-glyph">${CLASS_GLYPHS[r] || "⚔️"}</span><span class="pick-name">${esc(r)}</span></button>`).join("")}
              </div>
              <input type="hidden" id="wz-class" value="${esc(pc.className)}">
            </div>
            <div class="field"><label>Historique</label><input id="wz-bg" placeholder="Ex : Soldat, Sage…" value="${esc(pc.background)}"></div>
            <div class="field"><label>Icône</label>${iconPickerHTML("wz-icon", iconGlyph(pc.icon, "🧙") || "🧙")}</div>
            <div class="field" style="grid-column:1/-1"><label>Portrait personnalisé (facultatif — recadré en carré)</label><input type="file" id="wz-portrait" accept="image/*"></div>
          </div>
          <h3 class="mt">Ou partez d'un héros pré-tiré</h3>
          <div class="grid-3">
            ${PRESET_HEROES.map((p, i) => `
              <button class="card clickable preset-hero" data-preset="${i}" style="text-align:left">
                <div style="font-size:1.6rem">${p.icon}</div>
                <strong>${esc(p.name)}</strong>
                <div class="tiny muted">${esc(p.race)} · ${esc(p.className)} · ${p.hpMax} PV · CA pré-calculée</div>
              </button>`).join("")}
          </div>`;
      } else if (step === 2) {
        body = `
          <div class="muted tiny" style="margin-bottom:.6rem">Méthode standard : 4d6, retirez le plus bas. Ou attribuez manuellement.</div>
          <div class="grid-6">
            ${ABILITIES.map(a => `
              <div class="field"><label>${a.short} (${a.name})</label>
                <input type="number" id="wz-ab-${a.key}" min="1" max="20" value="${pc.abilities[a.key]}">
              </div>`).join("")}
          </div>
          <button class="small mt" id="wz-roll">🎲 Tirage rapide (4d6, garde les 3 meilleurs — ordre FOR DEX CON INT SAG CHA)</button>`;
      } else if (step === 3) {
        body = `
          <div class="row">
            <div class="field" style="flex:1"><label>Armure</label>
              <select id="wz-armor"><option value="">Pas d'armure</option>
                ${ARMORS.filter(a => !a.shield).map(a => `<option value="${a.id}" ${pc.armor === a.id ? "selected" : ""}>${esc(a.name)} — CA ${a.ac}${a.dexMax === 0 ? "" : " + DEX"}</option>`).join("")}
              </select>
            </div>
            <label class="row tiny muted" style="cursor:pointer;margin-top:1.4rem"><input type="checkbox" id="wz-shield" ${pc.shield ? "checked" : ""}> Bouclier (+2 CA)</label>
          </div>
          <div class="field mt"><label>Arme de départ</label>
            <select id="wz-weapon">${WEAPONS.map(w => `<option value="${w.id}" ${(pc.weapons || [])[0] === w.id ? "selected" : ""}>${esc(w.name)} — ${w.damage} ${esc(w.dmgType)}</option>`).join("")}</select>
          </div>
          <div class="field mt"><label>Équipement (texte libre)</label><textarea id="wz-equipment" rows="2">${esc(pc.equipment)}</textarea></div>`;
      } else {
        const hitDie = HIT_DIE[pc.className] || 8;
        const conMod = Dice.abilityMod(pc.abilities.con);
        pc.hpMax = Math.max(1, hitDie + conMod + (pc.level - 1) * (Math.floor(hitDie / 2) + 1 + conMod));
        pc.hpCurrent = pc.hpMax;
        pc.ac = armorAC(pc);
        const w = WEAPONS.find(x => x.id === (pc.weapons || [])[0]);
        if (w) {
          const wa = weaponAttack(pc, w);
          pc.attacks = [{ name: w.name, bonus: wa.bonus, damage: wa.damage, dmgType: w.dmgType }];
        }
        body = `
          <div class="grid-3">
            <div class="card"><div class="tiny muted">Héros</div><strong>${esc(iconGlyph(pc.icon, ""))} ${esc(pc.name)}</strong><div class="tiny muted">${esc(pc.race)} · ${esc(pc.className)} niv. ${pc.level}</div></div>
            <div class="card"><div class="tiny muted">PV (d${hitDie} + CON)</div><strong style="font-size:1.3rem">${pc.hpMax}</strong></div>
            <div class="card"><div class="tiny muted">CA (équipement SRD)</div><strong style="font-size:1.3rem">${pc.ac}</strong></div>
          </div>
          <div class="grid-6 mt">
            ${ABILITIES.map(a => `<div class="card" style="text-align:center"><div class="tiny muted">${a.short}</div><strong>${pc.abilities[a.key]}</strong><div class="tiny muted">${Dice.fmtMod(Dice.abilityMod(pc.abilities[a.key]))}</div></div>`).join("")}
          </div>
          ${pc.attacks.length ? `<div class="card mt"><div class="tiny muted">Attaque</div><strong>${esc(pc.attacks[0].name)}</strong> — ${esc(pc.attacks[0].bonus)} pour toucher, ${esc(pc.attacks[0].damage)} ${esc(pc.attacks[0].dmgType || "")}</div>` : ""}
          <div class="muted tiny mt">Vous pourrez tout modifier ensuite depuis la fiche.</div>`;
      }

      backdrop.innerHTML = `
        <div class="modal modal-wizard">
          <h2>⚔️ Création de personnage</h2>
          <div class="wizard-steps">
            ${stepNames.map((n, i) => `<span class="wizard-step ${i + 1 === step ? "active" : i + 1 < step ? "done" : ""}">${i + 1}. ${n}</span>`).join("")}
          </div>
          <div class="modal-body">${body}</div>
          <div class="modal-actions">
            ${step > 1 ? '<button class="ghost" id="wz-back">← Précédent</button>' : '<button class="ghost" id="wz-cancel">Annuler</button>'}
            ${step < 4 ? '<button class="primary" id="wz-next">Suivant →</button>' : '<button class="primary" id="wz-create">⚔️ Créer le héros</button>'}
          </div>
        </div>`;

      if (step === 1) {
        backdrop.querySelector("#wz-portrait").addEventListener("change", e => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          imageFileToDataURL(file, { square: true, size: 256 }, u => {
            if (!u) { toast("Image illisible — essayez un JPG/PNG"); return; }
            wizPortrait = u;
            toast("🖼️ Portrait chargé — il remplacera l'icône choisie");
          });
        });
        backdrop.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => {
          const p = PRESET_HEROES[+b.dataset.preset];
          const cloned = presetToPC(p);
          Object.assign(pc, cloned);
          renderStep();
          toast(`Pré-tiré « ${p.name} » chargé — étape suivante ou Créer directement`);
        }));
        const bindPick = (gridSel, inputSel, attr) => {
          const grid = backdrop.querySelector(gridSel);
          if (!grid) return;
          grid.querySelectorAll(".pick-card").forEach(card => card.addEventListener("click", () => {
            grid.querySelectorAll(".pick-card").forEach(c => c.classList.remove("active"));
            card.classList.add("active");
            backdrop.querySelector(inputSel).value = card.dataset[attr];
            if (window.Sound) Sound.page();
          }));
        };
        bindPick("#wz-race-grid", "#wz-race", "race");
        bindPick("#wz-class-grid", "#wz-class", "class");
      }
      if (step === 2) {
        backdrop.querySelector("#wz-roll").addEventListener("click", () => {
          ABILITIES.forEach(a => {
            const rolls = [0, 0, 0, 0].map(() => Dice.rollDie(6)).sort((x, y) => y - x);
            pc.abilities[a.key] = rolls[0] + rolls[1] + rolls[2];
            backdrop.querySelector(`#wz-ab-${a.key}`).value = pc.abilities[a.key];
          });
          if (window.Sound) Sound.dice();
        });
      }
      const back = backdrop.querySelector("#wz-back");
      if (back) back.addEventListener("click", () => { readInputs(); step--; renderStep(); });
      const cancel = backdrop.querySelector("#wz-cancel");
      if (cancel) cancel.addEventListener("click", closeModal);
      const next = backdrop.querySelector("#wz-next");
      if (next) next.addEventListener("click", () => { readInputs(); step++; renderStep(); });
      const create = backdrop.querySelector("#wz-create");
      if (create) create.addEventListener("click", () => {
        readInputs();
        closeModal();
        if (window.Sound) Sound.loot();
        done(pc);
      });
    }

    function readInputs() {
      if (step === 1) {
        pc.name = backdrop.querySelector("#wz-name").value.trim() || pc.name;
        pc.level = Math.max(1, Math.min(20, +backdrop.querySelector("#wz-level").value || 1));
        pc.race = backdrop.querySelector("#wz-race").value;
        pc.className = backdrop.querySelector("#wz-class").value;
        pc.background = backdrop.querySelector("#wz-bg").value;
        pc.icon = wizPortrait || backdrop.querySelector("#wz-icon").value || pc.icon;
      } else if (step === 2) {
        ABILITIES.forEach(a => {
          pc.abilities[a.key] = +backdrop.querySelector(`#wz-ab-${a.key}`).value || 10;
        });
      } else if (step === 3) {
        pc.armor = backdrop.querySelector("#wz-armor").value || null;
        pc.shield = backdrop.querySelector("#wz-shield").checked;
        pc.weapons = [backdrop.querySelector("#wz-weapon").value];
        pc.equipment = backdrop.querySelector("#wz-equipment").value;
      }
    }

    renderStep();
  }

  function mount(c, sessionId, opts) {
    container = c;
    session = Store.getSession(sessionId);
    if (!session) { location.hash = "#/"; return; }
    charId = (opts && opts.charId) || localStorage.getItem("gs-last-char-" + sessionId) || null;
    tab = (opts && opts.tab) || "sheet";
    render();
  }

  function myChar() {
    return session.characters.find(c => c.id === charId) || null;
  }

  function render() {
    const el = document.getElementById("topbar-session");
    if (el) el.innerHTML = `Joueur — <strong>${esc(session.name)}</strong>`;

    if (!session.characters.length) {
      container.innerHTML = `
        <div class="panel" style="max-width:560px;margin:2rem auto;text-align:center">
          <h2>🛡️ Bienvenue, aventurier !</h2>
          <p class="muted">Cette campagne n'a pas encore de personnage. Créez le vôtre pour rejoindre la table.</p>
          <button class="primary" id="btn-create-first">⚔️ Créer mon personnage</button>
          <button id="btn-import-first">⬆️ Importer un JSON</button>
          <p class="tiny muted mt">Ou revenez à <a href="#/">l'accueil</a> pour choisir une autre campagne.</p>
        </div>`;
      container.querySelector("#btn-create-first").addEventListener("click", () => {
        openCharacterWizard(pc => {
          session.characters.push(pc);
          chronicleJoin(pc);
          charId = pc.id;
          Store.save();
          render();
        });
      });
      container.querySelector("#btn-import-first").addEventListener("click", () => {
        openImportCharacterModal(pc => {
          session.characters.push(pc);
          chronicleJoin(pc);
          charId = pc.id;
          Store.save();
          render();
        });
      });
      return;
    }

    if (!myChar()) {
      renderCharPicker();
      return;
    }
    localStorage.setItem("gs-last-char-" + session.id, charId);
    followMusic();
    renderMain();
  }

  function chronicleJoin(pc) {
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({ t: Date.now(), icon: "🧝", text: `${pc.name} rejoint la campagne (${pc.race} ${pc.className} niv. ${pc.level})` });
    if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
  }

  function renderCharPicker() {
    container.innerHTML = `
      <div class="panel" style="max-width:640px;margin:1.5rem auto">
        <h2>🛡️ Qui jouez-vous ?</h2>
        <div class="stack" id="char-options"></div>
        <div class="row mt">
          <button class="primary" id="btn-new-char">+ Créer un nouveau personnage</button>
          <button id="btn-import-char">⬆️ Importer un JSON</button>
        </div>
      </div>`;
    const opts = container.querySelector("#char-options");
    session.characters.forEach(pc => {
      const item = document.createElement("div");
      item.className = "list-item clickable";
      item.innerHTML = `
${listIconHTML(pc, "🧝")}
        <div class="grow">
          <strong>${esc(pc.name)}</strong>
          <div class="tiny muted">${esc(pc.race || "?")} ${esc(pc.className || "?")} niv. ${pc.level || 1}</div>
        </div>
        <span class="badge green">${pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax}/${pc.hpMax} PV</span>
        <span class="badge gold">CA ${(pc.armor || pc.shield) ? armorAC(pc) : pc.ac}</span>`;
      item.addEventListener("click", () => { charId = pc.id; render(); });
      opts.appendChild(item);
    });
    container.querySelector("#btn-new-char").addEventListener("click", () => {
      openCharacterWizard(pc => {
        session.characters.push(pc);
        chronicleJoin(pc);
        Store.save();
        charId = pc.id;
        render();
      });
    });
    container.querySelector("#btn-import-char").addEventListener("click", () => {
      openImportCharacterModal(pc => {
        session.characters.push(pc);
        chronicleJoin(pc);
        Store.save();
        charId = pc.id;
        render();
      });
    });
  }

  function renderMain() {
    const pc = myChar();
    const tabs = [
      ["sheet", "📜 Fiche"],
      ["map", "🗺️ Carte"],
      ["dice", "🎲 Dés"],
      ["spells", "✨ Sorts & Attaques"],
      ["table", "💬 Table"],
    ];
    const caShown = (pc.armor || pc.shield) ? armorAC(pc) : pc.ac;
    container.innerHTML = `
      <div class="row-between" style="margin-bottom:.8rem">
        <div class="row">
          <h1 style="margin:0">${esc(iconGlyph(pc.icon, "🧝"))} ${esc(pc.name)}</h1>
          <button class="small ghost" id="pl-switch">Changer de personnage</button>
        </div>
        <div class="row">
          <span class="badge ${pc.hpCurrent <= pc.hpMax * .3 ? "red" : "green"}">❤️ ${pc.hpCurrent}/${pc.hpMax} PV</span>
          <span class="badge gold" title="${pc.armor || pc.shield ? "CA calculée selon l'équipement SRD" : "CA manuelle (équipez une armure SRD dans la fiche)"}">🛡️ CA ${caShown}</span>
          <span class="badge">⚡ Initiative ${Dice.fmtMod(Dice.abilityMod(pc.abilities.dex) + (+pc.initMisc || 0))}</span>
        </div>
      </div>
      ${diceCallBannerHTML(pc)}
      <div class="sheet-tabs" id="pl-tabs">
        ${tabs.map(([id, label]) => `<button data-tab="${id}" class="${tab === id ? "active" : ""}">${(window.UIIcons && UIIcons.has(id) ? UIIcons.get(id) + " " : "") + label}</button>`).join("")}
      </div>
      <div id="pl-content"></div>
    `;
    container.querySelector("#pl-switch").addEventListener("click", () => { charId = null; render(); });
    container.querySelectorAll("#pl-tabs button").forEach(b =>
      b.addEventListener("click", () => { tab = b.dataset.tab; render(); })
    );
    bindDiceCallPlayer(pc);
    const content = container.querySelector("#pl-content");
    if (tab === "sheet") renderSheet(content, pc);
    else if (tab === "map") renderMap(content, pc);
    else if (tab === "dice") renderDice(content, pc);
    else if (tab === "spells") renderSpells(content, pc);
    else if (tab === "table") renderTable(content, pc);
    checkNewHandouts();
  }

  /* ===== v18 — Lancement de sorts, concentration, inventaire, conditions ===== */

  function spellLibEntry(sp) {
    return (window.SpellLibrary && SpellLibrary.SPELLS.find(s => s.n === sp.name)) || null;
  }

  function spendSlotFor(pc, level) {
    if ((level || 0) <= 0) return 0; /* tour de magie : gratuit */
    if (window.SpellLibrary) {
      const slots = SpellLibrary.slotsFor(pc.className, pc.level || 1) || [];
      for (let l = level; l <= 9; l++) {
        const sl = slots.find(s => s.level === l);
        if (!sl || !sl.max) continue;
        const used = (pc.slotUsed || {})[l] || 0;
        if (used < sl.max) {
          pc.slotUsed = pc.slotUsed || {};
          pc.slotUsed[l] = used + 1;
          return l;
        }
      }
      return null;
    }
    return level;
  }

  function doubleDice(dice) {
    const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(String(dice || ""));
    if (!m) return dice;
    return (+m[1] * 2) + "d" + m[2] + (m[3] || "");
  }

  function setConcentration(pc, spellName) {
    pc.concentration = { spell: spellName, since: Date.now() };
  }

  function endConcentration(pc) {
    pc.concentration = null;
  }

  function checkConcentrationDamage(pc, dmg) {
    if (!pc.concentration) return;
    const dc = Math.max(10, Math.floor((dmg || 1) / 2));
    const r = Dice.d20("normal");
    const mod = Dice.abilityMod(pc.abilities.con);
    const total = r.kept + mod;
    DM.addRollLog(pc.name, `Concentration (CON, DD ${dc})`, { total, detail: r.rolls.join(", ") }, r.kept === 20, r.kept === 1);
    if (total >= dc) {
      toast(`🧠 Concentration maintenue (${total} vs DD ${dc})`);
    } else {
      const lost = pc.concentration.spell;
      pc.concentration = null;
      toast(`💔 Concentration brisée sur « ${lost} » (${total} vs DD ${dc})`, "error");
      chronDeath(`💔 ${pc.name} perd sa concentration sur « ${lost} »`);
    }
  }

  function castSpell(pc, sp, done) {
    const lib = spellLibEntry(sp);
    const info = GameRules.parseSpell(lib ? lib.x : (sp.note || ""), lib ? lib.d : "");
    if (info.concentration && pc.concentration && pc.concentration.spell === sp.name) {
      endConcentration(pc);
      toast(`🧠 Concentration sur « ${sp.name} » terminée`);
      done();
      return;
    }
    const slotUsed = spendSlotFor(pc, sp.level || 0);
    if (slotUsed === null) { toast(`😞 Aucun emplacement de sort disponible (niveau ${sp.level || 0} ou plus)`, "error"); return; }
    const atkB = GameRules.spellAttackBonus(pc);
    const dc = GameRules.spellSaveDC(pc);
    let msg = "";
    if (info.kind === "attack") {
      const r = Dice.d20("normal");
      const total = r.kept + atkB;
      const crit = r.kept === 20, fail = r.kept === 1;
      let dmgTxt = "";
      if (info.dice) {
        const dmg = Dice.roll(crit ? doubleDice(info.dice) : info.dice);
        dmgTxt = ` — ${dmg.total} dégâts${crit ? " (critique)" : ""}`;
      }
      DM.addRollLog(pc.name, `${sp.name} (attaque ${Dice.fmtMod(atkB)})`, { total, detail: r.rolls.join(", ") }, crit, fail);
      msg = `✨ ${sp.name} : attaque ${total}${dmgTxt}`;
      if (info.concentration) setConcentration(pc, sp.name);
    } else if (info.kind === "save" && info.saveAb) {
      let dmgTxt = "";
      if (info.dice) {
        const dmg = Dice.roll(info.dice);
        dmgTxt = ` — ${dmg.total} dégâts si échec`;
      }
      DM.addRollLog(pc.name, `${sp.name} (DD ${dc} ${info.saveAb.toUpperCase()})`, { total: dc, detail: "sauvegarde" }, false, false);
      msg = `✨ ${sp.name} : sauvegarde ${info.saveAb.toUpperCase()} DD ${dc}${dmgTxt}`;
      if (info.concentration) setConcentration(pc, sp.name);
    } else if (info.dice) {
      const dmg = Dice.roll(info.dice);
      msg = `✨ ${sp.name} : ${dmg.total} ${info.heal ? "PV soignés" : "dégâts"} (${info.dice})`;
      DM.addRollLog(pc.name, `${sp.name} (${info.dice})`, dmg, false, false);
      if (info.concentration) setConcentration(pc, sp.name);
    } else {
      msg = `✨ ${sp.name} lancé`;
      if (info.concentration) setConcentration(pc, sp.name);
    }
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({ t: Date.now(), icon: "✨", text: `${pc.name} lance ${sp.name}${slotUsed > (sp.level || 0) ? ` (emplacement niv ${slotUsed})` : ""}` });
    if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
    toast(msg);
    if (window.Sound) { try { Sound.page(); } catch (e) {} }
    done();
  }

  function inventoryCardHTML(pc) {
    const inv = pc.inventory || [];
    const w = inv.reduce((a, it) => a + (Number(it.w) || 0) * (Number(it.qty) || 1), 0);
    const v = inv.reduce((a, it) => a + (Number(it.val) || 0) * (Number(it.qty) || 1), 0);
    const rows = inv.length ? inv.map((it, i) => `
      <div class="inv-row">
        <span class="grow ${it.magic ? "inv-magic" : ""}" title="${esc(it.note || "")}">${it.magic ? "✨ " : ""}${esc(it.name)}${(Number(it.qty) || 1) > 1 ? ` ×${it.qty}` : ""}</span>
        <span class="tiny muted">${Number(it.w) || 0} kg</span>
        <span class="tiny muted">${Number(it.val) || 0} po</span>
        <button class="small ghost icon danger" data-inv-del="${i}" title="Retirer">✕</button>
      </div>`).join("") : '<div class="tiny muted">Vide — butinez, fouillez, marchandez !</div>';
    const cap = ((pc.abilities && pc.abilities.for ? pc.abilities.for : 10) * 7.5);
    return `
      <div class="card mt" id="inv-card">
        <div class="row-between"><div class="tiny muted">🎒 Inventaire <span class="muted tiny">(${w} kg · ${v} po · capacité ${cap} kg${w > cap ? "" : ""})</span></div>
          <button class="small" id="inv-add" title="Ajouter un objet (butin, équipement, objet magique)">+ Objet</button></div>
        ${w > cap ? '<div class="badge red mt" style="display:inline-block">⚠️ Trop lourd ! Dépassez la capacité de portage (FOR × 7,5 kg)</div>' : ""}
        <div id="inv-list">${rows}</div>
      </div>`;
  }

  function bindV18Cards(content, pc) {
    /* Conditions du personnage */
    const condAdd = content.querySelector("#pc-cond-add");
    if (condAdd) condAdd.addEventListener("click", () => {
      const sel = content.querySelector("#pc-cond-sel");
      const c = sel ? sel.value : null;
      if (!c) return;
      pc.conditions = pc.conditions || [];
      if (!pc.conditions.includes(c)) {
        pc.conditions.push(c);
        const fx = GameRules.condFx([c]);
        const eff = fx.attack === "dis" ? "désavantage aux attaques" : fx.speedMul === 0 ? "vitesse à 0" : "effets appliqués";
        chronDeath(`${pc.name} est désormais « ${c} » (${eff})`);
        toast(`⚠️ Condition ajoutée : ${c} — ${eff}`, "error");
      }
      Store.save(); renderMain();
    });
    content.querySelectorAll("[data-pc-cond-del]").forEach(b => b.addEventListener("click", () => {
      pc.conditions = (pc.conditions || []).filter(x => x !== b.dataset.pcCondDel);
      Store.save(); renderMain();
    }));
    /* Inventaire */
    content.querySelectorAll("[data-inv-del]").forEach(b => b.addEventListener("click", () => {
      pc.inventory = pc.inventory || [];
      pc.inventory.splice(+b.dataset.invDel, 1);
      Store.save(); renderMain();
    }));
    const invAdd = content.querySelector("#inv-add");
    if (invAdd) invAdd.addEventListener("click", () => {
      const bd = openModal("🎒 Ajouter un objet", `
        <div class="grid-2">
          <div class="field"><label>Nom</label><input id="iv-name" placeholder="Épée courte"></div>
          <div class="field"><label>Quantité</label><input id="iv-qty" type="number" min="1" value="1"></div>
          <div class="field"><label>Poids total (kg)</label><input id="iv-w" type="number" min="0" step="0.1" value="0"></div>
          <div class="field"><label>Valeur (po)</label><input id="iv-val" type="number" min="0" value="0"></div>
        </div>
        <div class="field mt"><label>Détails</label><input id="iv-note" placeholder="Magique ? Propriétés ?"></div>
        <label class="toggle mt"><input type="checkbox" id="iv-magic"> <span>✨ Objet magique</span></label>
      `);
      const ok = bd.querySelector(".modal-actions button");
      const add = document.createElement("button");
      add.className = "primary"; add.textContent = "Ajouter";
      add.addEventListener("click", () => {
        const name = bd.querySelector("#iv-name").value.trim();
        if (!name) { toast("Donnez un nom à l'objet", "error"); return; }
        pc.inventory = pc.inventory || [];
        pc.inventory.push({
          id: Store.uid("inv"), name,
          qty: Math.max(1, +bd.querySelector("#iv-qty").value || 1),
          w: Math.max(0, +bd.querySelector("#iv-w").value || 0),
          val: Math.max(0, +bd.querySelector("#iv-val").value || 0),
          magic: bd.querySelector("#iv-magic").checked,
          note: bd.querySelector("#iv-note").value,
        });
        chronDeath(`🎒 ${pc.name} obtient : ${name}`);
        bd.remove();
        Store.save(); renderMain();
      });
      ok.parentNode.insertBefore(add, ok);
    });
  }

  /* ===== v17 — Agonie, inspiration, épuisement, niveau, appels aux dés ===== */

  function chronDeath(text) {
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({ t: Date.now(), icon: "💀", text });
    if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
  }

  function deathCardHTML(pc) {
    const d = pc.death || { s: 0, f: 0, stable: false };
    return `
      <div class="card mt" id="death-card" style="border-color:#b3261e;background:rgba(179,38,30,.12)">
        <div class="row-between"><strong>💀 Entre la vie et la mort</strong>
          <span class="badge ${d.stable ? "green" : "red"}">${d.stable ? "🩹 Stabilisé" : "💔 Agonise"}</span></div>
        <div class="tiny muted mt">Succès ${"🟢".repeat(d.s)}${"⚪".repeat(3 - d.s)} &nbsp;·&nbsp; Échecs ${"🔴".repeat(d.f)}${"⚪".repeat(3 - d.f)}</div>
        ${!d.stable ? `<button class="small primary mt" id="death-roll" style="width:100%">🎲 Jet contre la mort (d20 ≥ 10)</button>` : ""}
      </div>`;
  }

  function bindV17Cards(content, pc) {
    const dr = content.querySelector("#death-roll");
    if (dr) dr.addEventListener("click", () => {
      const r = Dice.d20("normal");
      const st = GameRules.deathStep(r.kept, pc.death);
      pc.death = st;
      let extra = "";
      if (st.dead) { pc.dead = true; extra = " — VOUS ÊTES MORT"; }
      else if (st.stable) { extra = " — vous êtes stabilisé"; }
      DM.addRollLog(pc.name, "Jet contre la mort", { total: r.kept, detail: r.rolls.join(", ") }, r.kept === 20, r.kept === 1);
      chronDeath(`${pc.name} : jet contre la mort → ${r.kept} (${st.msg})${extra}`);
      toast(`🎲 ${r.kept} — ${st.msg}${extra}`, st.dead ? "error" : "");
      if (window.Sound) { try { (st.dead || r.kept === 1) ? Sound.bellToll() : Sound.page(); } catch (e) {} }
      syncHpToCombat(pc); Store.save(); renderMain();
    });
    const insp = content.querySelector("#pc-insp");
    if (insp) insp.addEventListener("click", () => {
      pc.inspiration = !pc.inspiration;
      chronDeath(`${pc.name} ${pc.inspiration ? "gagne l'inspiration ✨" : "dépense son inspiration"}`);
      toast(pc.inspiration ? "✨ Inspiration gagnée — avantage sur un jet !" : "Inspiration dépensée");
      if (window.Sound) { try { Sound.page(); } catch (e) {} }
      Store.save(); renderMain();
    });
    const setExh = (v) => {
      pc.exhaustion = Math.max(0, Math.min(6, v));
      const d = (window.GameRules && GameRules.EXHAUSTION_LEVELS[pc.exhaustion]) || "Aucun effet";
      chronDeath(`${pc.name} : épuisement ${pc.exhaustion}/6 (${d})`);
      toast(pc.exhaustion ? `😵 Épuisement ${pc.exhaustion}/6 — ${d}` : "Épuisement dissipé", pc.exhaustion ? "error" : "");
      Store.save(); renderMain();
    };
    const exPlus = content.querySelector("#pc-exh-plus");
    if (exPlus) exPlus.addEventListener("click", () => setExh((pc.exhaustion || 0) + 1));
    const exMinus = content.querySelector("#pc-exh-minus");
    if (exMinus) exMinus.addEventListener("click", () => setExh((pc.exhaustion || 0) - 1));
    const lu = content.querySelector("#pc-levelup");
    if (lu) lu.addEventListener("click", () => {
      const hd = GameRules.hitDieFor(pc.className);
      const conMod = Dice.abilityMod(pc.abilities.con);
      const bd = openModal(`⬆️ Niveau ${(pc.level || 1) + 1} !`, `
        <p class="tiny muted">Choisissez comment gagner vos points de vie (dé de vie d${hd}${Dice.fmtMod(conMod)} pour CON).</p>
        <div class="row mt">
          <button class="small" id="lu-avg">📏 Moyenne (${Math.floor(hd / 2) + 1}${Dice.fmtMod(conMod)} PV)</button>
          <button class="small primary" id="lu-roll">🎲 Jet du dé de vie</button>
        </div>`);
      const apply = (mode) => {
        const gain = GameRules.levelHp(mode, hd, conMod);
        pc.level = (pc.level || 1) + 1;
        pc.hpMax += gain;
        pc.hpCurrent = Math.min(pc.hpMax, pc.hpCurrent + gain);
        chronDeath(`⬆️ ${pc.name} atteint le niveau ${pc.level} (+${gain} PV)`);
        toast(`⬆️ Niveau ${pc.level} ! +${gain} PV`);
        if (window.Sound) { try { Sound.horn(); } catch (e) {} }
        if (bd) bd.remove();
        Store.save(); renderMain();
      };
      bd.querySelector("#lu-avg").addEventListener("click", () => apply("avg"));
      bd.querySelector("#lu-roll").addEventListener("click", () => apply("roll"));
    });
  }

  function diceCallBannerHTML(pc) {
    const call = session.diceCall;
    if (!call || !call.open) return "";
    const mine = call.results && call.results[pc.name];
    if (mine) return "";
    return `
      <div class="card mt" id="dice-call-card" style="border-color:var(--gold,#c9a227);background:rgba(201,162,39,.10)">
        <div class="row-between"><strong>📣 Appel aux dés du MJ</strong>
          <span class="badge gold">${call.dd ? "DD " + call.dd : "sans DD"}</span></div>
        <div class="tiny muted mt">${GameRules.diceCallLabel(call)} — mode ${call.mode || "normal"}</div>
        <button class="small primary mt" id="dc-pl-roll" style="width:100%">🎲 Lancer mon d20</button>
      </div>`;
  }

  function bindDiceCallPlayer(pc) {
    const btn = document.querySelector("#dc-pl-roll");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const call = session.diceCall;
      if (!call || !call.open) return;
      const mods = GameRules.diceCallMods(pc, call);
      const r = Dice.d20(mods.mode || call.mode || "normal");
      const total = r.kept + mods.mod;
      const pass = call.dd ? total >= call.dd : null;
      call.results = call.results || {};
      call.results[pc.name] = { v: total, raw: r.kept, pass, crit: r.kept === 20, fail: r.kept === 1 };
      DM.addRollLog(pc.name, `${mods.label} (${Dice.fmtMod(mods.mod)})`, { total, detail: r.rolls.join(", ") }, r.kept === 20, r.kept === 1);
      toast(call.dd ? (pass ? `🎲 ${total} — réussite !` : `🎲 ${total} — échec`) : `🎲 ${total}`, pass === false ? "error" : "");
      if (window.Sound) { try { Sound.page(); } catch (e) {} }
      Store.save(); renderMain();
    });
  }

  /* ---------- Fiche ---------- */

  function renderSheet(content, pc) {
    const mod = k => Dice.abilityMod(pc.abilities[k]);
    const xps = (window.GameRules ? GameRules.xpState(pc) : { level: pc.level || 1, next: null, xp: pc.xp || 0, pct: 100, canLevel: false });
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <div class="panel-title"><h3>Caractéristiques</h3>
            <div class="row">
              <button class="small" id="btn-print" title="Imprimer la fiche ou l'enregistrer en PDF">🖨️ Imprimer / PDF</button>
              <button class="small" id="pc-edit">✏️ Modifier</button>
            </div>
          </div>
          <div class="grid-6">
            ${ABILITIES.map(a => `<div class="ability-box" title="${a.name}">
              <div class="ab-name">${a.short}</div>
              <div class="ab-score">${pc.abilities[a.key]}</div>
              <div class="ab-mod">${Dice.fmtMod(mod(a.key))}</div>
              <button class="small ghost icon" data-check="${a.key}" title="Jet de ${a.name}">🎲</button>
            </div>`).join("")}
          </div>
          <div class="grid-3 mt">
            <div class="card"><div class="tiny muted">Points de vie</div>
              <div class="row mt"><button class="small" id="pc-hp-minus">−1</button>
              <strong>${pc.hpCurrent}/${pc.hpMax}</strong>${pc.hpTemp ? ` <span class="badge blue">+${pc.hpTemp} temp</span>` : ""}
              <button class="small" id="pc-hp-plus">+1</button>
              <div class="row mt"><button class="small" id="pc-rest-short">🌙 Repos court</button>
              <button class="small" id="pc-rest-long">🛏️ Repos long</button></div></div>
              <div class="hpbar ${pc.hpCurrent <= pc.hpMax * .3 ? "low" : pc.hpCurrent <= pc.hpMax * .6 ? "mid" : ""}"><div style="width:${hpPercent(pc.hpCurrent, pc.hpMax)}%"></div></div>
            </div>
            <div class="card"><div class="tiny muted">Classe d'armure</div><strong style="font-size:1.5rem">${pc.ac}</strong></div>
            <div class="card"><div class="tiny muted">Vitesse</div><strong style="font-size:1.5rem">${esc(pc.speed || "9 m")}</strong></div>
          </div>
          <div class="grid-3 mt">
            <div class="card" id="xp-card"><div class="tiny muted">Niveau & XP</div>
              <div class="row-between mt"><strong>Niv. ${xps.level}</strong><span class="muted tiny">${esc(pc.alignment || "")}</span></div>
              <div class="hpbar mt" style="height:6px" title="${xps.xp} XP"><div style="width:${xps.pct}%"></div></div>
              <div class="tiny muted mt">${xps.next ? xps.xp + " / " + xps.next + " XP" : "Niveau maximal (20)"}</div>
              ${xps.canLevel ? `<button class="small primary mt" id="pc-levelup" style="width:100%">⬆️ Monter de niveau !</button>` : ""}
            </div>
            <div class="card"><div class="tiny muted">Bourse</div><strong>${pc.money.po} po</strong> <span class="muted tiny">· ${pc.money.pp} pp · ${pc.money.pc} pc</span></div>
            <div class="card" id="state-card"><div class="tiny muted">État</div>
              <strong>${pc.dead ? "☠️ Mort" : pc.hpCurrent <= 0 ? (pc.death && pc.death.stable ? "🩹 Stable (0 PV)" : "💀 Agonise") : "🟢 Vaillant"}</strong>
              <div class="row mt" style="gap:6px;flex-wrap:wrap">
                <button class="small" id="pc-insp" title="Inspiration : avantage sur un jet, à la discrétion du MJ" style="${pc.inspiration ? "border-color:var(--gold,#c9a227)" : ""}">✨ Inspiration${pc.inspiration ? " ✔" : ""}</button>
                <button class="small icon" id="pc-exh-minus" title="Diminuer l'épuisement">−</button>
                <span class="badge ${((pc.exhaustion || 0) > 0) ? "red" : ""}" title="${((window.GameRules && GameRules.EXHAUSTION_LEVELS[pc.exhaustion || 0]) || "Aucun effet")}">😵 Épuisement ${pc.exhaustion || 0}/6</span>
                <button class="small icon" id="pc-exh-plus" title="Augmenter l'épuisement">+</button>
              </div>
              <div class="row mt" style="gap:4px;flex-wrap:wrap" id="pc-conds">
                ${(pc.conditions || []).map(c => `<span class="cond-chip">${esc(c)} <button class="chip-x" data-pc-cond-del="${esc(c)}" title="Retirer cet état">✕</button></span>`).join("") || '<span class="tiny muted">Aucune condition</span>'}
              </div>
              <div class="row mt" style="gap:6px">
                <select id="pc-cond-sel" class="small" style="flex:1">${(typeof CONDITIONS !== "undefined" ? CONDITIONS : []).map(c => `<option>${esc(c)}</option>`).join("")}</select>
                <button class="small" id="pc-cond-add" title="Ajoute l'état : ses effets s'appliquent automatiquement (désavantage, vitesse…)">+ État</button>
              </div>
            </div>
          </div>
          ${pc.hpCurrent <= 0 && !pc.dead ? deathCardHTML(pc) : ""}
          <div class="card mt" id="slots-card">${slotsCardHTML(pc)}</div>
          ${inventoryCardHTML(pc)}
          <div class="card mt" id="fx-card">
            <div class="tiny muted">✨ Effets actifs <span class="muted tiny">(décomptés à chaque round par le MJ)</span></div>
            <div id="fx-list" class="mt"></div>
            <div class="row mt">
              <input id="fx-name" placeholder="Effet (Blessure, Bénédiction…)" style="flex:1" maxlength="40">
              <input id="fx-rounds" type="number" min="1" max="99" value="10" style="width:76px" title="Rounds restants">
              <button class="small primary" id="fx-add">+ Ajouter</button>
            </div>
          </div>
        </div>
        <div class="panel">
          <h3>Compétences</h3>
          <div id="skills-list"></div>
          <h3 class="mt">Équipement (SRD 5.1)</h3>
          <div class="row">
            <div class="field" style="flex:1;min-width:180px"><label>Armure</label>
              <select id="eq-armor">
                <option value="">Pas d'armure</option>
                ${ARMORS.filter(a => !a.shield).map(a => `<option value="${a.id}" ${pc.armor === a.id ? "selected" : ""}>${esc(a.name)} — CA ${a.ac}${a.dexMax === 0 ? "" : a.dexMax == null ? " + DEX" : " + DEX (max " + a.dexMax + ")"}</option>`).join("")}
              </select>
            </div>
            <label class="row tiny muted" style="cursor:pointer;margin-top:1.1rem">
              <input type="checkbox" id="eq-shield" ${pc.shield ? "checked" : ""}> Bouclier (+2 CA)
            </label>
            <div class="card" style="text-align:center;align-self:center">
              <div class="tiny muted">CA calculée</div>
              <strong style="font-size:1.2rem" id="eq-ca">${armorAC(pc)}</strong>
            </div>
          </div>
          <div class="row mt">
            <select id="eq-weapon" style="flex:1">
              ${WEAPONS.map(w => `<option value="${w.id}">${esc(w.name)} — ${w.damage} ${esc(w.dmgType)}${w.range ? " (" + w.range + ")" : ""}</option>`).join("")}
            </select>
            <button class="small primary" id="eq-add-weapon">+ Ajouter l'arme</button>
          </div>
          <div id="eq-weapon-list" class="mt"></div>
          <h3 class="mt">Équipement (texte libre)</h3>
          <div class="muted" style="white-space:pre-wrap">${esc(pc.equipment || "—")}</div>
          <h3 class="mt">Traits & capacités</h3>
          <div class="muted" style="white-space:pre-wrap">${esc(pc.features || "—")}</div>
          <h3 class="mt">Notes personnelles</h3>
          <textarea id="pc-notes" rows="5" placeholder="Indices, contacts, objectifs…">${esc(pc.personalNotes || "")}</textarea>
        </div>
      </div>
    `;

    const skillsEl = content.querySelector("#skills-list");
    SKILLS.forEach(sk => {
      const prof = !!pc.skills[sk.name];
      const total = mod(sk.ab) + (prof ? profBonus(pc) : 0);
      const row = document.createElement("div");
      row.className = "skill-row";
      row.innerHTML = `
        <input type="checkbox" ${prof ? "checked" : ""} title="Maîtrisé">
        <span class="sk-mod">${Dice.fmtMod(total)}</span>
        <span class="grow" style="cursor:pointer">${sk.name} <span class="muted tiny">(${ABILITIES.find(a => a.key === sk.ab).short})</span></span>
        <button class="small ghost icon" data-roll="1">🎲</button>
      `;
      row.querySelector("input").addEventListener("change", e => {
        pc.skills[sk.name] = e.target.checked; Store.save(); renderSheet(content, pc);
      });
      row.querySelector("[data-roll]").addEventListener("click", () => {
        const r = Dice.d20((window.GameRules && GameRules.condFx(pc.conditions || []).checkDis) ? "desavantage" : "normal");
        DM.addRollLog(pc.name, `${sk.name} (d20${Dice.fmtMod(total)})`, { total: r.kept + total, detail: `${r.kept}${Dice.fmtMod(total)}` }, r.kept === 20, r.kept === 1);
        toast(`${sk.name} : ${r.kept} ${Dice.fmtMod(total)} = ${r.kept + total}`);
        renderRollLog(content.querySelector(".roll-log"));
      });
      skillsEl.appendChild(row);
    });

    content.querySelectorAll("[data-check]").forEach(b => b.addEventListener("click", () => {
      const key = b.dataset.check;
      const total = mod(key);
      const r = Dice.d20((window.GameRules && GameRules.condFx(pc.conditions || []).checkDis) ? "desavantage" : "normal");
      DM.addRollLog(pc.name, `Jet de ${ABILITIES.find(a => a.key === key).name}`, { total: r.kept + total, detail: `${r.kept}${Dice.fmtMod(total)}` }, r.kept === 20, r.kept === 1);
      toast(`${ABILITIES.find(a => a.key === key).name} : ${r.kept} ${Dice.fmtMod(total)} = ${r.kept + total}`);
    }));

    content.querySelector("#pc-hp-minus").addEventListener("click", () => {
      if (pc.hpCurrent === 0 && !(pc.death && pc.death.stable) && !pc.dead) {
        pc.death = GameRules.damageAtZero(pc.death);
        if (pc.death.dead) pc.dead = true;
        const dmsg = pc.death.dead ? "\ud83d\udc80 D\u00e9g\u00e2ts \u00e0 0 PV \u2014 3 \u00e9checs : vous \u00eates MORT" : `\ud83d\udc80 D\u00e9g\u00e2ts \u00e0 0 PV \u2014 \u00e9chec ${pc.death.f}/3`;
        toast(dmsg, "error"); chronDeath(`${pc.name} : ${dmsg}`);
        syncHpToCombat(pc); Store.save(); renderMain(); return;
      }
      pc.hpCurrent = Math.max(0, pc.hpCurrent - 1);
      if (pc.concentration) checkConcentrationDamage(pc, 1);
      syncHpToCombat(pc); Store.save(); renderMain();
    });
    content.querySelector("#pc-hp-plus").addEventListener("click", () => {
      pc.hpCurrent = Math.min(pc.hpMax, pc.hpCurrent + 1);
      if (pc.hpCurrent > 0 && (pc.dead || (pc.death && (pc.death.s || pc.death.f || pc.death.stable)))) {
        pc.death = GameRules.healReset(); pc.dead = false;
        toast(`🩹 ${pc.name} est relevé (${pc.hpCurrent} PV) — jets de mort annulés`);
        chronDeath(`🩹 ${pc.name} est relevé (${pc.hpCurrent} PV) — jets de mort annulés`);
      }
      syncHpToCombat(pc); Store.save(); renderMain();
    });
    bindSlotsCard(content, pc);
    bindV17Cards(content, pc);
    bindV18Cards(content, pc);
    content.querySelector("#pc-rest-short").addEventListener("click", () => {
      pc.effects = pc.effects || [];
      if (window.SpellLibrary && SpellLibrary.casterType(pc.className) === "pact") { pc.slotUsed = {}; }
      const heal = Math.min(pc.hpMax - pc.hpCurrent, Dice.roll((pc.level || 1) + "d8").total);
      pc.hpCurrent += heal;
      session.chronicle = session.chronicle || [];
      session.chronicle.unshift({ t: Date.now(), icon: "🌙", text: `${pc.name} prend un repos court et récupère ${heal} PV` });
      if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
      if (window.Sound) { try { Sound.loot(); } catch (e) {} }
      toast(`🌙 Repos court : +${heal} PV`);
      syncHpToCombat(pc); Store.save(); renderMain();
    });
    content.querySelector("#pc-rest-long").addEventListener("click", () => {
      pc.effects = [];
      pc.slotUsed = {};
      const healed = pc.hpMax - pc.hpCurrent;
      pc.hpCurrent = pc.hpMax; pc.hpTemp = 0;
      if (pc.exhaustion) { pc.exhaustion = Math.max(0, pc.exhaustion - 1); }
      pc.death = GameRules.healReset(); pc.dead = false;
      session.chronicle = session.chronicle || [];
      session.chronicle.unshift({ t: Date.now(), icon: "🛏️", text: `${pc.name} prend un repos long et récupère tout (${healed} PV)` });
      if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
      if (window.Sound) { try { Sound.loot(); } catch (e) {} }
      toast(`🛏️ Repos long : PV restaurés (${pc.hpMax})`);
      syncHpToCombat(pc); Store.save(); renderMain();
    });
    content.querySelector("#pc-notes").addEventListener("input", e => {
      pc.personalNotes = e.target.value; Store.save();
    });
    content.querySelector("#pc-edit").addEventListener("click", () => {
      openSheetEditor(pc, () => { Store.save(); renderMain(); });
    });
    content.querySelector("#btn-print").addEventListener("click", () => { window.print(); });
    pc.effects = pc.effects || [];
    pc.inventory = pc.inventory || [];
    const renderFx = () => {
      const el = content.querySelector("#fx-list");
      if (!el) return;
      el.innerHTML = pc.effects.length ? "" : `<span class="tiny muted">Aucun effet actif</span>`;
      pc.effects.forEach((f, i) => {
        const row = document.createElement("div");
        row.className = "skill-row";
        row.innerHTML = `<span>${esc(f.name)} <span class="badge ${f.rounds <= 2 ? "red" : "blue"}">⏱️ ${f.rounds} round${f.rounds > 1 ? "s" : ""}</span></span>`;
        const x = document.createElement("button");
        x.className = "small ghost icon";
        x.textContent = "✕";
        x.title = "Dissiper";
        x.addEventListener("click", () => { pc.effects.splice(i, 1); Store.save(); renderFx(); });
        row.appendChild(x);
        el.appendChild(row);
      });
    };
    content.querySelector("#fx-add").addEventListener("click", () => {
      const name = content.querySelector("#fx-name").value.trim();
      const rounds = Math.max(1, parseInt(content.querySelector("#fx-rounds").value, 10) || 10);
      if (!name) { toast("Donnez un nom à l'effet", "error"); return; }
      pc.effects.push({ name, rounds });
      content.querySelector("#fx-name").value = "";
      Store.save(); renderFx();
      toast("✨ Effet ajouté : " + name);
    });
    renderFx();
    /* v18 : l'inventaire complet (poids, valeur, objets magiques) vit dans la carte #inv-card ci-dessus. */

    const syncAc = () => {
      pc.ac = armorAC(pc);
      session.combatants.filter(c => c.characterId === pc.id).forEach(c => { c.ac = pc.ac; });
      session.tokens.filter(t => t.characterId === pc.id).forEach(t => { t.ac = pc.ac; });
    };
    content.querySelector("#eq-armor").addEventListener("change", e => {
      pc.armor = e.target.value || null; syncAc(); Store.save(); renderMain();
    });
    content.querySelector("#eq-shield").addEventListener("change", e => {
      pc.shield = e.target.checked; syncAc(); Store.save(); renderMain();
    });
    content.querySelector("#eq-add-weapon").addEventListener("click", () => {
      const w = WEAPONS.find(x => x.id === content.querySelector("#eq-weapon").value);
      if (!w) return;
      pc.weapons = pc.weapons || [];
      if (pc.weapons.includes(w.id)) { toast("Arme déjà possédée", "error"); return; }
      pc.weapons.push(w.id);
      Store.save(); renderMain();
    });

    const wlist = content.querySelector("#eq-weapon-list");
    (pc.weapons || []).forEach(wid => {
      const w = WEAPONS.find(x => x.id === wid);
      if (!w) return;
      const calc = weaponAttack(pc, w);
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div class="grow">
          <strong>${esc(w.name)}</strong>
          <span class="badge gold">${calc.bonus} pour toucher</span>
          <span class="badge">${calc.damage} ${esc(w.dmgType)}</span>
          ${w.range ? `<span class="badge">Portée ${esc(w.range)}</span>` : ""}
          <div class="tiny muted">${(w.props || []).map(pr => esc(pr)).join(" · ") || "Pas de propriété particulière"}</div>
        </div>
        <button class="small" data-to-atk="1" title="Ajouter aux attaques rapides">🎯 → Attaques</button>
        <button class="small ghost icon danger" data-wdel="1" title="Retirer">✕</button>
      `;
      row.querySelector("[data-to-atk]").addEventListener("click", () => {
        pc.attacks = pc.attacks || [];
        const atk = { name: w.name, bonus: calc.bonus, damage: calc.damage, dmgType: w.dmgType };
        if (!pc.attacks.some(a => a.name === atk.name)) pc.attacks.push(atk);
        Store.save(); toast(`« ${w.name} » ajoutée aux attaques rapides`);
      });
      row.querySelector("[data-wdel]").addEventListener("click", () => {
        pc.weapons = pc.weapons.filter(x => x !== wid); Store.save(); renderMain();
      });
      wlist.appendChild(row);
    });
    if (!(pc.weapons || []).length) wlist.innerHTML = `<div class="tiny muted">Aucune arme ajoutée. Choisissez-en une ci-dessus : bonus d'attaque et dégâts sont calculés selon les règles (FOR / DEX, finesse, maîtrise).</div>`;
  }

  function profBonus(pc) {
    return 2 + Math.floor(((pc.level || 1) - 1) / 4);
  }

  function syncHpToCombat(pc) {
    session.combatants.filter(c => c.characterId === pc.id).forEach(c => { c.hp = pc.hpCurrent; });
    session.tokens.filter(t => t.characterId === pc.id).forEach(t => { t.hp = pc.hpCurrent; });
  }

  /* ---------- Carte (lecture seule) ---------- */

  function renderMap(content, pc) {
    const m = session.maps.find(mp => mp.id === session.activeMapId) || session.maps[0];
    if (!m) { content.innerHTML = `<div class="empty">Aucune carte pour l'instant.</div>`; return; }
    const hasMe = session.tokens.some(t => t.characterId === pc.id && t.mapId === m.id);
    content.innerHTML = `
      <div class="panel">
        <div class="panel-title"><h3>🗺️ ${esc(m.name)}</h3>
          <div class="row">
            <span class="badge ${session.combat.active ? "red" : ""}">${session.combat.active ? `⚔️ Round ${session.combat.round}` : "Pas de combat"}</span>
          </div>
        </div>
        <div class="toolbar" style="margin-bottom:.5rem">
          <div class="tool-group">
            <span class="tool-group-label">Table</span>
            <button class="small" id="pl-ping-toggle" title="Cliquez ensuite sur la carte pour y signaler un point visible par tous">📍 Ping</button>
            <button class="small" id="pl-voice" title="Vocal de table (expérimental) — audio pair-à-pair">🎙️ Vocal</button>
            <button class="small" id="pl-recenter" title="Recentrer la vue sur votre personnage">🎯 Recentrer</button>
          </div>
          <span class="tool-current" id="pl-ping-hint">${pingMode ? "Cliquez sur la carte pour placer un ping…" : ""}</span>
        </div>
        <div class="map-frame">
        ${!hasMe ? `<div class="turn-banner mine" style="margin-bottom:.6rem">🧝 Votre jeton n'est pas encore sur cette carte. <button class="small primary" id="pl-place-me">Placer mon jeton</button></div>` : ""}
        <div class="zoom-ctl">
          <button data-zoom="out" title="Dézoomer la carte">−</button>
          <span id="pl-zoom-val" title="Taille d'une case en pixels">${MapView.CELL}</span>
          <button data-zoom="in" title="Zoomer la carte">+</button>
          <button data-zoom="reset" title="Taille normale">⟲</button>
        </div>
        </div>
        <div class="map-wrap" id="pl-map-wrap">
          <div id="pl-map-stage" style="position:relative;pointer-events:none">
            <canvas id="pl-map-canvas"></canvas>
            <div id="pl-weather-layer" style="position:absolute;inset:0;pointer-events:none;z-index:9"></div>
            <div id="pl-tokens-layer" style="position:absolute;inset:0;pointer-events:none"></div>
            <canvas id="pl-fog-canvas" style="position:absolute;inset:0;pointer-events:none;z-index:10"></canvas>
            <canvas id="pl-light-canvas" style="position:absolute;inset:0;pointer-events:none;z-index:11"></canvas>
            <div id="pl-pings-layer" style="position:absolute;inset:0;pointer-events:none;z-index:12"></div>
            <canvas id="pl-move-canvas" style="position:absolute;inset:0;pointer-events:none;z-index:13"></canvas>
          </div>
        </div>
        <div class="muted tiny mt">Vue joueur : le brouillard masque les zones que le MJ n'a pas encore révélées. Les PV s'affichent au-dessus de votre jeton.</div>
        ${session.combat.active ? renderCombatOverview(pc) : ""}
      </div>
    `;
    const canvas = content.querySelector("#pl-map-canvas");
    const fogCanvas = content.querySelector("#pl-fog-canvas");
    const layer = content.querySelector("#pl-tokens-layer");
    const pingsLayer = content.querySelector("#pl-pings-layer");
    const moveCanvasEl = content.querySelector("#pl-move-canvas");
    cancelMovePath(moveCanvasEl, null);
    MapView.drawTerrain(canvas, m);
    MapView.drawFogLayer(fogCanvas, m);
    const lightCanvas = content.querySelector("#pl-light-canvas");
    if (m.light) MapView.renderLighting(lightCanvas, m, session.tokens);
    else lightCanvas.style.display = "none";
    MapView.renderTokens(layer, m, session.tokens, {
      respectFog: true, hideInvisible: true,
      showMonsterHp: session.showMonsterHp,
      selectedId: session.tokens.find(t => t.characterId === pc.id)?.id,
      spawnId: spawnFlashId,
      turnTokenId: playerTurnTokenId(pc, m),
      aliasMode: true,
    });
    MapView.renderPings(pingsLayer, session, m);
    MapView.setPingNotifyCallback(p => {
      if (p.who !== pc.name) {
        if (window.Sound) Sound.ping();
        toast("📍 " + p.who + " signale un point sur la carte");
      }
    });
    MapView.renderWeather(content.querySelector("#pl-weather-layer"), m);
    if (window.Sound) Sound.setAmbience(m.theme, m.weather, "pl:" + session.id);
    updateSpatial(m, pc);
    content.querySelector("#pl-recenter").addEventListener("click", () => {
      content.querySelector("#pl-map-wrap").scrollIntoView({ block: "center" });
    });
    MapView.setTextureReadyCallback(() => {
      MapView.drawTerrain(canvas, m);
      if (m.light) MapView.renderLighting(lightCanvas, m, session.tokens);
    });
    MapView.setBgReadyCallback(() => {
      MapView.drawTerrain(canvas, m);
      if (m.light) MapView.renderLighting(lightCanvas, m, session.tokens);
    });
    const vBtn = content.querySelector("#pl-voice");
    if (vBtn && window.Voice) {
      const label = () => {
        const n = Voice.peerNames().length;
        vBtn.textContent = Voice.isJoined() ? (Voice.isMuted() ? "🔇 Micro coupé (" + n + ")" : "🎙️ Vocal (" + n + ")") : "🎙️ Vocal";
      };
      label();
      vBtn.addEventListener("click", () => {
        if (Voice.isJoined()) { Voice.toggleMute(); label(); return; }
        Voice.join(session.id, pc.name, label).then(ok => { if (ok) label(); });
      });
    }
    content.querySelector("#pl-ping-toggle").addEventListener("click", () => {
      pingMode = !pingMode;
      content.querySelector("#pl-ping-hint").textContent = pingMode ? "Cliquez sur la carte pour placer un ping…" : "";
      content.querySelector("#pl-ping-toggle").classList.toggle("tool-btn", true);
      content.querySelector("#pl-ping-toggle").classList.toggle("active", pingMode);
    });
    const zoomCtl = content.querySelector(".zoom-ctl");
    if (zoomCtl) {
      const applyZoom = () => {
        renderMap(content, pc);
        const v = content.querySelector("#pl-zoom-val");
        if (v) v.textContent = String(MapView.CELL);
      };
      zoomCtl.querySelector('[data-zoom="in"]').addEventListener("click", () => { MapView.zoomIn(); applyZoom(); });
      zoomCtl.querySelector('[data-zoom="out"]').addEventListener("click", () => { MapView.zoomOut(); applyZoom(); });
      zoomCtl.querySelector('[data-zoom="reset"]').addEventListener("click", () => { MapView.zoomReset(); applyZoom(); });
    }
    const placeBtn = content.querySelector("#pl-place-me");
    if (placeBtn) placeBtn.addEventListener("click", () => placeMyToken(m, pc, content));
    const dashBtn = content.querySelector("#pl-dash");
    if (dashBtn) dashBtn.addEventListener("click", () => {
      const turn = session.combatants[session.combat.turnIndex];
      if (!turn || turn.characterId !== pc.id || turn.dashed) return;
      turn.moveUsed = Math.max(0, (turn.moveUsed || 0) - speedToCells(pc.speed));
      turn.dashed = true;
      Store.save();
      toast("🏃 Dash ! Votre déplacement est doublé ce tour");
      renderMain();
    });
    content.querySelectorAll("[data-atk]").forEach(btn => {
      btn.addEventListener("click", () => playerAttack(btn.dataset.atk, pc));
    });
    content.querySelector("#pl-map-wrap").addEventListener("click", ev => {
      const tokEl = ev.target.closest(".token");
      if (tokEl && tokEl.dataset.tokenId) {
        const tk = session.tokens.find(t => t.id === tokEl.dataset.tokenId);
        if (tk && tk.loot) { openLootModal(tk); return; }
        if (tk && tk.characterId === pc.id && cancelMovePath(moveCanvasEl, tk)) {
          toast("Chemin annulé");
          return;
        }
      }
      if (!pingMode) {
        const cell = MapView.pixelToCell(ev, canvas.getBoundingClientRect());
        if (cell.x < 0 || cell.y < 0 || cell.x >= m.cols || cell.y >= m.rows) return;
        const me = session.tokens.find(t => t.characterId === pc.id && t.mapId === m.id);
        if (!me) { toast("🧝 Utilisez le bouton « Placer mon jeton » ci-dessus"); return; }
        const k = MapView.cellKey(cell.x, cell.y);
        if (m.terrain[k] === "door") {
          if (Math.max(Math.abs(me.x - cell.x), Math.abs(me.y - cell.y)) > 1) {
            toast("Approchez-vous de la porte pour l’ouvrir");
            return;
          }
          m.openDoors = m.openDoors || {};
          if (m.openDoors[k]) delete m.openDoors[k]; else m.openDoors[k] = true;
          Store.save();
          MapView.drawTerrain(canvas, m);
          if (m.light) MapView.renderLighting(lightCanvas, m, session.tokens);
          if (window.Sound) Sound.door();
          toast(m.openDoors[k] ? "🚪 Vous ouvrez la porte" : "🚪 Vous fermez la porte");
          return;
        }
        if (session.combat.active) {
          const turn = session.combatants[session.combat.turnIndex];
          if (!turn || turn.characterId !== pc.id) {
            toast("⏳ Ce n'est pas votre tour — attendez l'appel du MJ");
            return;
          }
          handleCombatMove(cell, me, m, pc, { moveCanvas: moveCanvasEl, layer, lightCanvas });
          return;
        }
        const dx = Math.abs(me.x - cell.x), dy = Math.abs(me.y - cell.y);
        if (dx + dy === 0) return;
        if (Math.max(dx, dy) !== 1) { toast("Cliquez sur une case adjacente pour vous déplacer"); return; }
        if (!passableCell(m, cell.x, cell.y)) { toast("🚫 Passage bloqué"); return; }
        if (occupiedCell(m, cell.x, cell.y, me.id)) { toast("🚫 La case est occupée"); return; }
        me.x = cell.x; me.y = cell.y;
        Store.save();
        MapView.renderTokens(layer, m, session.tokens, {
          respectFog: true, hideInvisible: true, showMonsterHp: session.showMonsterHp,
          selectedId: me.id, spawnId: spawnFlashId,
          turnTokenId: playerTurnTokenId(pc, m), aliasMode: true,
        });
        if (m.light) MapView.renderLighting(lightCanvas, m, session.tokens);
        updateSpatial(m, pc);
        return;
      }
      const cell = MapView.pixelToCell(ev, canvas.getBoundingClientRect());
      if (cell.x < 0 || cell.y < 0 || cell.x >= m.cols || cell.y >= m.rows) return;
      MapView.addPing(session, m, cell.x, cell.y, pc.name);
      MapView.renderPings(pingsLayer, session, m);
      if (window.Sound) Sound.ping();
      toast(`Ping placé en (${cell.x}, ${cell.y})`);
    });
  }

  /* ===== v10 — ambiances spatiales : volume selon la distance du perso ===== */
  function updateSpatial(m, pc) {
    if (!window.Sound || !Sound.setSpatialSources) return;
    try {
      const me = session.tokens.find(t => t.characterId === pc.id && t.mapId === m.id);
      const sources = (session.tokens || [])
        .filter(t => t.mapId === m.id && t.amb && !t.hidden)
        .map(t => {
          const file = Sound.AMBIENCE_FILES[t.amb] || Sound.WEATHER_FILES[t.amb];
          if (!file) return null;
          let vol = 0;
          if (me) {
            const d = Math.max(Math.abs(t.x - me.x), Math.abs(t.y - me.y));
            vol = Math.max(0, 1 - d / 9) * 0.9;
          }
          return { key: t.id, file, vol };
        })
        .filter(Boolean);
      Sound.setSpatialSources(sources);
    } catch (e) {}
  }

  function passableCell(m, x, y) {
    const k = MapView.cellKey(x, y);
    const t = m.terrain[k];
    if (t === "wall") return false;
    if (t === "door" && !(m.openDoors && m.openDoors[k])) return false;
    return true;
  }
  function occupiedCell(m, x, y, exceptId) {
    return session.tokens.some(t => t.mapId === m.id && t.id !== exceptId && !t.hidden && t.x === x && t.y === y);
  }
  function drawMovePath(moveCanvas, m, me, path) {
    if (!moveCanvas) return;
    const w = moveCanvas.parentElement.querySelector("#pl-map-canvas");
    moveCanvas.width = w ? w.width : m.cols * MapView.CELL;
    moveCanvas.height = w ? w.height : m.rows * MapView.CELL;
    const ctx = moveCanvas.getContext("2d");
    ctx.clearRect(0, 0, moveCanvas.width, moveCanvas.height);
    if (!path || !path.length) return;
    const pts = [{ x: me.x, y: me.y }].concat(path).map(c => ({ x: c.x * MapView.CELL + MapView.CELL / 2, y: c.y * MapView.CELL + MapView.CELL / 2 }));
    ctx.strokeStyle = "#f2c14e";
    ctx.fillStyle = "#f2c14e";
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.shadowColor = "rgba(0,0,0,.8)";
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(ang) * 10, b.y + Math.sin(ang) * 10);
    ctx.lineTo(b.x + Math.cos(ang + 2.5) * 12, b.y + Math.sin(ang + 2.5) * 12);
    ctx.lineTo(b.x + Math.cos(ang - 2.5) * 12, b.y + Math.sin(ang - 2.5) * 12);
    ctx.closePath();
    ctx.fill();
  }
  function cancelMovePath(moveCanvas, me) {
    if (!movePath.length) return false;
    movePath = [];
    drawMovePath(moveCanvas, null, me, []);
    return true;
  }
  function handleCombatMove(cell, me, m, pc, canv) {
    const turn = session.combatants[session.combat.turnIndex];
    if (!turn) return;
    const last = movePath[movePath.length - 1];
    const origin = last || { x: me.x, y: me.y };
    if (last && last.x === cell.x && last.y === cell.y) {
      me.x = cell.x; me.y = cell.y;
      turn.moveUsed = (turn.moveUsed || 0) + movePath.reduce((a, s) => a + (s.cost || 1), 0);
      movePath = [];
      drawMovePath(canv.moveCanvas, m, me, []);
      Store.save();
      MapView.renderTokens(canv.layer, m, session.tokens, {
        respectFog: true, hideInvisible: true, showMonsterHp: session.showMonsterHp,
        selectedId: me.id, spawnId: spawnFlashId,
        turnTokenId: playerTurnTokenId(pc, m), aliasMode: true,
      });
      if (m.light) MapView.renderLighting(canv.lightCanvas, m, session.tokens);
      updateSpatial(m, pc);
      if (window.Sound) Sound.step2 ? Sound.step2() : null;
      toast("\ud83d\udeb6 D\u00e9placement valid\u00e9 (" + turn.moveUsed + "/" + speedToCells(pc.speed) + " cases)");
      return;
    }
    const dx = Math.abs(origin.x - cell.x), dy = Math.abs(origin.y - cell.y);
    if (Math.max(dx, dy) !== 1) {
      if (cancelMovePath(canv.moveCanvas, me)) toast("Chemin annul\u00e9");
      return;
    }
    const budget = speedToCells(pc.speed);
    const spent = (turn.moveUsed || 0) + movePath.reduce((a, s) => a + (s.cost || 1), 0);
    const nextCost = m.terrain[MapView.cellKey(cell.x, cell.y)] === "difficult" ? 2 : 1;
    if (spent + nextCost > budget) {
      toast("\ud83c\udfc3 Plus de d\u00e9placement ce tour (" + spent + "/" + budget + " cases)");
      return;
    }
    if (!passableCell(m, cell.x, cell.y)) { toast("\ud83d\udeab Passage bloqu\u00e9"); return; }
    if (occupiedCell(m, cell.x, cell.y, me.id)) { toast("\ud83d\udeab La case est occup\u00e9e"); return; }
    const stepCost = m.terrain[MapView.cellKey(cell.x, cell.y)] === "difficult" ? 2 : 1;
    if (stepCost === 2) toast("\ud83c\udf3f Terrain difficile : cette case co\u00fbte 2 de d\u00e9placement");
    movePath.push({ x: cell.x, y: cell.y, cost: stepCost });
    drawMovePath(canv.moveCanvas, m, me, movePath);
    toast("\u27a1\ufe0f Case " + movePath.length + " : recliquez la m\u00eame case pour valider");
  }

  function renderCombatOverview(pc) {
    const cur = session.combatants[session.combat.turnIndex];
    const myTurnPc = cur && cur.characterId === charId ? session.characters.find(p => p.id === charId) : null;
    const spdMul = (window.GameRules && GameRules.condFx(myTurnPc && myTurnPc.conditions || []).speedMul) || 1;
    const budget = myTurnPc ? Math.floor(speedToCells(myTurnPc.speed) * spdMul) - (cur.moveUsed || 0) : 0;
    const mCur = session.maps.find(mp => mp.id === session.activeMapId) || session.maps[0];
    const meTok = pc && mCur ? session.tokens.find(t => t.characterId === pc.id && t.mapId === mCur.id) : null;
    const targets = meTok && mCur ? session.tokens.filter(t => t.mapId === mCur.id && t.kind === "monster" && !t.hidden && (t.hp || 0) > 0 && Math.max(Math.abs(t.x - meTok.x), Math.abs(t.y - meTok.y)) <= 1) : [];
    const atk = myTurnPc && (myTurnPc.attacks || [])[0];
    const atkHtml = !myTurnPc ? "" : !atk
      ? `<div class="tiny muted">Aucune attaque sur votre fiche.</div>`
      : !targets.length
        ? `<div class="tiny muted">Aucune cible adjacente — approchez-vous pour attaquer.</div>`
        : targets.map(t => `<div class="row" style="gap:.5rem;margin:.25rem 0"><button class="small danger" data-atk="${t.id}" title="Attaque ${esc(atk.name)} (${esc(atk.bonus)}) contre ${esc(t.name)}">⚔️ ${esc(atk.name)} → ${esc(t.name)}</button><span class="tiny muted">CA ${t.ac || 10} · ${esc(atk.damage)} ${esc(atk.dmgType || "")}</span></div>`).join("");
    const rows = session.combatants.map((c, i) => {
      const active = i === session.combat.turnIndex;
      return `<div class="init-row ${active ? "active" : ""}">
        <div class="init-badge">${c.initiative == null ? "—" : c.initiative}</div>
${listIconHTML(c, "👤")}
        <div class="grow">
          <strong>${esc(c.name)}</strong> ${c.characterId === charId ? '<span class="badge blue">vous</span>' : ""}
          <div class="tiny muted">${c.hp <= 0 ? "☠️ à terre" : c.hp + "/" + c.maxHp + " PV"} ${c.conditions.length ? "· " + esc(c.conditions.join(", ")) : ""}</div>
        </div>
      </div>`;
    }).join("");
    const banner = cur ? `<div class="turn-banner ${myTurnPc ? "mine" : ""}">${myTurnPc
      ? `🎯 À vous de jouer, ${esc(myTurnPc.name)} ! <span class="badge gold">🏃 ${budget} case(s) de déplacement restante(s)</span>${cur.dashed ? ' <span class="badge">Dash utilisé</span>' : ' <button class="small" id="pl-dash" title="Action : doublez votre déplacement ce tour (une fois par tour)">🏃 Dash</button>'}`
      : `⏳ Au tour de <strong>${esc(cur.name)}</strong>`}</div>` : "";
    return `<h3 class="mt">⚔️ Ordre d'initiative (round ${session.combat.round})</h3>${banner}
      ${myTurnPc ? `<div class="card mt"><strong>⚔️ Attaque</strong><div class="mt">${atkHtml}</div></div>` : ""}${rows}
      <div class="muted tiny mt">🏃 En combat, cliquez une case adjacente (autant de fois que votre vitesse le permet), puis recliquez la dernière case pour valider. Cliquez votre jeton pour annuler le chemin.</div>`;
  }

  function playerTurnTokenId(pc, m) {
    if (!session.combat || !session.combat.active) return null;
    const cb = session.combatants && session.combatants[session.combat.turnIndex];
    if (!cb || cb.characterId !== pc.id) return null;
    const tk = session.tokens.find(t => t.characterId === pc.id && (!m || t.mapId === m.id));
    return tk ? tk.id : null;
  }
  /* ===== v12 — placement du jeton joueur, Dash, attaque au contact ===== */
  function findFreeCell(m) {
    const cx = Math.floor(m.cols / 2), cy = Math.floor(m.rows / 2);
    for (let r = 0; r < Math.max(m.cols, m.rows); r++) {
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue;
          if (passableCell(m, x, y) && !occupiedCell(m, x, y, null)) return { x, y };
        }
      }
    }
    return null;
  }
  function placeMyToken(m, pc, content) {
    if (session.tokens.some(t => t.characterId === pc.id && t.mapId === m.id)) { toast("Votre jeton est déjà sur cette carte"); return; }
    const cell = findFreeCell(m);
    if (!cell) { toast("🚫 Aucune case libre sur cette carte"); return; }
    session.tokens.push({
      id: Store.uid("tok"), mapId: m.id, x: cell.x, y: cell.y,
      name: pc.name, kind: "pc", characterId: pc.id,
      hp: pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax, maxHp: pc.hpMax, ac: pc.ac || 10,
      icon: pc.icon || "🧝", color: "#4a7fb5", size: 1, monsterId: null,
      conditions: [], showHp: true, hidden: false, prop: false, loot: null,
    });
    spawnFlashId = session.tokens[session.tokens.length - 1].id;
    setTimeout(() => { spawnFlashId = null; }, 1200);
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({ t: Date.now(), icon: "🧝", text: `${pc.name} place son jeton sur ${m.name}` });
    if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
    Store.save();
    toast("🧝 Jeton placé en (" + cell.x + ", " + cell.y + ")");
    renderMap(content, pc);
  }
  function playerAttack(tokenId, pc) {
    const turn = session.combatants[session.combat.turnIndex];
    if (!session.combat.active || !turn || turn.characterId !== pc.id) { toast("⏳ Ce n'est pas votre tour"); return; }
    const atk = (pc.attacks || [])[0];
    if (!atk) { toast("Aucune attaque sur votre fiche"); return; }
    const tk = session.tokens.find(t => t.id === tokenId);
    if (!tk) return;
    const nat = Dice.rollDie(20);
    const bonus = parseInt(String(atk.bonus || "0").replace(/[^0-9+-]/g, ""), 10) || 0;
    const total = nat + bonus;
    const crit = nat === 20, fail = nat === 1;
    const hit = crit || (!fail && total >= (tk.ac || 10));
    let dmg = 0;
    if (hit) {
      dmg = Dice.roll(atk.damage).total;
      if (crit) dmg *= 2;
      tk.hp = Math.max(0, (tk.hp || 0) - dmg);
      const cbt = session.combatants.find(c => c.sourceTokenId === tk.id);
      if (cbt) cbt.hp = tk.hp;
    }
    session.chronicle = session.chronicle || [];
    session.chronicle.unshift({
      t: Date.now(), icon: crit ? "💥" : hit ? "⚔️" : "💨",
      text: crit ? `${pc.name} réalise un COUP CRITIQUE sur ${tk.name} (${atk.name}, ${total}) : ${dmg} dégâts !`
           : hit ? `${pc.name} touche ${tk.name} (${atk.name}, ${total} vs CA ${tk.ac || 10}) : ${dmg} dégâts`
                 : `${pc.name} manque ${tk.name} (${atk.name}, ${total} vs CA ${tk.ac || 10})`,
    });
    if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
    if (tk.hp <= 0) session.chronicle.unshift({ t: Date.now(), icon: "☠️", text: `${tk.name} s'effondre sous les coups de ${pc.name}` });
    Store.save();
    if (typeof window.showDice3D === "function") {
      try { window.showDice3D({ who: pc.name, notation: "1d20" + (bonus >= 0 ? "+" + bonus : String(bonus)), total, crit, fail: fail && !hit }); } catch (e) {}
    }
    const layer = document.getElementById("pl-tokens-layer");
    if (hit && layer && MapView.showDamage) {
      try { MapView.showDamage(layer, tk, -dmg); MapView.hitFlash(layer, tk); } catch (e) {}
    }
    if (window.Sound) { try { Sound.hit(); } catch (e) {} }
    toast(crit ? "💥 Coup critique ! " + dmg + " dégâts"
         : hit ? "⚔️ Touché : " + dmg + " dégâts (" + total + " vs CA " + (tk.ac || 10) + ")"
               : "💨 Raté (" + total + " vs CA " + (tk.ac || 10) + ")");
    renderMain();
  }

  /* ---------- Dés ---------- */

  function renderDice(content, pc) {
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <h3>🎲 Plateau de dés — ${esc(pc.name)}</h3>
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
          <h3 class="mt">📜 Journal des dés (partagé avec le MJ)</h3>
          <div class="roll-log scroll-y" style="max-height:320px"></div>
        </div>
        <div class="panel">
          <h3>🗡️ Attaques rapides</h3>
          <div id="quick-attacks"></div>
          <h3 class="mt">🧪 Tests rapides</h3>
          <div class="row">
            ${["Perception", "Discrétion", "Intuition", "Athlétisme"].map(s => `<button class="small" data-skill="${s}">${s}</button>`).join("")}
          </div>
          <h3 class="mt">🛡️ Sauvegardes</h3>
          <div class="row wrap">
            ${ABILITIES.map(a => `<button class="small" data-save="${a.key}" title="Jet de sauvegarde ${a.name}">${a.short}</button>`).join("")}
          </div>
        </div>
      </div>
    `;
    content.querySelectorAll("[data-die]").forEach(b => b.addEventListener("click", () => rollAndLog(pc, b.dataset.die)));
    content.querySelectorAll("[data-d20]").forEach(b => b.addEventListener("click", () => {
      const r = Dice.d20(b.dataset.d20);
      logRoll(pc, `d20 ${b.dataset.d20}${r.dropped != null ? ` (${r.rolls.join(" vs ")})` : ""}`, r.kept, r.rolls.join(", "), r.kept === 20, r.kept === 1);
      toast(`${b.dataset.d20} : ${r.kept}`);
      renderRollLog(content.querySelector(".roll-log"));
    }));
    const notation = content.querySelector("#dice-notation");
    content.querySelector("#dice-roll").addEventListener("click", () => rollAndLog(pc, notation.value));
    notation.addEventListener("keydown", e => { if (e.key === "Enter") rollAndLog(pc, notation.value); });

    const qa = content.querySelector("#quick-attacks");
    (pc.attacks || []).forEach(at => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div class="grow"><strong>${esc(at.name)}</strong>
          <div class="tiny muted">${at.bonus ? esc(at.bonus) + " pour toucher · " : ""}${esc(at.damage || "")} ${esc(at.dmgType || "")}</div>
        </div>
        ${at.bonus ? `<button class="small" data-t="1">🎯 Toucher</button>` : ""}
        ${at.damage ? `<button class="small" data-d="1">💥 Dégâts</button>` : ""}
      `;
      row.querySelector("[data-t]")?.addEventListener("click", () => {
        const bonus = parseInt(String(at.bonus).replace(/[+\s]/g, ""), 10) || 0;
        const r = Dice.d20();
        logRoll(pc, `Attaque : ${at.name}`, r.kept + bonus, `${r.kept}${Dice.fmtMod(bonus)}`, r.kept === 20, r.kept === 1);
        toast(`${at.name} : ${r.kept} ${Dice.fmtMod(bonus)} = ${r.kept + bonus} pour toucher`);
        renderRollLog(content.querySelector(".roll-log"));
      });
      row.querySelector("[data-d]")?.addEventListener("click", () => rollAndLog(pc, at.damage, `Dégâts : ${at.name}`));
      qa.appendChild(row);
    });

    content.querySelectorAll("[data-skill]").forEach(b => b.addEventListener("click", () => {
      const sk = SKILLS.find(s => s.name === b.dataset.skill);
      if (!sk) return;
      const total = Dice.abilityMod(pc.abilities[sk.ab]) + (pc.skills[sk.name] ? profBonus(pc) : 0);
      const r = Dice.d20();
      logRoll(pc, `${sk.name}`, r.kept + total, `${r.kept}${Dice.fmtMod(total)}`, r.kept === 20, r.kept === 1);
      toast(`${sk.name} : ${r.kept} ${Dice.fmtMod(total)} = ${r.kept + total}`);
      renderRollLog(content.querySelector(".roll-log"));
    }));

    content.querySelectorAll("[data-save]").forEach(b => b.addEventListener("click", () => {
      const a = ABILITIES.find(x => x.key === b.dataset.save);
      if (!a) return;
      const m2 = Dice.abilityMod(pc.abilities[b.dataset.save]);
      const r = Dice.d20();
      logRoll(pc, `Sauvegarde ${a.name}`, r.kept + m2, `${r.kept}${Dice.fmtMod(m2)}`, r.kept === 20, r.kept === 1);
      toast(`Sauvegarde ${a.short} : ${r.kept} ${Dice.fmtMod(m2)} = ${r.kept + m2}`);
      renderRollLog(content.querySelector(".roll-log"));
    }));

    renderRollLog(content.querySelector(".roll-log"));
  }

  function rollAndLog(pc, notation, label) {
    if (!notation) return;
    const r = Dice.roll(notation);
    const crit = notation.includes("d20") && r.parts.some(p => p.kind === "dice" && p.sides === 20 && p.rolls.includes(20));
    const fail = notation.includes("d20") && r.parts.some(p => p.kind === "dice" && p.sides === 20 && p.rolls.includes(1));
    logRoll(pc, label || notation, r.total, r.detail, crit, fail);
    toast(`${label || notation} → ${r.total} ${r.detail}`);
    document.querySelectorAll(".roll-log").forEach(el => renderRollLog(el));
  }

  function logRoll(pc, notation, total, detail, crit, fail) {
    if (typeof window.showDice3D === "function") {
      try { window.showDice3D({ who: pc.name, notation, total, crit: !!crit, fail: !!fail }); } catch (e) {}
    }
    if (window.Sound) {
      if (crit) Sound.crit(); else if (fail) Sound.fail(); else Sound.dice();
    }
    session.diceLog.unshift({
      who: pc.name, notation, total, detail,
      crit: !!crit, fail: !!fail,
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    });
    session.diceLog = session.diceLog.slice(0, 300);
    Store.save();
  }

  /* ---------- Table : chat, handouts, musique ---------- */

  function renderTable(content, pc) {
    const mus = session.music;
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <h3>💬 Chat de table</h3>
          <div id="pl-chat" class="chat-log scroll-y"></div>
          <div class="row mt">
            <input id="pl-chat-input" placeholder="Votre message…" style="flex:1" maxlength="500">
            <button class="small primary" id="pl-chat-send">Envoyer</button>
          </div>
        </div>
        <div class="panel">
          <div class="row-between">
            <h3>📜 Documents du MJ</h3>
            <span class="badge gold" id="pl-time-badge" title="Date de campagne"></span>
          </div>
          <div id="pl-handouts"></div>
          <h3 class="mt">🗒️ Notes du groupe</h3>
          <div id="pn-list" class="scroll-y" style="max-height:180px"></div>
          <div class="row mt">
            <input id="pn-input" placeholder="Ajouter une note partagée…" style="flex:1" maxlength="300">
            <button class="small primary" id="pn-add">Noter</button>
          </div>
          <h3 class="mt">📖 Journal de campagne</h3>
          <div id="pl-quest" class="scroll-y" style="max-height:260px"></div>
          <h3 class="mt">🎵 Ambiance</h3>
          <div id="pl-music"></div>
        </div>
      </div>
    `;
    const logEl = content.querySelector("#pl-chat");
    const input = content.querySelector("#pl-chat-input");
    const sendBtn = content.querySelector("#pl-chat-send");
    const renderChat = () => {
      const msgs = session.chat || [];
      logEl.innerHTML = msgs.length ? "" : `<div class="tiny muted" style="padding:.4rem">Aucun message — dites bonjour à la table !</div>`;
      msgs.forEach(m => {
        const d = document.createElement("div");
        d.className = "chat-msg" + (m.who === "MJ" ? " mj" : "") + (m.who === pc.name ? " me" : "");
        d.innerHTML = `<div class="chat-who">${esc(m.who)}</div><div class="chat-text">${esc(m.text)}</div>`;
        logEl.appendChild(d);
      });
      logEl.scrollTop = logEl.scrollHeight;
    };
    renderChat();
    const send = () => {
      const v = input.value.trim();
      if (!v) return;
      session.chat = session.chat || [];
      session.chat.push({ t: Date.now(), who: pc.name, text: v });
      if (session.chat.length > 200) session.chat = session.chat.slice(-200);
      Store.save();
      input.value = "";
      input.focus();
      renderChat();
    };
    sendBtn.addEventListener("click", send);
    input.addEventListener("keydown", e => { if (e.key === "Enter") send(); });

    session.partyNotes = session.partyNotes || [];
    const pnList = content.querySelector("#pn-list");
    const renderPn = () => {
      pnList.innerHTML = session.partyNotes.length ? "" : `<div class="tiny muted">Aucune note du groupe pour l'instant.</div>`;
      session.partyNotes.forEach(n => {
        const row = document.createElement("div");
        row.className = "chat-msg" + (n.who === "MJ" ? " mj" : "");
        row.innerHTML = `<div class="chat-who">${esc(n.who || "?")}</div><div class="chat-text">${esc(n.text)}</div>`;
        pnList.appendChild(row);
      });
    };
    renderPn();
    const pnAdd = () => {
      const v = content.querySelector("#pn-input").value.trim();
      if (!v) return;
      session.partyNotes.unshift({ t: Date.now(), who: pc.name, text: v });
      if (session.partyNotes.length > 100) session.partyNotes = session.partyNotes.slice(0, 100);
      Store.save();
      content.querySelector("#pn-input").value = "";
      renderPn();
      toast("🗒️ Note ajoutée aux notes du groupe");
    };
    content.querySelector("#pn-add").addEventListener("click", pnAdd);
    content.querySelector("#pn-input").addEventListener("keydown", e => { if (e.key === "Enter") pnAdd(); });

    const hList = content.querySelector("#pl-handouts");
    const handouts = (session.handouts || []).filter(h => h.pushedAt);
    hList.innerHTML = handouts.length ? "" : `<div class="empty">Aucun document partagé pour l'instant.</div>`;
    handouts.forEach(h => {
      const row = document.createElement("div");
      row.className = "list-item clickable";
      row.innerHTML = `
        ${h.kind === "image" && h.content ? `<img class="handout-thumb" src="${esc(h.content)}" alt="">` : `<span class="chron-icon">📜</span>`}
        <div class="grow"><strong>${esc(h.title)}</strong>
          <div class="tiny muted">partagé le ${new Date(h.pushedAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div></div>
        <button class="small">Ouvrir</button>`;
        row.addEventListener("click", () => {
        openModal(esc(h.title), h.kind === "image"
          ? `<div id="handout-fs" style="text-align:center"><img src="${esc(h.content)}" alt="" class="handout-full-img"></div>
             <div class="row mt"><button class="small" id="handout-fs-btn">⛶ Plein écran</button></div>`
          : `<div style="white-space:pre-wrap">${esc(h.content)}</div>`,
        (modal) => {
          const b = modal.querySelector("#handout-fs-btn");
          if (b) b.addEventListener("click", () => {
            const el2 = modal.querySelector("#handout-fs");
            try {
              if (document.fullscreenElement) document.exitFullscreen();
              else if (el2 && el2.requestFullscreen) el2.requestFullscreen().catch(() => {});
            } catch (err) {}
          });
        });
      });
      hList.appendChild(row);
    });

    const quest = content.querySelector("#pl-quest");
    if (quest) {
      const chron = (session.chronicle || []).slice(0, 30);
      quest.innerHTML = chron.length ? "" : `<div class="empty">La chronique est vide pour l'instant.</div>`;
      chron.forEach(e => {
        const d = document.createElement("div");
        d.className = "roll-entry";
        d.innerHTML = `<span class="chron-icon">${e.icon || "•"}</span><div><div class="tiny muted">${new Date(e.t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>${esc(e.text)}</div>`;
        quest.appendChild(d);
      });
    }

    const timeBadge = content.querySelector("#pl-time-badge");
    if (timeBadge) {
      const t = session.time || { day: 1, hour: 8 };
      const phase = (t.hour < 6 || t.hour >= 21) ? "🌙 Nuit" : t.hour < 9 ? "🌅 Aube" : t.hour < 18 ? "☀️ Jour" : "🌇 Crépuscule";
      timeBadge.textContent = `📅 Jour ${t.day} · ${t.hour}h00 — ${phase}`;
    }
    const musBox = content.querySelector("#pl-music");
    if (mus && mus.playing) {
      musBox.innerHTML = `<div class="card" style="border-color:var(--accent,#ffd166)">
        <div class="tiny muted">Le MJ diffuse</div>
        <strong>🎵 ${esc(mus.name)}</strong>
        <div class="row mt"><button class="small primary" id="pl-music-play">▶ Écouter</button></div>
        <div class="row mt"><span class="tiny muted">🔈</span><input type="range" id="pl-music-vol" min="0" max="1" step="0.05" style="flex:1" title="Volume de la musique"></div>
      </div>`;
      musBox.querySelector("#pl-music-play").addEventListener("click", () => playMusic(mus));
      const vol = musBox.querySelector("#pl-music-vol");
      if (vol) {
        try { vol.value = localStorage.getItem("gs-pl-music-vol") || "0.6"; } catch (e) {}
        vol.addEventListener("input", () => {
          try { localStorage.setItem("gs-pl-music-vol", vol.value); } catch (e) {}
          if (audioEl) { try { audioEl.volume = Math.min(1, Math.max(0, +vol.value || 0.6)); } catch (e) {} }
        });
      }
    } else if (mus) {
      musBox.innerHTML = `<div class="tiny muted">⏸ Le MJ a arrêté la musique.</div>`;
      stopMusic();
    } else {
      musBox.innerHTML = `<div class="tiny muted">Aucune musique pour le moment.</div>`;
    }
  }

  /* Suivi de la musique du MJ (appelé à chaque re-render / synchro) */
  let audioEl = null;
  let lastMusicKey = null;

  function playMusic(mus) {
    if (!mus || !window.Audio) return;
    try {
      if (!audioEl) audioEl = new Audio();
      if (!audioEl.src.endsWith(mus.url)) audioEl.src = mus.url;
      audioEl.loop = true;
      let vol = 0.6;
      try { vol = Math.min(1, Math.max(0, parseFloat(localStorage.getItem("gs-pl-music-vol")) || 0.6)); } catch (e) {}
      audioEl.volume = vol;
      audioEl.play().then(() => {
        lastMusicKey = mus.url + "|p|" + (mus.startedAt || 0);
      }).catch(() => {
        toast("🎵 Lecture bloquée par le navigateur : cliquez d'abord sur la page, puis ▶ Écouter");
      });
    } catch (e) {}
  }

  function stopMusic() {
    try { if (audioEl) audioEl.pause(); } catch (e) {}
    lastMusicKey = null;
  }

  function followMusic() {
    const mus = session && session.music;
    if (!mus || !mus.playing) {
      if (lastMusicKey && lastMusicKey !== "off") stopMusic();
      lastMusicKey = "off";
      return;
    }
    const key = mus.url + "|p|" + (mus.startedAt || 0);
    if (key === lastMusicKey) return;
    playMusic(mus);
  }

  /* Notification quand le MJ pousse un handout */
  function checkNewHandouts() {
    const seen = +(localStorage.getItem("gs-handout-seen-" + session.id) || 0);
    const fresh = (session.handouts || []).filter(h => h.pushedAt && h.pushedAt > seen);
    if (!fresh.length) return;
    localStorage.setItem("gs-handout-seen-" + session.id, String(fresh[fresh.length - 1].pushedAt));
    openHandoutPopup(fresh[fresh.length - 1]);
  }

  function openHandoutPopup(h) {
    if (window.Sound) Sound.loot();
    openModal(`📜 ${esc(h.title)}`, `
      ${h.kind === "image"
        ? `<img src="${esc(h.content)}" alt="" style="max-width:100%;border-radius:8px">`
        : `<div style="white-space:pre-wrap">${esc(h.content)}</div>`}
      <div class="muted tiny mt">Document partagé par le MJ — retrouvez-le dans l'onglet 💬 Table.</div>
    `);
  }

  /* ---------- Import de personnage JSON (D&D Beyond, AideDND, maison) ---------- */

  function parseCharacterJSON(txt) {
    const d = JSON.parse(txt);
    if (!d || typeof d !== "object") throw new Error("JSON invalide");
    const num = (v, dflt) => { const n = parseInt(v, 10); return isNaN(n) ? dflt : n; };
    const pick = (o, keys) => { for (const k of keys) if (o && o[k] != null && o[k] !== "") return o[k]; return null; };
    const ab = d.abilities || d.stats || d.characteristics || d.caracteristiques || {};
    const abVal = (keys, dflt) => {
      for (const k of keys) {
        const v = ab[k];
        if (v == null) continue;
        if (typeof v === "object") return num(v.value != null ? v.value : v.score, dflt);
        return num(v, dflt);
      }
      return dflt;
    };
    const pc = createCharacter();
    pc.name = pick(d, ["name", "characterName", "nom"]) || "Héros importé";
    pc.race = pick(d, ["race", "subrace"]) || "—";
    pc.className = pick(d, ["className", "class", "classe"]) || "—";
    pc.level = Math.max(1, Math.min(20, num(pick(d, ["level", "niveau"]), 1)));
    pc.background = pick(d, ["background", "historique"]) || "";
    pc.alignment = pick(d, ["alignment", "alignement"]) || "";
    pc.abilities = {
      for: abVal(["for", "str", "strength", "force"], 10),
      dex: abVal(["dex", "dexterity", "dexterite"], 10),
      con: abVal(["con", "constitution"], 10),
      int: abVal(["int", "intelligence"], 10),
      sag: abVal(["sag", "wis", "wisdom", "sagesse"], 10),
      cha: abVal(["cha", "char", "charisma", "charisme"], 10),
    };
    const conMod = Dice.abilityMod(pc.abilities.con);
    pc.hpMax = num(pick(d, ["hpMax", "hp_max", "maxHp", "max_hp", "hitPointsMax", "hp"]), 8 + conMod + (pc.level - 1) * 5);
    pc.hpCurrent = pc.hpMax;
    pc.ac = num(pick(d, ["ac", "ca", "armorClass"]), 10 + Dice.abilityMod(pc.abilities.dex));
    const icon = pick(d, ["icon", "avatar"]);
    pc.icon = typeof icon !== "string" || !icon ? "🧝"
      : /^(img|asset|portrait):/.test(icon) ? icon
      : (icon.length <= 4 ? icon : "🧝");
    pc.equipment = typeof d.equipment === "string" ? d.equipment : (Array.isArray(d.equipment) ? d.equipment.join(", ") : "");
    pc.features = typeof d.features === "string" ? d.features : (Array.isArray(d.features) ? d.features.join("\n") : "");
    return pc;
  }

  function openImportCharacterModal(done) {
    openModal("⬆️ Importer un personnage (JSON)", `
      <div class="muted tiny" style="margin-bottom:.6rem">Export depuis D&D Beyond, AideDND ou n'importe quel JSON contenant : name, race, class, level, abilities (for/dex/con/int/sag/cha ou str…), hpMax, ac. Les champs absents sont calculés ou laissés par défaut — tout reste modifiable ensuite.</div>
      <input type="file" id="imp-file" accept=".json,application/json" style="width:100%">
      <textarea id="imp-text" rows="7" class="mt" placeholder="…ou collez le JSON ici"></textarea>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Importer";
      ok.addEventListener("click", () => {
        try {
          const pc = parseCharacterJSON(modal.querySelector("#imp-text").value);
          modal.closest(".modal-backdrop").remove();
          if (window.Sound) Sound.loot();
          toast(`⚔️ ${pc.name} importé : ${pc.race} ${pc.className} niv. ${pc.level} — ${pc.hpMax} PV, CA ${pc.ac}`);
          if (done) done(pc);
        } catch (e) {
          toast("Import impossible : JSON invalide (" + e.message + ")", "error");
        }
      });
      modal.querySelector(".modal-actions").prepend(ok);
      modal.querySelector("#imp-file").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => { modal.querySelector("#imp-text").value = String(reader.result); };
        reader.readAsText(file);
      });
    });
  }

  function openLootModal(tk) {
    openModal(`✨ Butin — ${esc(tk.name)}`, `
      <p style="white-space:pre-wrap">${esc(tk.loot)}</p>
      <div class="muted tiny">Répartissez le butin dans le groupe puis inscrivez-le sur vos fiches.</div>
    `, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Ramasser";
      ok.addEventListener("click", () => {
        const me = myChar();
        session.chronicle = session.chronicle || [];
        session.chronicle.unshift({ t: Date.now(), icon: "✨", text: `${me ? me.name : "Un aventurier"} ramasse le butin de ${tk.name}` });
        if (session.chronicle.length > 200) session.chronicle = session.chronicle.slice(0, 200);
        tk.loot = null;
        Store.save();
        modal.closest(".modal-backdrop").remove();
        if (window.Sound) Sound.loot();
        toast("Butin ramassé !");
        renderMain();
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  function renderRollLog(el) {
    if (!el) return;
    el.innerHTML = session.diceLog.length ? "" : `<div class="empty">Aucun lancer</div>`;
    session.diceLog.slice(0, 25).forEach(entry => {
      const d = document.createElement("div");
      d.className = "roll-entry" + (entry.crit ? " crit" : entry.fail ? " fail" : "");
      d.innerHTML = `<span class="muted tiny">${entry.time} · ${esc(entry.who)}</span> <strong>${esc(entry.notation)}</strong> → <span class="roll-total">${entry.total}</span> <span class="muted tiny">${esc(entry.detail || "")}${entry.crit ? " ⭐" : entry.fail ? " 💀" : ""}</span>`;
      el.appendChild(d);
    });
  }

  /* ---------- v15 : Emplacements de sorts (PHB) ---------- */
  function slotsForPc(pc) {
    return window.SpellLibrary ? SpellLibrary.slotsFor(pc.className, pc.level || 1) : [];
  }
  function slotsCardHTML(pc) {
    const rows = slotsForPc(pc);
    if (!rows.length) return "";
    pc.slotUsed = pc.slotUsed || {};
    const used = pc.slotUsed;
    return `
      <div class="tiny muted">✨ Emplacements de sorts <span class="muted tiny">(cliquez pour dépenser / restaurer)</span></div>
      ${rows.map(r => {
        const u = Math.min(used[r.level] || 0, r.max);
        return `<div class="row" style="gap:.35rem;align-items:center;margin:.25rem 0">
          <span class="tiny" style="width:46px">Niv ${r.level}</span>
          ${Array.from({ length: r.max }, (_, i) => `<button class="slot-dot ${i < u ? "used" : ""}" data-slot-lvl="${r.level}" data-slot-i="${i}" title="${i < u ? "Dépensé — cliquez pour restaurer" : "Disponible — cliquez pour dépenser"}"></button>`).join("")}
          <span class="tiny muted">${r.max - u}/${r.max}</span>
        </div>`;
      }).join("")}
      <div class="tiny muted mt">Restauration : repos long (tout) — repos court (Occultiste uniquement).</div>`;
  }
  function bindSlotsCard(content, pc) {
    const card = content.querySelector("#slots-card");
    if (!card) return;
    card.querySelectorAll("[data-slot-lvl]").forEach(b => b.addEventListener("click", () => {
      const lvl = +b.dataset.slotLvl, i = +b.dataset.slotI;
      const row = slotsForPc(pc).find(r => r.level === lvl);
      if (!row) return;
      pc.slotUsed = pc.slotUsed || {};
      const u = pc.slotUsed[lvl] || 0;
      pc.slotUsed[lvl] = i < u ? i : Math.min(u + 1, row.max);
      Store.save();
      card.innerHTML = slotsCardHTML(pc);
      bindSlotsCard(content, pc);
    }));
  }

  /* ---------- Sorts & Attaques ---------- */

  function renderSpells(content, pc) {
    content.innerHTML = `
      <div class="layout-2col">
        <div class="panel">
          <div class="panel-title"><h3>🗡️ Attaques</h3><button class="small primary" id="at-add">+ Ajouter</button></div>
          <div id="at-list"></div>
        </div>
        <div class="panel">
          <div class="panel-title"><h3>✨ Sorts</h3><button class="small primary" id="sp-add">+ Ajouter</button></div>
          <div class="muted tiny mb" style="margin-bottom:.5rem">Suggestions : ${PRESET_SPELLS.slice(0, 4).map(s => `<button class="small" data-spell="${esc(s.name)}">${esc(s.name)}</button>`).join(" ")} <button class="small primary" id="btn-grimoire" title="Bibliothèque SRD complète avec recherche et filtres">📖 Grimoire</button></div>
          <div id="sp-list"></div>
        </div>
      </div>
    `;
    const atList = content.querySelector("#at-list");
    (pc.attacks || []).forEach((at, i) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div class="grow"><strong>${esc(at.name)}</strong>
          <div class="tiny muted">${esc(at.bonus || "")} · ${esc(at.damage || "")} ${esc(at.dmgType || "")}</div></div>
        <button class="small ghost icon" data-up="1">✏️</button>
        <button class="small ghost icon danger" data-del="1">✕</button>
      `;
      row.querySelector("[data-up]").addEventListener("click", () => openAttackEditor(pc, at, i, () => { Store.save(); renderSpells(content, pc); }));
      row.querySelector("[data-del]").addEventListener("click", () => {
        pc.attacks.splice(i, 1); Store.save(); renderSpells(content, pc);
      });
      atList.appendChild(row);
    });
    if (!(pc.attacks || []).length) atList.innerHTML = `<div class="empty">Aucune attaque</div>`;
    content.querySelector("#at-add").addEventListener("click", () => openAttackEditor(pc, null, -1, () => { Store.save(); renderSpells(content, pc); }));

    const spList = content.querySelector("#sp-list");
    (pc.spells || []).forEach((sp, i) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div class="grow"><strong>${esc(sp.name)}</strong> <span class="badge purple">Niv ${sp.level}</span>
          <div class="tiny muted">${esc(sp.note || "")}</div></div>
        <button class="small primary" data-cast="1" title="Lancer : dépense un emplacement, jette l'attaque ou impose la sauvegarde (DD), applique les dégâts — concentration suivie automatiquement">🎲 Lancer</button>
        <button class="small ghost icon danger" data-del="1">✕</button>
      `;
      row.querySelector("[data-cast]").addEventListener("click", () => castSpell(pc, sp, () => { Store.save(); renderSpells(content, pc); }));
      row.querySelector("[data-del]").addEventListener("click", () => {
        pc.spells.splice(i, 1); Store.save(); renderSpells(content, pc);
      });
      spList.appendChild(row);
    });
    if (!(pc.spells || []).length) spList.innerHTML = `<div class="empty">Aucun sort</div>`;
    content.querySelector("#sp-add").addEventListener("click", () => {
      openModal("Ajouter un sort", `
        <div class="grid-2">
          <div class="field"><label>Nom</label><input id="sp-name"></div>
          <div class="field"><label>Niveau</label><input id="sp-level" type="number" value="1" min="0" max="9"></div>
        </div>
        <div class="field mt"><label>Détails</label><textarea id="sp-note" rows="2"></textarea></div>
      `, (modal) => {
        const ok = document.createElement("button");
        ok.className = "primary"; ok.textContent = "Ajouter";
        ok.addEventListener("click", () => {
          pc.spells = pc.spells || [];
          pc.spells.push({
            name: modal.querySelector("#sp-name").value || "Sort",
            level: +modal.querySelector("#sp-level").value || 0,
            note: modal.querySelector("#sp-note").value,
          });
          Store.save(); modal.closest(".modal-backdrop").remove(); renderSpells(content, pc);
        });
        modal.querySelector(".modal-actions").prepend(ok);
      });
    });
    content.querySelectorAll("[data-spell]").forEach(b => b.addEventListener("click", () => {
      const s = PRESET_SPELLS.find(x => x.name === b.dataset.spell);
      if (!s) return;
      pc.spells = pc.spells || [];
      if (!pc.spells.some(x => x.name === s.name)) {
        pc.spells.push({ name: s.name, level: s.level, note: s.note });
        Store.save(); renderSpells(content, pc);
      }
    }));
    const gbtn = content.querySelector("#btn-grimoire");
    if (gbtn) gbtn.addEventListener("click", () => {
      if (!window.SpellLibrary) { toast("⚠️ Grimoire indisponible"); return; }
      SpellLibrary.openGrimoire((sp) => {
        pc.spells = pc.spells || [];
        if (!pc.spells.some(x => x.name === sp.n)) {
          pc.spells.push({ name: sp.n, level: sp.l, note: `${sp.t} · ${sp.r} · ${sp.d} — ${sp.x}` });
          Store.save(); renderSpells(content, pc);
          toast(`✨ ${sp.n} ajouté aux sorts`);
        } else toast("⚠️ Ce sort est déjà dans votre liste");
      });
    });
  }

  function openAttackEditor(pc, at, index, done) {
    const base = at || { name: "", bonus: "+0", damage: "1d6", dmgType: "" };
    openModal(at ? "Modifier l'attaque" : "Nouvelle attaque", `
      <div class="grid-2">
        <div class="field"><label>Nom</label><input id="ae-name" value="${esc(base.name)}" placeholder="Épée longue"></div>
        <div class="field"><label>Bonus (ex +5)</label><input id="ae-bonus" value="${esc(base.bonus)}"></div>
        <div class="field"><label>Dégâts (ex 1d8+3)</label><input id="ae-damage" value="${esc(base.damage)}"></div>
        <div class="field"><label>Type de dégâts</label><input id="ae-type" value="${esc(base.dmgType)}" placeholder="tranchant"></div>
      </div>`, (modal) => {
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Enregistrer";
      ok.addEventListener("click", () => {
        const attack = {
          name: modal.querySelector("#ae-name").value || "Attaque",
          bonus: modal.querySelector("#ae-bonus").value,
          damage: modal.querySelector("#ae-damage").value,
          dmgType: modal.querySelector("#ae-type").value,
        };
        if (index >= 0) pc.attacks[index] = attack;
        else pc.attacks.push(attack);
        Store.save(); modal.closest(".modal-backdrop").remove(); done();
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  /* ---------- Éditeur de fiche (modal complet) ---------- */

  function openSheetEditor(pc, done) {
    openModal(`Fiche — ${esc(pc.name)}`, `
      <div class="grid-3">
        <div class="field"><label>Nom</label><input id="fe-name" value="${esc(pc.name)}"></div>
        <div class="field"><label>Race</label><input id="fe-race" list="fe-races" value="${esc(pc.race)}"><datalist id="fe-races">${RACES.map(r => `<option>${r}</option>`).join("")}</datalist></div>
        <div class="field"><label>Classe</label><input id="fe-class" list="fe-classes" value="${esc(pc.className)}"><datalist id="fe-classes">${CLASSES.map(r => `<option>${r}</option>`).join("")}</datalist></div>
        <div class="field"><label>Niveau</label><input id="fe-level" type="number" min="1" max="20" value="${pc.level || 1}"></div>
        <div class="field"><label>Historique</label><input id="fe-bg" value="${esc(pc.background || "")}"></div>
        <div class="field"><label>Alignement</label><input id="fe-align" value="${esc(pc.alignment || "")}"></div>
        <div class="field"><label>PV max</label><input id="fe-hpmax" type="number" min="1" value="${pc.hpMax}"></div>
        <div class="field"><label>PV actuels</label><input id="fe-hpcur" type="number" min="0" value="${pc.hpCurrent != null ? pc.hpCurrent : pc.hpMax}"></div>
        <div class="field"><label>CA</label><input id="fe-ac" type="number" min="0" value="${pc.ac}"></div>
        <div class="field"><label>Vitesse</label><input id="fe-speed" value="${esc(pc.speed || "9 m")}"></div>
        <div class="field"><label>Bonus init.</label><input id="fe-init" type="number" value="${pc.initMisc || 0}"></div>
        <div class="field"><label>Icône</label>${iconPickerHTML("fe-icon", iconGlyph(pc.icon, "🧝") || "🧝")}</div>
        <div class="field" style="grid-column:1/-1"><label>Portrait personnalisé (facultatif — recadré en carré)</label><input type="file" id="fe-portrait" accept="image/*"></div>
      </div>
      <div class="grid-6 mt">
        ${ABILITIES.map(a => `<div class="field"><label>${a.short}</label><input type="number" id="fe-ab-${a.key}" value="${pc.abilities[a.key]}"></div>`).join("")}
      </div>
      <div class="grid-3 mt">
        <div class="field"><label>Pièces platine</label><input id="fe-pp" type="number" value="${pc.money.pp}"></div>
        <div class="field"><label>Pièces or</label><input id="fe-po" type="number" value="${pc.money.po}"></div>
        <div class="field"><label>Pièces cuivre</label><input id="fe-pc" type="number" value="${pc.money.pc}"></div>
      </div>
      <div class="field mt"><label>Équipement</label><textarea id="fe-equipment" rows="3">${esc(pc.equipment)}</textarea></div>
      <div class="field mt"><label>Traits & capacités</label><textarea id="fe-features" rows="3">${esc(pc.features)}</textarea></div>
      <div class="row mt"><button class="small" id="fe-roll-stats">🎲 Stats aléatoires (4d6, retirez le plus bas)</button></div>
    `, (modal) => {
      let sheetPortrait = null;
      modal.querySelector("#fe-portrait").addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        imageFileToDataURL(file, { square: true, size: 256 }, u => {
          if (!u) { toast("Image illisible — essayez un JPG/PNG"); return; }
          sheetPortrait = u;
          toast("🖼️ Portrait chargé — il remplacera l'icône choisie");
        });
      });
      modal.querySelector("#fe-roll-stats").addEventListener("click", () => {
        ABILITIES.forEach(a => {
          const rolls = [0, 0, 0, 0].map(() => Dice.rollDie(6)).sort((x, y) => y - x);
          modal.querySelector(`#fe-ab-${a.key}`).value = rolls[0] + rolls[1] + rolls[2];
        });
      });
      const ok = document.createElement("button");
      ok.className = "primary"; ok.textContent = "Enregistrer";
      ok.addEventListener("click", () => {
        const v = id => modal.querySelector(id).value;
        pc.name = v("#fe-name") || pc.name;
        pc.race = v("#fe-race"); pc.className = v("#fe-class");
        pc.level = Math.max(1, Math.min(20, +v("#fe-level") || 1));
        pc.background = v("#fe-bg"); pc.alignment = v("#fe-align");
        pc.hpMax = Math.max(1, +v("#fe-hpmax") || 1);
        pc.hpCurrent = Math.max(0, Math.min(pc.hpMax, +v("#fe-hpcur") || 0));
        pc.ac = Math.max(0, +v("#fe-ac") || 10);
        pc.speed = v("#fe-speed"); pc.initMisc = +v("#fe-init") || 0;
        pc.icon = sheetPortrait || v("#fe-icon") || pc.icon;
        ABILITIES.forEach(a => { pc.abilities[a.key] = +v(`#fe-ab-${a.key}`) || 10; });
        pc.money = { pp: +v("#fe-pp") || 0, po: +v("#fe-po") || 0, pc: +v("#fe-pc") || 0 };
        pc.equipment = v("#fe-equipment"); pc.features = v("#fe-features");
        if (done) done();
        modal.closest(".modal-backdrop").remove();
      });
      modal.querySelector(".modal-actions").prepend(ok);
    });
  }

  return { mount, createCharacter, openCharacterWizard, openSheetEditor, openImportCharacterModal, parseCharacterJSON, followMusic, stopMusic };
})();
