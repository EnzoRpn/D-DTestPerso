/* ===== server.js — serveur optionnel multi-appareils (Node, zéro dépendance) =====
   Sert l'application ET synchronise les campagnes entre appareils (SSE).
   Lancement :  node server.js [port]   (port par défaut : 4242)
   Sans ce serveur, l'application reste 100 % fonctionnelle via python3 -m http.server. */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = parseInt(process.argv[2], 10) || 4242;
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
};

let sessionsData = { sessions: [], globalDiceLog: [] };
let loaded = false;
const clients = new Set();

function loadData() {
  if (loaded) return;
  loaded = true;
  try { sessionsData = JSON.parse(fs.readFileSync(path.join(ROOT, "data-sessions.json"), "utf8")); } catch (e) {}
}

function saveData() {
  try { fs.writeFileSync(path.join(ROOT, "data-sessions.json"), JSON.stringify(sessionsData)); } catch (e) {}
}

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
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(buf);
  });
}

function readBody(req, cb) {
  let body = "";
  req.on("data", c => { body += c; if (body.length > 20 * 1024 * 1024) req.destroy(); });
  req.on("end", () => cb(body));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/ping") {
    loadData();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, devices: clients.size, sessions: sessionsData.sessions.length }));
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

  if (url.pathname === "/api/sessions") {
    loadData();
    if (req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ from: "server", type: "sessions", data: sessionsData }));
      return;
    }
    if (req.method === "POST") {
      readBody(req, body => {
        try {
          const parsed = JSON.parse(body);
          if (parsed && parsed.data && Array.isArray(parsed.data.sessions)) {
            sessionsData = parsed.data;
            saveData();
            broadcast({ from: parsed.from || "?", type: "sessions", data: sessionsData });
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

  /* Fichiers statiques */
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end("403"); return;
  }
  sendFile(res, filePath);
});

setInterval(() => {
  for (const res of clients) { try { res.write(": keepalive\n\n"); } catch (e) {} }
}, 25000);

server.listen(PORT, () => {
  console.log(`\n  \ud83d\udc09 Griffes & Sortilèges — serveur multi-appareils`);
  console.log(`  Local   : http://localhost:${PORT}/`);
  console.log(`  Réseau  : http://<votre-ip>:${PORT}/  (autres appareils sur le même Wi-Fi)`);
  console.log(`  Les données sont partagées en direct (SSE) et mises en miroir dans data-sessions.json\n`);
});
