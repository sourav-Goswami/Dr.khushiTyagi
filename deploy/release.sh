#!/usr/bin/env bash
# Deploys the source it sits in to this server: backs up the database, updates the app folder, rebuilds the stack and
# checks the new build is really being served. The Production workflow runs it on the self-hosted runner.
# Needs BUILD_NUMBER and BUILD_SHA. The app folder must stay the same: it holds .env, and its compose project owns the
# database volume.
set -euo pipefail

: "${BUILD_NUMBER:?set BUILD_NUMBER}"
: "${BUILD_SHA:?set BUILD_SHA}"
export BUILD_NUMBER
export BUILD_SHA="${BUILD_SHA:0:7}"
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
export BUILD_TIME

SOURCE="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${DEPLOY_DIR:-/opt/mittimoney}"
BACKUPS="${BACKUP_DIR:-$HOME/pre-deploy-backups}"
KEEP_BACKUPS=7
MAX_BUILD_CACHE=5GB

step() { echo "::group::$1"; }
end_step() { echo "::endgroup::"; }

# Runs however the deploy ends, and never fails it. Images in use by a container are kept, so whatever is running
# stays; the newest build cache is kept so a deploy doesn't have to download every dependency again.
clean_up() {
  echo "::group::Remove unused images"
  docker image prune -af || echo "::warning::Could not remove unused images"
  docker builder prune -af --max-used-space "$MAX_BUILD_CACHE" || echo "::warning::Could not trim the build cache"
  docker system df || true
  echo "::endgroup::"
}

test -f "$TARGET/.env" || { echo "::error::Missing $TARGET/.env"; exit 1; }
cd "$TARGET"

# Never start against an empty folder: Postgres would create a blank database. Only root and Postgres can read it.
data_dir="$(grep -E '^POSTGRES_DATA_DIR=' .env | cut -d= -f2- | tr -d '"' || true)"
data_dir="${data_dir:-/home/ubuntu/postgres-mount}"
sudo -n test -f "$data_dir/PG_VERSION" || { echo "::error::No database found in $data_dir"; exit 1; }

step "Back up the database"
mkdir -p "$BACKUPS"
file="$BACKUPS/before-build-$BUILD_NUMBER-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
(
  umask 077
  docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$file.tmp"
)
gzip -t "$file.tmp"
mv "$file.tmp" "$file"
ls -1t "$BACKUPS"/before-build-*.sql.gz | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm --
ls -lh "$file"
end_step

trap clean_up EXIT

step "Update the app folder"
rsync -a --delete --exclude-from="$SOURCE/deploy/rsync-excludes" "$SOURCE/" "$TARGET/"
end_step

step "Build and start"
if ! docker compose up -d --build --remove-orphans --wait --wait-timeout 300; then
  docker compose ps
  docker compose logs --tail=80 api web
  echo "::error::The new containers did not become healthy"
  exit 1
fi
docker compose ps
end_step

step "Check build $BUILD_NUMBER is being served"
origin="$(grep -E '^PUBLIC_ORIGIN=' .env | cut -d= -f2- | tr -d '"')"
port="$(grep -E '^WEB_PORT=' .env | cut -d= -f2- | tr -d '"' || true)"
serves_build() {
  curl -fsS --max-time 15 "$1/" | grep -q "name=\"build-number\" content=\"$BUILD_NUMBER\"" \
    && curl -fsS --max-time 15 "$1/api/public/build" | grep -q "\"number\":\"$BUILD_NUMBER\""
}
for url in "http://127.0.0.1:${port:-3000}" "$origin"; do
  for attempt in $(seq 1 24); do
    serves_build "$url" && break
    if [ "$attempt" = 24 ]; then
      echo "::error::$url is not serving build $BUILD_NUMBER"
      exit 1
    fi
    sleep 5
  done
  echo "$url serves build $BUILD_NUMBER"
done
end_step

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "### Build #$BUILD_NUMBER is live on $origin (commit \`$BUILD_SHA\`)" >> "$GITHUB_STEP_SUMMARY"
fi
echo "Build #$BUILD_NUMBER is live."
