# ===== Dockerfile — Griffes & Sortilèges v7 (CasaOS / Docker) =====
# Image minimale : Node 24 (node:sqlite est stable à partir de cette version).
# Les données (base SQLite + images/musiques téléversées) vivent dans /app/data,
# à monter en volume pour survivre aux mises à jour.
FROM node:24-alpine

WORKDIR /app

COPY index.html server.js README.md ./
COPY js ./js
COPY css ./css
COPY assets ./assets

ENV DATA_DIR=/app/data
VOLUME /app/data

EXPOSE 4242

CMD ["node", "server.js", "4242"]
