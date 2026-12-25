#!/usr/bin/env bash
# Lance le service d'analyse IA (port 8100) en arriere-plan s'il ne tourne pas deja.
# N'echoue jamais : sans lui, l'application fonctionne avec les derniers resultats enregistres.
AI_DIR="$(cd "$(dirname "$0")/../../ai-service" 2>/dev/null && pwd)" || exit 0

# AI_SERVICE_URL (variable ou .env) vise un autre serveur : rien a demarrer ici.
URI="${AI_SERVICE_URL:-$(grep -s '^AI_SERVICE_URL=' "$(dirname "$0")/../.env" | cut -d= -f2-)}"
case "$URI" in ""|*localhost:8100*|*127.0.0.1:8100*) ;; *) exit 0 ;; esac

command -v python3 >/dev/null || { echo "Python 3 absent : analyse IA non demarree." >&2; exit 0; }
(exec 3<>/dev/tcp/127.0.0.1/8100) 2>/dev/null && exit 0

setsid nohup bash "$AI_DIR/dev.sh" >"$AI_DIR/ai.log" 2>&1 </dev/null &
echo "Analyse IA : demarrage en arriere-plan (journal : ai-service/ai.log)"
exit 0
