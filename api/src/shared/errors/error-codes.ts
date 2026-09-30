// api/src/shared/errors/error-codes.ts
/**
 * Catálogo central de códigos de error machine-readable.
 * El frontend puede diferenciar casos por este código sin parsear el
 * mensaje humano (que puede cambiar de redacción sin romper el contrato).
 * Agregar un código nuevo aquí es obligatorio antes de usarlo en cualquier
 * throw — evita strings sueltos inventados en cada servicio.
 */
export const ErrorCode = {
    // Genéricos
    NO_ENCONTRADO: 'NO_ENCONTRADO',
    VALIDACION: 'VALIDACION',
    CONFLICTO: 'CONFLICTO',
    NO_AUTORIZADO: 'NO_AUTORIZADO',
    PROHIBIDO: 'PROHIBIDO',
    ESTADO_INVALIDO: 'ESTADO_INVALIDO',
    DEMASIADOS_INTENTOS: 'DEMASIADOS_INTENTOS',

    // Autenticación
    TOKEN_AUSENTE: 'TOKEN_AUSENTE',
    TOKEN_INVALIDO: 'TOKEN_INVALIDO',
    TOKEN_EXPIRADO: 'TOKEN_EXPIRADO',

    // Infraestructura (mapeados desde errores de Prisma)
    RESTRICCION_UNICA: 'RESTRICCION_UNICA',
    RESTRICCION_RELACION: 'RESTRICCION_RELACION',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];