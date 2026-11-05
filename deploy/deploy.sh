#!/usr/bin/env bash
# Ships the source to the server and (re)builds the stack there.
# Usage: SERVER=ubuntu@<server-ip> ./deploy/deploy.sh
set -euo pipefail
SERVER="${SERVER:?set SERVER=user@host}"
REMOTE_DIR="${REMOTE_DIR:-/opt/mittimoney}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

rsync -az --delete \
  --exclude .git --exclude node_modules --exclude dist --exclude target --exclude data --exclude .env --exclude geoip --exclude graphify-out --exclude CLAUDE.md \
  "$ROOT/" "$SERVER:$REMOTE_DIR/"

ssh "$SERVER" "cd $REMOTE_DIR && test -f .env || { echo 'Missing $REMOTE_DIR/.env — copy .env.example and fill it in'; exit 1; }; \
  docker compose up -d --build --remove-orphans && docker image prune -f >/dev/null && docker compose ps"
