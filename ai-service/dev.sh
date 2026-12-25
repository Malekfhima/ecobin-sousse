#!/usr/bin/env bash
# Lance le service IA en local (port 8100), avec la base configuree dans backend/.env.
cd "$(dirname "$0")" || exit 1
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt; } || exit 1
read_env() { grep -s "^$1=" ../backend/.env | head -1 | cut -d= -f2- | sed -E "s/^([\"'])(.*)\1$/\2/"; }
export MONGODB_URI="${MONGODB_URI:-$(read_env MONGODB_URI)}" MONGODB_DB="${MONGODB_DB:-$(read_env MONGODB_DB)}"
export FULL_THRESHOLD="${FULL_THRESHOLD:-$(read_env FULL_THRESHOLD)}"
[ -n "$FULL_THRESHOLD" ] || export FULL_THRESHOLD=80
[ -n "$MONGODB_DB" ] || export MONGODB_DB=smartwaste
# En developpement, on peut essayer l'IA avant d'avoir assez de mesures reelles.
export AI_ALLOW_SYNTHETIC="${AI_ALLOW_SYNTHETIC:-true}"
exec .venv/bin/uvicorn --factory app.main:create_app --host 127.0.0.1 --port "${AI_PORT:-8100}"
