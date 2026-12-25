#!/usr/bin/env bash
# Demarre un MongoDB local (replica set rs0) si le port n'est pas deja utilise.
# Usage : start-mongo.sh [port] [dossier]
# N'echoue jamais : si mongod n'est pas installe, on suppose que MongoDB tourne
# ailleurs (Docker, Atlas...) et le serveur affichera l'erreur de connexion.
PORT="${1:-27018}"
DIR="${2:-$(cd "$(dirname "$0")/.." && pwd)/.mongors}"
URL="mongodb://127.0.0.1:$PORT/?directConnection=true"

# MONGODB_URI (variable ou .env) vise un autre serveur : rien a demarrer ici.
if [ $# -eq 0 ]; then
  URI="${MONGODB_URI:-$(grep -s '^MONGODB_URI=' "$(dirname "$0")/../.env")}"
  case "$URI" in ""|*:27018*) ;; *) exit 0 ;; esac
fi

command -v mongod >/dev/null && command -v mongosh >/dev/null || exit 0

ping_mongo() { mongosh "$URL" --quiet --eval 'db.runCommand({ ping: 1 })' >/dev/null 2>&1; }

if ! ping_mongo; then
  mkdir -p "$DIR/db"
  mongod --dbpath "$DIR/db" --port "$PORT" --replSet rs0 --bind_ip 127.0.0.1 \
    --fork --logpath "$DIR/mongod.log" >/dev/null 2>&1 \
    || echo "MongoDB n'a pas demarre, voir $DIR/mongod.log" >&2
fi

# Initialise le replica set au premier lancement, puis attend l'election du primaire.
mongosh "$URL" --quiet --eval "
  try { rs.status() } catch (e) { rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:$PORT' }] }) }
  for (let i = 0; i < 40 && !db.hello().isWritablePrimary; i++) sleep(250);
" >/dev/null 2>&1
exit 0
