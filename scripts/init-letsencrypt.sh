#!/usr/bin/env bash
# India Articles — issue the initial Let's Encrypt certificate.
# Run ONCE after DNS for APP_DOMAIN points at this server and Nginx is serving
# the ACME webroot on :80. Afterwards the `certbot` service auto-renews.
#
#   APP_DOMAIN=indiaarticles.com EMAIL=ops@indiaarticles.com ./scripts/init-letsencrypt.sh
set -euo pipefail

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.production"
: "${APP_DOMAIN:?set APP_DOMAIN}"
: "${EMAIL:?set EMAIL for expiry notices}"
STAGING="${STAGING:-0}"   # STAGING=1 uses Let's Encrypt staging (avoids rate limits while testing)

STAGING_FLAG=""
[ "$STAGING" = "1" ] && STAGING_FLAG="--staging"

echo "==> Ensuring Nginx is up to serve the ACME challenge"
$COMPOSE up -d nginx

echo "==> Requesting certificate for $APP_DOMAIN (and www.)"
$COMPOSE run --rm --entrypoint "certbot certonly --webroot -w /var/www/certbot \
  $STAGING_FLAG \
  -d $APP_DOMAIN -d www.$APP_DOMAIN \
  --email $EMAIL --agree-tos --no-eff-email --non-interactive" certbot

echo "==> Reloading Nginx with the new certificate"
$COMPOSE exec nginx nginx -s reload

echo "==> Done. Certs live under infrastructure/certbot/conf/live/$APP_DOMAIN/"
