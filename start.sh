#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f frontend/dist/index.html ]]; then
  echo "Building the frontend…"
  npm --prefix frontend install
  npm --prefix frontend run build
fi

exec python3 -m uvicorn app.main:app --host 0.0.0.0 --port 48217
