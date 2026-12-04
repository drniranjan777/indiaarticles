#!/usr/bin/env bash
# India Articles — restore a gzip'd pg_dump backup. Run restore drills regularly
# (ideally into a scratch database) so you know backups are actually usable.
#
#   ./scripts/restore.sh ./backups/india_articles-20260101-020000.sql.gz
#
# WARNING: this DROPs and recreates the target schema. Confirm the target.
set -euo pipefail

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.production"
FILE="${1:-}"

if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Usage: $0 <backup.sql.gz>" >&2
  exit 1
fi

# shellcheck disable=SC1091
set -a; . ./.env.production; set +a

echo "About to restore '$FILE' into database '$POSTGRES_DB'. This REPLACES its data."
printf "Type the database name to confirm: "
read -r CONFIRM
[ "$CONFIRM" = "$POSTGRES_DB" ] || { echo "Aborted."; exit 1; }

echo "==> Restoring"
gunzip -c "$FILE" | $COMPOSE exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"

echo "==> Restore complete. Verify with a smoke test before serving traffic."
