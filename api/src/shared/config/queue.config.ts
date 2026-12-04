// api/src/shared/config/queue.config.ts
import { Queue } from 'bullmq';
import { redisConnection } from './redis.connection.js';

export { redisConnection };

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
