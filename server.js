/* ===== server.js v2 — serveur multi-appareils (Node, zéro dépendance npm) =====
   Sert l'application ET synchronise les campagnes entre appareils (SSE + diff).
   - SQLite (node:sqlite, intégré à Node) avec repli automatique sur fichier JSON
   - Images / musiques stockées sur disque : POST /api/upload -> data/uploads/
   - Synchro par diff : seules les sessions modifiées voyagent (idéal 4 PJ + MJ)
   Lancement :  node server.js [port]   (port par défaut : 4242)
   Docker/CasaOS : le dossier /app/data (volume) contient la base et les fichiers. */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = parseInt(process.argv[2], 10) || parseInt(process.env.PORT, 10) || 4242;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const JSON_FALLBACK = path.join(DATA_DIR, "data-sessions.json");
const MAX_BODY = 20 * 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
};

/* ===== Stockage : SQLite si disponible, sinon fichier JSON ===== */
let db = null;          // DatabaseSync ou null
let jsonStore = { sessions: [], globalDiceLog: [] };
let jsonDirty = false;
let storageMode = "json";

function initStore() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
  try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) {}
  try {
    const { DatabaseSync } = require("node:sqlite");
    const file = path.join(DATA_DIR, "sessions.db");
    const existing = fs.existsSync(file);
    db = new DatabaseSync(file);
    db.exec("CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)");
    storageMode = "sqlite";
    /* Migration : si la base est neuve mais qu'un vieux JSON existe, on l'absorbe. */
    if (!existing) {
      try {
        const legacy = JSON.parse(fs.readFileSync(JSON_FALLBACK, "utf8"));
        if (legacy && Array.isArray(legacy.sessions)) {
          const ins = db.prepare("INSERT OR REPLACE INTO sessions (id, data, updated) VALUES (?, ?, ?)");
          for (const s of legacy.sessions) ins.run(s.id, JSON.stringify(s), Date.now());
        }
      } catch (e) {}
    }
  } catch (e) {
    db = null;
    storageMode = "json";
    try { jsonStore = JSON.parse(fs.readFileSync(JSON_FALLBACK, "utf8")); } catch (e2) {}
    if (!jsonStore.sessions) jsonStore.sessions = [];
    if (!jsonStore.globalDiceLog) jsonStore.globalDiceLog = [];
  }
  if (storageMode === "json") console.log("[stockage] Fichier JSON (node:sqlite indisponible) : " + JSON_FALLBACK);
  else console.log("[stockage] SQLite : " + path.join(DATA_DIR, "sessions.db"));
}

function loadSessions() {
  if (db) {
    try {
      const rows = db.prepare("SELECT id, data FROM sessions").all();
      return rows.map(r => { try { return JSON.parse(r.data); } catch (e) { return null; } }).filter(Boolean);
    } catch (e) { return []; }
  }
  return jsonStore.sessions;
}

/* Mise à jour par diff : remplace uniquement les sessions dont l'id est présent. */
function upsertSessions(list) {
  let count = 0;
  if (db) {
    const ins = db.prepare("INSERT OR REPLACE INTO sessions (id, data, updated) VALUES (?, ?, ?)");
    const del = db.prepare("DELETE FROM sessions WHERE id = ?");
    for (const s of list) {
      if (!s || !s.id) continue;
      if (s.__deleted) { try { del.run(s.id); } catch (e) {} continue; }
      try { ins.run(s.id, JSON.stringify(s), Date.now()); count++; } catch (e) {}
    }
  } else {
    for (const s of list) {
      if (!s || !s.id) continue;
      const i = jsonStore.sessions.findIndex(x => x.id === s.id);
      if (s.__deleted) { if (i >= 0) { jsonStore.sessions.splice(i, 1); count++; } continue; }
      if (i >= 0) jsonStore.sessions[i] = s; else jsonStore.sessions.push(s);
      count++;
    }
    jsonDirty = true;
  }
  return count;
}

function persistJson() {
  if (db || !jsonDirty) return;
  try { fs.writeFileSync(JSON_FALLBACK, JSON.stringify(jsonStore)); jsonDirty = false; } catch (e) {}
}

/* ===== SSE ===== */
const clients = new Set();
function broadcast(obj) {
  const payload = `data: ${JSON.stringify(obj)}\n\n`;
  for (const res of clients) {
    try { res.write(payload); } catch (e) {}
  }
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 — introuvable");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    res.end(buf);
  });
}

