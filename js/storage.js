/* ===== storage.js — persistance localStorage + export/import ===== */
"use strict";

const Store = (() => {
  const KEY = "gs-dnd-sessions";
  const BACKUPS_KEY = "gs-dnd-backups";
  const BACKUP_INTERVAL = 12 * 3600 * 1000; // auto toutes les 12 h
  let cache = null;

  function migrateSession(s) {
    if (s.owner === undefined) s.owner = null;
    if (!Array.isArray(s.pings)) s.pings = [];
    if (s.showMonsterHp === undefined) s.showMonsterHp = true;
    if (!Array.isArray(s.characters)) s.characters = [];
    if (!Array.isArray(s.bestiary)) s.bestiary = [];
    if (!Array.isArray(s.combatants)) s.combatants = [];
    if (!s.combat || typeof s.combat !== "object") s.combat = { active: false, round: 0, turnIndex: 0 };
    if (typeof s.combat.turnIndex !== "number") s.combat.turnIndex = 0;
    if (Array.isArray(s.combatants)) s.combatants.forEach(c => { if (typeof c.moveUsed !== "number") c.moveUsed = 0; });
    if (!Array.isArray(s.diceLog)) s.diceLog = [];
    if (s.activeMapId === undefined) s.activeMapId = null;
    if (typeof s.notes !== "string") s.notes = "";
    if (!Array.isArray(s.tokens)) s.tokens = [];
    s.tokens.forEach(t => {
      if (t.showHp === undefined) t.showHp = t.kind === "pc";
      if (t.prop === undefined) t.prop = false;
      if (t.vision === undefined) t.vision = 6;
      if (!Array.isArray(t.conditions)) t.conditions = [];
    });
    if (!Array.isArray(s.maps)) s.maps = [];
    s.maps.forEach(m => {
      if (!m.theme) m.theme = "donjon";
      if (!m.weather) m.weather = "jour";
      if (m.light === undefined) m.light = true;
      if (m.bg === undefined) m.bg = null;
      if (!("bgUrl" in m)) m.bgUrl = null;
      if (!Array.isArray(m.zones)) m.zones = [];
      if (!m.openDoors || typeof m.openDoors !== "object") m.openDoors = {};
    });
    if (!Array.isArray(s.chat)) s.chat = [];
    if (!Array.isArray(s.chronicle)) s.chronicle = [];
    if (!Array.isArray(s.handouts)) s.handouts = [];
    if (!Array.isArray(s.musicLib)) s.musicLib = [];
    if (s.music === undefined) s.music = null;
    if (!Array.isArray(s.npcs)) s.npcs = [];
    if (!s.time || typeof s.time !== "object") s.time = { day: 1, hour: 8 };
    if (s.musicChain === undefined) s.musicChain = false;
    return s;
  }

  function loadAll() {
    if (cache) return cache;
    try {
      cache = JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      cache = {};
    }
    if (!cache.sessions) cache.sessions = [];
    if (!cache.globalDiceLog) cache.globalDiceLog = [];
    cache.sessions.forEach(migrateSession);
    maybeAutoBackup();
    return cache;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch (e) {
      /* Quota dépassé (grandes cartes/images en base64) : signaler au lieu de casser le flux */
      if (!window.__gsQuotaWarned) {
        window.__gsQuotaWarned = true;
        try {
          if (typeof toast === "function") toast("⚠️ Stockage local plein — utilisez les téléversements serveur (images) ou exportez vos campagnes.", "error");
        } catch (err) {}
      }
    }
  }

  /* ===== Sauvegardes horodatées (max 8, auto toutes les 12 h) ===== */
  function backupAll(label) {
    try {
      const list = JSON.parse(localStorage.getItem(BACKUPS_KEY) || "[]");
      list.unshift({ id: uid("bk"), t: Date.now(), label: label || "manuel", data: JSON.parse(JSON.stringify(cache)) });
      while (list.length > 8) list.pop();
      localStorage.setItem(BACKUPS_KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }

  function maybeAutoBackup() {
    try {
      const list = JSON.parse(localStorage.getItem(BACKUPS_KEY) || "[]");
      const lastAuto = list.find(b => b.label === "auto");
      if (!lastAuto || Date.now() - lastAuto.t > BACKUP_INTERVAL) backupAll("auto");
    } catch (e) {}
  }

  function listBackups() {
    try { return JSON.parse(localStorage.getItem(BACKUPS_KEY) || "[]"); } catch (e) { return []; }
  }

  function restoreBackup(id) {
    const b = listBackups().find(x => x.id === id);
    if (!b) return false;
    localStorage.setItem(KEY, JSON.stringify(b.data));
    cache = null;
    loadAll();
    return true;
  }

  function deleteBackup(id) {
    try {
      const list = listBackups().filter(b => b.id !== id);
      localStorage.setItem(BACKUPS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  /* ===== Export/import complet (synchronisation multi-appareils) ===== */
  function exportAll() {
    return JSON.parse(JSON.stringify(loadAll()));
  }

  function importAll(data) {
    if (!data || !Array.isArray(data.sessions)) return false;
    cache = data;
    if (!cache.globalDiceLog) cache.globalDiceLog = [];
    cache.sessions.forEach(migrateSession);
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
    return true;
  }

  /* Fusion par id (synchro v7) : seules les sessions reçues sont remplacées.
     - __deleted -> la session est retirée localement
     - une session identique n'est pas réécrite (évite les re-rendus inutiles)
     Retourne true si quelque chose a changé. */
  function importSessions(upserts) {
    if (!Array.isArray(upserts) || !upserts.length) return false;
    const all = loadAll();
    let changed = false;
    for (const up of upserts) {
      if (!up || !up.id) continue;
      const i = all.sessions.findIndex(s => s.id === up.id);
      if (up.__deleted) {
        if (i >= 0) { all.sessions.splice(i, 1); changed = true; }
        continue;
      }
      migrateSession(up);
      if (i >= 0) {
        if (JSON.stringify(all.sessions[i]) === JSON.stringify(up)) continue;
        all.sessions[i] = up;
      } else {
        all.sessions.push(up);
      }
      changed = true;
    }
    if (changed) save();
    return changed;
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function listSessions() {
    return loadAll().sessions;
  }

  function getSession(id) {
    return loadAll().sessions.find(s => s.id === id) || null;
  }

  function createSession(name) {
    const s = {
      id: uid("sess"),
      name: name || "Nouvelle campagne",
      createdAt: new Date().toISOString(),
      maps: [],
      tokens: [],
      characters: [],
      bestiary: [],
      notes: "",
      combat: { active: false, round: 0, turnIndex: 0 },
      combatants: [],
      diceLog: [],
      activeMapId: null,
      pings: [],
      showMonsterHp: true,
      chat: [],
      chronicle: [],
      handouts: [],
      musicLib: [],
      music: null,
      npcs: [],
      time: { day: 1, hour: 8 },
      musicChain: false,
      owner: localStorage.getItem("gs-current-user") || null,
    };
    const map = createMapObject("Salle du départ", 30, 20);
    s.maps.push(map);
    s.activeMapId = map.id;
    loadAll().sessions.push(s);
    save();
    return s;
  }

  function createMapObject(name, cols, rows) {
    return { id: uid("map"), name: name || "Nouvelle carte", cols: cols || 30, rows: rows || 20, terrain: {}, fog: {}, theme: "donjon" };
  }

  function deleteSession(id) {
    const all = loadAll();
    all.sessions = all.sessions.filter(s => s.id !== id);
    save();
  }

  function updateSession(id, mutator) {
    const s = getSession(id);
    if (!s) return null;
    mutator(s);
    save();
    return s;
  }

  /* Import / export JSON */
  function exportSession(id) {
    const s = getSession(id);
    if (!s) return;
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${s.name.replace(/[^\w\-]+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importSession(json) {
    try {
      const data = typeof json === "string" ? JSON.parse(json) : json;
      if (!data || typeof data !== "object" || !data.name) throw new Error("Fichier invalide");
      data.id = uid("sess");
      data.createdAt = new Date().toISOString();
      data.owner = null;
      migrateSession(data);
      loadAll().sessions.push(data);
      save();
      return data;
    } catch (e) {
      toast("Import impossible : " + e.message, "error");
      return null;
    }
  }

  return {
    loadAll, save, uid, listSessions, getSession, createSession,
    createMapObject, deleteSession, updateSession, exportSession, importSession,
    backupAll, listBackups, restoreBackup, deleteBackup, exportAll, importAll, importSessions,
  };
})();

/* ===== Toast ===== */
function toast(msg, type) {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast" + (type === "error" ? " error" : "");
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; }, 2600);
  setTimeout(() => el.remove(), 3000);
}

/* ===== Modal helper ===== */
function openModal(title, contentHTML, onMount) {
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  const plainTitle = String(title).replace(/<[^>]*>/g, "").replace(/&[a-z]+;/gi, " ").replace(/[<>&"]/g, "").trim() || "Fen\u00eatre";
  backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${plainTitle}"><h2>${title}</h2><div class="modal-body">${contentHTML}</div><div class="modal-actions"><button class="ghost" data-close>Annuler</button></div></div>`;
  const prevFocus = document.activeElement;
  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    backdrop.remove();
    if (prevFocus && prevFocus.isConnected) { try { prevFocus.focus(); } catch (e) { /* ignore */ } }
  };
  const onKey = e => {
    if (!backdrop.isConnected) { document.removeEventListener("keydown", onKey, true); return; }
    if (e.key !== "Escape") return;
    const stack = document.querySelectorAll(".modal-backdrop");
    if (stack[stack.length - 1] === backdrop) { e.stopPropagation(); close(); }
  };
  backdrop.__gsClose = close;
  document.addEventListener("keydown", onKey, true);
  backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });
  backdrop.querySelector("[data-close]").addEventListener("click", close);
  document.body.appendChild(backdrop);
  try { backdrop.querySelector("[data-close]").focus(); } catch (e) { /* ignore */ }
  if (onMount) onMount(backdrop.querySelector(".modal"), backdrop);
  return backdrop;
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function hpPercent(cur, max) {
  if (!max) return 0;
  return Math.max(0, Math.min(100, (cur / max) * 100));
}
