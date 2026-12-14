/* ===== sw.js v13 — cache hors-ligne (PWA) =====
   Les fichiers de l'appli sont servis depuis le cache et rafraîchis en tâche de fond ;
   les données (/api/) et les téléversements (/uploads/) restent toujours en ligne. */
const CACHE = "gs-dnd-v220";
const CORE = [
  "./", "./index.html", "./manifest.json",
  "./css/styles.css",
    "./css/theme-codex.css", "./css/theme-aureus.css",
    "./assets/fonts/ebgaramond-400.woff2", "./assets/fonts/ebgaramond-500.woff2", "./assets/fonts/ebgaramond-600.woff2", "./assets/fonts/ebgaramond-700.woff2", "./assets/fonts/ebgaramond-700i.woff2",
    "./assets/textures/aureus-leather.jpg", "./assets/textures/aureus-velvet.jpg", "./assets/textures/aureus-stone.jpg", "./assets/textures/aureus-parchment.jpg", "./assets/textures/aureus-wood.jpg", "./assets/textures/aureus-gold.jpg", "./assets/textures/aureus-night.jpg",
    "./assets/fonts/inter-400.woff2", "./assets/fonts/inter-500.woff2", "./assets/fonts/inter-600.woff2", "./assets/fonts/inter-700.woff2",
    "./assets/textures/codex-bg.jpg", "./assets/textures/codex-panel.jpg", "./assets/textures/codex-hero.jpg",
    "./assets/fonts/cinzel-decorative.woff2",
    "./assets/img/hero.jpg",
  "./js/srd-monsters.js", "./js/data.js", "./js/campaigns.js", "./js/dice.js", "./js/rules.js", "./js/spells.js", "./js/sound.js", "./js/storage.js",
  "./js/sync.js", "./js/auth.js", "./js/map.js", "./js/dm.js", "./js/player.js",
  "./js/uiicons.js", "./js/voice.js", "./js/scenes.js", "./js/app.js",
  "./assets/fonts/cinzel.woff2", "./assets/fonts/imfell-normal.woff2",
  "./assets/fonts/imfell-italic.woff2",
  "./assets/textures/parch.jpg", "./assets/textures/wood.jpg",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(deleted => {
        if (deleted.some(Boolean)) {
          return self.clients.matchAll({ includeUncontrolled: true }).then(cs =>
            cs.forEach(c => { try { c.postMessage({ type: "sw-updated" }); } catch (err) {} })
          );
        }
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/uploads/")) return;

  const page = url.pathname === "/" || url.pathname.endsWith("/index.html");
  if (page) {
    /* Page : réseau d'abord (nouvelle version dès qu'elle est publiée), cache en secours. */
    e.respondWith(
      fetch(req).then(res => {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
        return res;
      }).catch(() => caches.match(req).then(h => h || caches.match("./index.html")))
    );
    return;
  }

  /* Assets : cache d'abord, rafraîchissement silencieux derrière. */
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
