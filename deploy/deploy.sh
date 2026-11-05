#!/usr/bin/env bash
# Fallback for when GitHub Actions is unavailable: ships this working copy to the server and rebuilds the stack.
# The normal route is the Production workflow. The site's build badge shows "manual" after this.
# Usage: SERVER=ubuntu@<server-ip> ./deploy/deploy.sh
set -euo pipefail
SERVER="${SERVER:?set SERVER=user@host}"
REMOTE_DIR="${REMOTE_DIR:-/opt/mittimoney}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SHA="$(git -C "$ROOT" rev-parse --short=7 HEAD)"
TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

rsync -az --delete --exclude-from="$ROOT/deploy/rsync-excludes" "$ROOT/" "$SERVER:$REMOTE_DIR/"

ssh "$SERVER" "cd $REMOTE_DIR && test -f .env || { echo 'Missing $REMOTE_DIR/.env — copy .env.example and fill it in'; exit 1; }; \
  BUILD_NUMBER=manual BUILD_SHA=$SHA BUILD_TIME=$TIME docker compose up -d --build --remove-orphans && docker image prune -af >/dev/null && docker builder prune -af --max-used-space 5GB >/dev/null && docker compose ps"
