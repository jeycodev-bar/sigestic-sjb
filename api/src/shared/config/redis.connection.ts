// api/src/shared/config/redis.connection.ts
import { Redis } from 'ioredis';
import { env } from './env.js';
import { crearLogger } from '#shared/utils/logger.util.js';

const log = crearLogger('Redis');

export const redisConnection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
});

redisConnection.on('error', (err: unknown) => {
    const errorMsg = err instanceof Error ? err.message : String(err);
    log.error(`Error de conexión: ${errorMsg}`);
});

redisConnection.on('ready', () => {
    log.info('Conexión establecida correctamente para BullMQ.');
});
