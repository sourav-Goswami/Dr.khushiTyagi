#!/usr/bin/env bash
# Puts Apache in front of the app on this server, on port 80 (run on the server: sudo bash deploy/setup-apache.sh).
# Cloudflare handles https. Safe to re-run — do so to refresh Cloudflare's address list.
# The app itself (docker compose) listens on 127.0.0.1:3000 only.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CONF=/etc/apache2/mittimoney

apt-get install -y -qq apache2 >/dev/null
a2enmod -q proxy proxy_http headers rewrite remoteip
a2dismod -q ssl 2>/dev/null || true   # no port 443 here: Cloudflare terminates TLS
a2dissite -q 000-default default-ssl 2>/dev/null || true

mkdir -p "$CONF"
# Cloudflare's current address ranges: whose CF-Connecting-IP header to believe.
{
  echo "# Written by setup-apache.sh from https://www.cloudflare.com/ips/ — re-run to refresh."
  for ip in $(curl -fsS https://www.cloudflare.com/ips-v4) $(curl -fsS https://www.cloudflare.com/ips-v6); do
    echo "RemoteIPTrustedProxy $ip"
  done
} > "$CONF/cloudflare-ips.conf.new"
mv "$CONF/cloudflare-ips.conf.new" "$CONF/cloudflare-ips.conf"

install -m 644 "$HERE/apache/000-refuse.conf" /etc/apache2/sites-available/000-refuse.conf
install -m 644 "$HERE/apache/mittimoney.conf" /etc/apache2/sites-available/mittimoney.conf
a2ensite -q 000-refuse mittimoney
apache2ctl configtest
systemctl enable -q apache2
systemctl restart apache2
echo "Apache ready on port 80"
