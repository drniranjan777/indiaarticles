#!/usr/bin/env bash
# India Articles — production deploy / update.
# Builds images, applies DB migrations, and (re)starts the stack.
# Run on the server from the repo root. Requires .env.production to exist.
set -euo pipefail

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.production"

if [ ! -f .env.production ]; then
  echo "ERROR: .env.production not found. Copy .env.production.example and fill it in." >&2
  exit 1
fi

echo "==> Building images"
$COMPOSE build

echo "==> Starting datastores"
$COMPOSE up -d postgres redis

echo "==> Applying database migrations"
# The backend image runs `prisma migrate deploy` on start, but run it explicitly
# first so a migration failure stops the deploy before traffic is served.
$COMPOSE run --rm backend pnpm --filter @india-articles/backend prisma:deploy

echo "==> Starting application services"
$COMPOSE up -d

echo "==> Waiting for backend health"
for i in $(seq 1 30); do
  if $COMPOSE exec -T backend wget -qO- "http://127.0.0.1:4000/api/v1/health" >/dev/null 2>&1; then
    echo "    backend healthy"
    break
  fi
  sleep 2
  [ "$i" = "30" ] && { echo "ERROR: backend did not become healthy" >&2; exit 1; }
done

echo "==> Deploy complete. Running services:"
$COMPOSE ps
echo
echo "First deploy only — seed the initial admin + roles:"
echo "  $COMPOSE exec backend pnpm --filter @india-articles/backend prisma:seed"
