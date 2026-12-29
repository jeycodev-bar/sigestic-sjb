#!/usr/bin/env bash
# Restaura una copia en una base TEMPORAL y comprueba que se puede leer. No toca la base real.
#   ADMIN_URL=postgresql://usuario:clave@localhost:5432/postgres ./scripts/verificar-restauracion.sh backups/FECHA
set -euo pipefail
ORIGEN="${1:?Indica la carpeta de la copia}"
: "${ADMIN_URL:?Define ADMIN_URL (base de administración, p. ej. .../postgres)}"
TEMPORAL="verificacion_$$"

(cd "$ORIGEN" && sha256sum -c --quiet SHA256SUMS)
tar -tzf "$ORIGEN/uploads.tar.gz" > /dev/null
psql "$ADMIN_URL" -qc "CREATE DATABASE $TEMPORAL"
trap 'psql "$ADMIN_URL" -qc "DROP DATABASE $TEMPORAL"' EXIT
DESTINO_URL="${ADMIN_URL%/*}/$TEMPORAL"
pg_restore --exit-on-error --no-owner -d "$DESTINO_URL" "$ORIGEN/base.dump"
TABLAS=$(psql "$DESTINO_URL" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")
[[ "$TABLAS" -gt 0 ]] || { echo "La copia no contiene tablas" >&2; exit 1; }
echo "Restauración correcta: $TABLAS tablas"
