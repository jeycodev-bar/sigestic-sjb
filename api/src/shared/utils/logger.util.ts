// api/src/shared/utils/logger.util.ts
import { env } from '#shared/config/env.js';
import { contextoPeticion } from './contexto.util.js';

type NivelLog = 'debug' | 'info' | 'warn' | 'error';

// Datos estructurados adicionales — claves arbitrarias, valores serializables.
// Nada de `any`: obliga a pasar datos que sobreviven un JSON.stringify limpio.
type MetaLog = Record<string, string | number | boolean | null | undefined>;

const PESO_NIVEL: Record<NivelLog, number> = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
};

// Producción: solo info+ (sin ruido de debug).
// Test: solo warn+ (para no ensuciar la salida de vitest).
// Desarrollo: todo, incluido debug.
const NIVEL_MINIMO: NivelLog =
    env.NODE_ENV === 'production' ? 'info' :
        env.NODE_ENV === 'test' ? 'warn' :
            'debug';

// ── Serialización segura de valores unknown para logging ──────────────────
// String(valor) sobre un objeto sin toString() propio produce silenciosamente
// "[object Object]" — inútil para debug. Esta función distingue los casos con
// representación directa de los que necesitan JSON.stringify, con fallback
// ante estructuras circulares (que harían fallar JSON.stringify).
function serializarValorDesconocido(valor: unknown): string {
    if (valor === null) return 'null';

    switch (typeof valor) {
        case 'string':
            return valor;
        case 'number':
        case 'boolean':
        case 'bigint':
            return String(valor);
        case 'undefined':
            return 'undefined';
        case 'function':
            return `[Function: ${valor.name || 'anónima'}]`;
        case 'symbol':
            return valor.toString();
        case 'object':
        default:
            // Único caso que llega aquí: objetos, arrays, Map, Set, Date, etc.
            // JSON.stringify puede fallar ante referencias circulares.
            try {
                return JSON.stringify(valor);
            } catch {
                return Object.prototype.toString.call(valor);
            }
    }
}

function debeLoguear(nivel: NivelLog): boolean {
    return PESO_NIVEL[nivel] >= PESO_NIVEL[NIVEL_MINIMO];
}

function formatear(
    nivel: NivelLog,
    contexto: string,
    mensaje: string,
    detalle?: MetaLog | Error
): string {
    const timestamp = new Date().toISOString();

    // Producción: una línea JSON por evento — pensado para que un agregador
    // de logs (CloudWatch, Loki, ELK) lo parsee sin regex sobre texto libre.
    if (env.NODE_ENV === 'production') {
        const payload: Record<string, unknown> = {
            timestamp, nivel, contexto, mensaje, ...contextoPeticion.getStore(),
        };
        if (detalle instanceof Error) {
            payload.error = { nombre: detalle.name, mensaje: detalle.message, stack: detalle.stack };
        } else if (detalle) {
            payload.meta = detalle;
        }
        return JSON.stringify(payload);
    }

    // Desarrollo/test: legible en terminal, mismo criterio de prefijo
    // [Contexto] que ya se usaba disperso por el código, pero centralizado.
    const base = `${timestamp} [${nivel.toUpperCase()}] [${contexto}] ${mensaje}`;
    if (detalle instanceof Error) {
        return `${base}\n${detalle.stack ?? detalle.message}`;
    }
    if (detalle) {
        return `${base} ${JSON.stringify(detalle)}`;
    }
    return base;
}

function emitir(nivel: NivelLog, contexto: string, mensaje: string, detalle?: MetaLog | Error): void {
    if (!debeLoguear(nivel)) return;
    const linea = formatear(nivel, contexto, mensaje, detalle);

    if (nivel === 'error') console.error(linea);
    else if (nivel === 'warn') console.warn(linea);
    else console.log(linea);
}

export interface Logger {
    debug(mensaje: string, meta?: MetaLog): void;
    info(mensaje: string, meta?: MetaLog): void;
    warn(mensaje: string, meta?: MetaLog): void;
    error(mensaje: string, error?: unknown): void;
}

/**
 * Crea un logger con un contexto fijo (nombre del módulo/servicio) — para no
 * repetir el prefijo `[Tag]` a mano en cada línea, como se hacía antes.
 *
 * Uso:
 *   const log = crearLogger('RateLimiter');
 *   log.error('Fallo al verificar bloqueo, permitiendo continuar', error);
 *   log.info('Conexión a Redis establecida correctamente');
 */
export function crearLogger(contexto: string): Logger {
    return {
        debug: (mensaje, meta) => { emitir('debug', contexto, mensaje, meta); },
        info: (mensaje, meta) => { emitir('info', contexto, mensaje, meta); },
        warn: (mensaje, meta) => { emitir('warn', contexto, mensaje, meta); },
        error: (mensaje, error) => {
            if (error instanceof Error || error === undefined) {
                emitir('error', contexto, mensaje, error);
            } else {
                emitir('error', contexto, mensaje, { detalle: serializarValorDesconocido(error) });
            }
        },
    };
}