#!/usr/bin/env bash
# Brinca · servidor local
# Uso:  ./start.sh        → http://127.0.0.1:8080
#       PORT=9000 ./start.sh

set -eu

PORT="${PORT:-8080}"
cd "$(dirname "$0")"

echo "Brinca → http://127.0.0.1:$PORT/"

if command -v xdg-open >/dev/null 2>&1; then
  ( sleep 1; xdg-open "http://127.0.0.1:$PORT/" >/dev/null 2>&1 || true ) &
fi

if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v node >/dev/null 2>&1; then
  exec npx --yes serve -l "$PORT" .
else
  echo "Hace falta python3 o node." >&2
  exit 1
fi
