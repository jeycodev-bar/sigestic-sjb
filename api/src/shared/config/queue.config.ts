// api/src/shared/config/queque.config.ts
import { Queue } from 'bullmq';
import { Redis } from 'ioredis'; // Solución al problema de construct signature
import { env } from './env.js';  // .js es OBLIGATORIO en type: module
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

export interface EmailJobData {
    notificacion_id: string;
    destinatario_id: string;
    titulo: string;
    mensaje: string;
}

export const emailQueue = new Queue<EmailJobData>('email-notifications', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 60000 },
        removeOnComplete: true,
        removeOnFail: { count: 200 },
    },
});