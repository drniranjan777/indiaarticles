#!/usr/bin/env bash
# India Articles — PostgreSQL backup (gzip'd pg_dump) with retention.
# Schedule via cron, e.g.:  0 2 * * *  /opt/indiaarticles/scripts/backup.sh
#
# Encryption: pipe through gpg before writing if backups leave the host, e.g.
#   ... | gpg --encrypt --recipient ops@indiaarticles.com > "$OUT.gpg"
# Store the passphrase/key in your secrets manager, never in this repo.
set -euo pipefail

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.production"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

# shellcheck disable=SC1091
set -a; . ./.env.production; set +a

mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/india_articles-$STAMP.sql.gz"

echo "==> Dumping database to $OUT"
$COMPOSE exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" | gzip > "$OUT"

echo "==> Pruning backups older than $RETENTION_DAYS days"
find "$BACKUP_DIR" -name 'india_articles-*.sql.gz' -mtime "+$RETENTION_DAYS" -delete

echo "==> Backup complete: $(du -h "$OUT" | cut -f1)"
