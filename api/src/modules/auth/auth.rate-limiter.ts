// api/src/modules/auth/auth.rate-limiter.ts
import { Redis } from 'ioredis';
import { RateLimiterRedis, type RateLimiterRes } from 'rate-limiter-flexible';
import { env } from '#shared/config/env.js';
import { crearLogger } from '#shared/utils/logger.util.js';

const log = crearLogger('RateLimiter');

const redisClienteRateLimit = new Redis(env.REDIS_URL);

redisClienteRateLimit.on('error', (err: unknown) => {
    const mensaje = err instanceof Error ? err.message : String(err);
    log.error(`Error de conexión a Redis: ${mensaje}`);
});

redisClienteRateLimit.on('ready', () => {
    log.info('Conexión a Redis establecida correctamente.');
});

// ── Configuración ────────────────────────────────────────────────────────────
// Patrón OWASP: dos límites independientes (cuenta + IP), nunca uno solo.
//
// IMPORTANTE: `duration` (ventana de conteo) y `blockDuration` (tiempo de
// bloqueo real) se mantienen IGUALES a propósito. Usar una ventana de conteo
// mucho más larga que el bloqueo (ej. 24h de memoria + 15min de bloqueo)
// expone un comportamiento inconsistente en rate-limiter-flexible: el TTL
// inicial de la key en Redis se fija según `duration` al primer intento
// fallido, y al dispararse el bloqueo la librería no siempre logra acortar
// ese TTL al valor de `blockDuration` — dejando el bloqueo activo por la
// duración de la ventana completa en vez del bloqueo real configurado.
// Igualar ambos valores elimina el conflicto de raíz, sin depender de un
// comportamiento interno de la librería que no es 100% predecible.

const MAX_INTENTOS_POR_CUENTA = 5;
const BLOQUEO_POR_CUENTA_SEGUNDOS = 15 * 60; // 15 minutos — ventana y bloqueo

const MAX_INTENTOS_POR_IP = 20;
const BLOQUEO_POR_IP_SEGUNDOS = 15 * 60; // 15 minutos — ventana y bloqueo

const limitadorPorCuenta = new RateLimiterRedis({
    storeClient: redisClienteRateLimit,
    keyPrefix: 'login_fallo_cuenta',
    points: MAX_INTENTOS_POR_CUENTA,
    duration: BLOQUEO_POR_CUENTA_SEGUNDOS,
    blockDuration: BLOQUEO_POR_CUENTA_SEGUNDOS,
});

const limitadorPorIp = new RateLimiterRedis({
    storeClient: redisClienteRateLimit,
    keyPrefix: 'login_fallo_ip',
    points: MAX_INTENTOS_POR_IP,
    duration: BLOQUEO_POR_IP_SEGUNDOS,
    blockDuration: BLOQUEO_POR_IP_SEGUNDOS,
});

export interface ResultadoBloqueo {
    bloqueado: boolean;
    segundosRestantes: number;
}

export class AuthRateLimiter {
    static async verificarBloqueo(email: string, ip: string): Promise<ResultadoBloqueo> {
        try {
            // Tipado explícito: sin esto, .get() puede resolver como `any`
            // según cómo TS resuelva las declaraciones de rate-limiter-flexible,
            // y ese `any` se arrastra a msCuenta/msIp más abajo.
            const [resCuenta, resIp]: [RateLimiterRes | null, RateLimiterRes | null] = await Promise.all([
                limitadorPorCuenta.get(email),
                limitadorPorIp.get(ip),
            ]);

            const msCuenta = resCuenta && resCuenta.remainingPoints <= 0 ? resCuenta.msBeforeNext : 0;
            const msIp = resIp && resIp.remainingPoints <= 0 ? resIp.msBeforeNext : 0;
            const msRestante = Math.max(msCuenta, msIp);

            return {
                bloqueado: msRestante > 0,
                segundosRestantes: Math.ceil(msRestante / 1000),
            };
        } catch (error) {
            log.error('Fallo al verificar bloqueo, permitiendo continuar', error);
            return { bloqueado: false, segundosRestantes: 0 };
        }
    }

    static async registrarFallo(email: string, ip: string): Promise<void> {
        const resultados = await Promise.allSettled([
            limitadorPorCuenta.consume(email),
            limitadorPorIp.consume(ip),
        ]);

        for (const resultado of resultados) {
            if (resultado.status === 'rejected') {
                // PromiseRejectedResult.reason está tipado como `any` en la
                // lib estándar de TS (lib.es2020.promise.d.ts) — no depende
                // de rate-limiter-flexible. Anotarlo como unknown evita que
                // ese `any` se filtre a esRechazoEsperado más abajo.
                const razon: unknown = resultado.reason;
                const esRechazoEsperado =
                    razon && typeof razon === 'object' && 'remainingPoints' in razon;

                if (!esRechazoEsperado) {
                    log.error('Error real al registrar intento fallido', razon);
                }
            }
        }
    }

    static async registrarExito(email: string): Promise<void> {
        try {
            await limitadorPorCuenta.delete(email);
        } catch (error) {
            log.error('Error al limpiar contador tras login exitoso', error);
        }
    }
}