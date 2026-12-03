// api/src/shared/utils/uuid.util.ts
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Todos los ids del sistema son @db.Uuid: un valor que no lo sea nunca existirá en la base de datos. */
export function esUuid(valor: unknown): valor is string {
    return typeof valor === 'string' && UUID_REGEX.test(valor);
}
