#!/usr/bin/env bash
# Copia de la base y de los archivos subidos.
#   Con Docker (producción):  ./scripts/backup.sh
#   Sin Docker:               DATABASE_URL=... UPLOADS_DIR=api/uploads ./scripts/backup.sh
set -euo pipefail
umask 077
DESTINO="${BACKUP_DIR:-backups}/$(date +%Y%m%d-%H%M%S)"
COMPOSE=(docker compose --env-file .env.prod -f docker-compose.prod.yml)
mkdir -p "$DESTINO"

if [[ -n "${DATABASE_URL:-}" ]]; then
    pg_dump -Fc "$DATABASE_URL" > "$DESTINO/base.dump"
    tar -C "${UPLOADS_DIR:?Define UPLOADS_DIR}" -czf "$DESTINO/uploads.tar.gz" .
else
    "${COMPOSE[@]}" exec -T postgres sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$DESTINO/base.dump"
    "${COMPOSE[@]}" exec -T api tar -C /app/api/uploads -czf - . > "$DESTINO/uploads.tar.gz"
fi
(cd "$DESTINO" && sha256sum base.dump uploads.tar.gz > SHA256SUMS)
echo "Copia creada en $DESTINO"
