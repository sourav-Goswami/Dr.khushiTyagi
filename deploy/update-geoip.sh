#!/usr/bin/env bash
# Downloads the free DB-IP "IP to City Lite" database (CC BY 4.0) that analytics uses for approximate visitor
# locations. Run on the server once a month (cron); the API picks up the new file within an hour, no restart.
# Usage: ./deploy/update-geoip.sh            (writes <repo>/geoip/dbip-city-lite.mmdb)
set -euo pipefail
DIR="${GEOIP_DIR:-$(cd "$(dirname "$0")/.." && pwd)/geoip}"
mkdir -p "$DIR"
TMP="$(mktemp "$DIR/.dbip.XXXXXX")"
trap 'rm -f "$TMP" "$TMP.gz"' EXIT

# This month's file is published early in the month; fall back to last month's until it is.
for MONTH in "$(date -u +%Y-%m)" "$(date -u -d "$(date -u +%Y-%m-01) -1 day" +%Y-%m)"; do
  if curl -fsSL --retry 3 -o "$TMP.gz" "https://download.db-ip.com/free/dbip-city-lite-$MONTH.mmdb.gz"; then
    gunzip -c "$TMP.gz" > "$TMP"
    if [ "$(stat -c%s "$TMP")" -gt 10000000 ]; then
      chmod 644 "$TMP"
      mv "$TMP" "$DIR/dbip-city-lite.mmdb"   # atomic swap; the API reloads it
      echo "IP location database updated ($MONTH)"
      exit 0
    fi
  fi
done
echo "Could not download the IP location database; keeping the current one" >&2
exit 1
