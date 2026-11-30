/* ===== sync.js v2 — synchronisation multi-appareils (SSE + diff, sans dépendance) =====
   Actif uniquement quand l'application est servie par server.js (Node).
   - Seules les sessions réellement modifiées sont envoyées (diff par id).
   - Sync.uploadFile(file) téléverse une image/musique sur le serveur (data/uploads/).
   Sans serveur : tout se comporte comme avant (localStorage seul). */
"use strict";

window.Sync = (() => {
  let active = false;
  let es = null;
  let pushTimer = null;
  const clientId = "cl-" + Math.random().toString(36).slice(2, 10);
  const snapshot = {};   // id -> hash de la dernière version poussée

  function hashStr(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h + ":" + s.length;
  }

  function init() {
    if (active || typeof fetch !== "function") return;
    try {
      fetch("/api/ping").then(r => {
        if (!r.ok) throw new Error("no server");
        return r.json();
      }).then(() => {
        active = true;
        if (typeof EventSource === "function") {
          es = new EventSource("/api/events");
          es.onmessage = e => {
            try {
              const d = JSON.parse(e.data);
              window.dispatchEvent(new CustomEvent("sync-update", { detail: d }));
            } catch (err) {}
          };
        }
        patchSave();
        pullInitial();
        window.dispatchEvent(new CustomEvent("sync-ready"));
        console.log("[Sync] Multi-appareils actif (diff par session).");
      }).catch(() => {});
    } catch (e) {}
  }

  /* Au démarrage : récupère les campagnes du serveur (utile pour un nouvel appareil).
     Les sessions existant localement ne sont pas écrasées (l'édition locale gagne). */
  function pullInitial() {
    try {
      fetch("/api/sessions").then(r => r.json()).then(d => {
        if (d && d.data && Array.isArray(d.data.sessions) && d.data.sessions.length) {
          window.dispatchEvent(new CustomEvent("sync-update", {
            detail: { from: "server-pull", type: "sessions", upserts: d.data.sessions },
          }));
        }
      }).catch(() => {});
    } catch (e) {}
  }

  /* Chaque Store.save() local est envoyé au serveur (debounce 400 ms), en diff. */
  function patchSave() {
    if (Store.__syncPatched) return;
    Store.__syncPatched = true;
    const orig = Store.save;
    Store.save = function () {
      const r = orig.apply(this, arguments);
      queuePush();
      return r;
    };
  }

  function queuePush() {
    if (!active) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      try {
        const sessions = Store.listSessions() || [];
        const changed = [];
        for (const s of sessions) {
          const h = hashStr(JSON.stringify(s));
          if (snapshot[s.id] !== h) { snapshot[s.id] = h; changed.push(s); }
        }
        if (!changed.length) return;
        fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ from: clientId, sessions: changed }),
        }).catch(() => {});
      } catch (e) {}
    }, 400);
  }

  /* Téléverse un fichier (image, musique...) sur le serveur.
     Retourne une URL "/uploads/..." via done(url) — null si le serveur est inactif. */
  function uploadFile(file, done) {
    if (!active || !file) { if (done) done(null); return; }
    const safe = String(file.name || "fichier").replace(/[^\w.\-]+/g, "_");
    try {
      fetch("/api/upload?name=" + encodeURIComponent(safe), {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      }).then(r => r.ok ? r.json() : null).then(d => {
        if (done) done(d && d.ok ? d.url : null);
      }).catch(() => { if (done) done(null); });
    } catch (e) { if (done) done(null); }
  }

  return { init, clientId, isActive: () => active, uploadFile };
})();

Sync.init();
