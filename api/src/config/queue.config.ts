// api/src/config/queque.config.ts
import { Queue } from 'bullmq';
import { Redis } from 'ioredis'; // Solución al problema de construct signature
import { env } from './env.js';  // .js es OBLIGATORIO en type: module

export const redisConnection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
});

redisConnection.on('error', (err: unknown) => {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[Redis] Error de conexión: ${errorMsg}`);
});

redisConnection.on('ready', () => {
    console.log('[Redis] Conexión establecida correctamente para BullMQ.');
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
        // Conserva como máximo los últimos 200 jobs fallidos — suficiente
        // para diagnosticar problemas reales de SMTP en producción, sin
        // dejar que la cola crezca sin límite en un entorno donde el email
        // puede fallar de forma sostenida (SMTP no configurado, caído, etc.)
        removeOnFail: { count: 200 },
    },
});