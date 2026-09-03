// api/src/config/queque.config.ts
import { Queue } from 'bullmq';
import { Redis } from 'ioredis'; // Solución al problema de construct signature
import { env } from './env.js'; // .js es OBLIGATORIO en type: module
export const redisConnection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
});
redisConnection.on('error', (err) => {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[Redis] Error de conexión: ${errorMsg}`);
});
redisConnection.on('ready', () => {
    console.log('[Redis] Conexión establecida correctamente para BullMQ.');
});
export const emailQueue = new Queue('email-notifications', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 60000 },
        removeOnComplete: true,
        removeOnFail: false,
    },
});