function readBody(req, cb) {
  const chunks = [];
  let size = 0;
  let dead = false;
  req.on("data", c => {
    size += c.length;
    if (size > MAX_BODY) { dead = true; req.destroy(); return; }
    chunks.push(c);
  });
  req.on("end", () => { if (!dead) cb(Buffer.concat(chunks)); });
  req.on("error", () => {});
}

/* ===== Uploads (images / musiques) stockés sur le disque du serveur ===== */
const UPLOAD_EXT = ["jpg", "jpeg", "png", "gif", "webp", "mp3", "ogg", "oga", "wav", "m4a", "mp4"];

function handleUpload(req, res, url) {
  const raw = (url.searchParams.get("name") || "fichier.bin").replace(/[^\w.\-]+/g, "_");
  const ext = (raw.split(".").pop() || "").toLowerCase();
  if (!UPLOAD_EXT.includes(ext)) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Type de fichier non autorisé" }));
    return;
  }
  readBody(req, buf => {
    if (!buf || !buf.length) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Fichier vide" }));
      return;
    }
    const uid = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    const name = uid + "." + ext;
    try {
      fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, url: "/uploads/" + name }));
    } catch (e) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Écriture impossible" }));
    }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/ping") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, devices: clients.size, sessions: loadSessions().length, storage: storageMode }));
    return;
  }

  if (url.pathname === "/api/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write("retry: 3000\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  if (url.pathname === "/api/upload" && req.method === "POST") {
    handleUpload(req, res, url);
    return;
  }

  /* Signalisation WebRTC (vocal de table) : relayé à tous les clients via SSE.
     Le filtrage par destinataire se fait côté client (champ "to"). */
  if (url.pathname === "/api/signal" && req.method === "POST") {
    readBody(req, body => {
      try {
        const d = JSON.parse(body.toString("utf8"));
        broadcast({ from: d.from || "?", type: "signal", to: d.to || "*", name: d.name || "", data: d.data || {} });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (url.pathname === "/api/sessions") {
    if (req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ from: "server", type: "sessions", data: { sessions: loadSessions(), globalDiceLog: [] } }));
      return;
    }
    if (req.method === "POST") {
      readBody(req, body => {
        try {
          const parsed = JSON.parse(body.toString("utf8"));
          let upserts = [];
          /* Nouveau format (v7) : { from, sessions: [...] } -> diff par id */
          if (parsed && Array.isArray(parsed.sessions)) upserts = parsed.sessions;
          /* Ancien format (v6) : { from, data: { sessions: [...] } } -> traité aussi en diff */
          else if (parsed && parsed.data && Array.isArray(parsed.data.sessions)) upserts = parsed.data.sessions;
          if (upserts.length) {
            upsertSessions(upserts);
            persistJson();
            broadcast({ from: parsed.from || "?", type: "sessions", upserts });
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true }));
        } catch (e) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "JSON invalide" }));
        }
      });
      return;
    }
  }

  /* Fichiers statiques + fichiers téléversés */
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  let baseDir, filePath;
  if (rel.startsWith("/uploads/")) {
    baseDir = UPLOAD_DIR;
    filePath = path.normalize(path.join(UPLOAD_DIR, rel.slice("/uploads/".length)));
  } else {
    baseDir = ROOT;
    filePath = path.normalize(path.join(ROOT, rel));
  }
  if (!filePath.startsWith(baseDir)) {
    res.writeHead(403); res.end("403"); return;
  }
  sendFile(res, filePath);
});

setInterval(() => {
  for (const res of clients) { try { res.write(": keepalive\n\n"); } catch (e) {} }
}, 25000);

initStore();

server.listen(PORT, () => {
  console.log(`\n  \ud83d\udc09 Griffes & Sortilèges v7 — serveur multi-appareils`);
  console.log(`  Local   : http://localhost:${PORT}/`);
  console.log(`  Réseau  : http://<votre-ip>:${PORT}/  (autres appareils sur le même Wi-Fi)`);
  console.log(`  Stockage : ${storageMode === "sqlite" ? "SQLite (" + path.join(DATA_DIR, "sessions.db") + ")" : JSON_FALLBACK}`);
  console.log(`  Fichiers (images, musiques) : ${UPLOAD_DIR}/`);
  console.log(`  Les données sont partagées en direct (SSE) — synchro par diff, économe en bande passante.\n`);
});
