/* ===== sync.js — synchronisation multi-appareils (SSE, sans dépendance) =====
   Actif uniquement quand l'application est servie par server.js (Node).
   Sans serveur : tout se comporte comme avant (localStorage seul). */
"use strict";

window.Sync = (() => {
  let active = false;
  let es = null;
  let pushTimer = null;
  const clientId = "cl-" + Math.random().toString(36).slice(2, 10);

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
        window.dispatchEvent(new CustomEvent("sync-ready"));
        console.log("[Sync] Multi-appareils actif — les changements sont partagés entre onglets/appareils.");
      }).catch(() => {});
    } catch (e) {}
  }

  /* Chaque Store.save() local est envoyé au serveur (debounce 400 ms). */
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
        fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ from: clientId, data: Store.exportAll() }),
        }).catch(() => {});
      } catch (e) {}
    }, 400);
  }

  return { init, clientId, isActive: () => active };
})();

Sync.init();
