// api/src/shared/workers/email.worker.ts
import { Worker } from 'bullmq';
import type { Job } from 'bullmq'; // Import type-only
import prisma from '#shared/config/prisma.js';
import { redisConnection } from '#shared/config/queue.config.js';
import type { EmailJobData } from '#shared/config/queue.config.js'; // Import type-only
import { enviarCorreoSMTP } from '#shared/utils/mailer.util.js'; // Importamos con .js al final
import { crearLogger } from '#shared/utils/logger.util.js';

const log = crearLogger('EmailWorker');

export const emailWorker = new Worker<EmailJobData>(
    'email-notifications',
    async (job: Job<EmailJobData>) => {
        const { notificacion_id, destinatario_id, titulo, mensaje } = job.data;

        try {
            const usuario = await prisma.usuario.findUnique({
                where: { id: destinatario_id },
                select: { email: true, nombre: true, activo: true },
            });
            const previa = await prisma.notificacion.findUnique({
                where: { id: notificacion_id },
                select: { estado_email: true },
            });
            if (previa?.estado_email === 'ENVIADO') return; // no reenviar

            if (!usuario) throw new Error(`Usuario ${destinatario_id} no encontrado.`);
            if (!usuario.activo) {
                await prisma.notificacion.update({
                    where: { id: notificacion_id },
                    data: { estado_email: 'FALLIDO', error_mensaje: 'Destinatario inactivo' },
                });
                return;
            } 

            // Enviamos el correo
            await enviarCorreoSMTP({
                to: usuario.email,
                subject: titulo,
                text: mensaje,
            });

            await prisma.notificacion.update({
                where: { id: notificacion_id },
                data: { estado_email: 'ENVIADO', fecha_envio: new Date() },
            });

        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Error desconocido en SMTP';

            await prisma.notificacion.update({
                where: { id: notificacion_id },
                data: { estado_email: 'FALLIDO', error_mensaje: errorMessage },
            });

            throw error instanceof Error ? error : new Error(errorMessage);
        }
    },
    { connection: redisConnection }
);

emailWorker.on('completed', (job: Job<EmailJobData>) => {
    // console.info(`[BullMQ] Correo enviado (Job ${job.id})`);
    log.info('Correo enviado', { jobId: job.id });
});

emailWorker.on('failed', (job: Job<EmailJobData> | undefined, err: Error) => {
    // console.error(`[BullMQ] Fallo (Job ${job?.id}): ${err.message}`);
    log.error(`Fallo al enviar correo (Job ${job?.id ?? 'desconocido'})`, err);
});