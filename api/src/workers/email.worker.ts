// src/workers/email.worker.ts
import { Worker } from 'bullmq';
import type { Job } from 'bullmq'; // Import type-only
import prisma from '../config/prisma.js';
import { redisConnection } from '../config/queue.config.js';
import type { EmailJobData } from '../config/queue.config.js'; // Import type-only
import { enviarCorreoSMTP } from '../utils/mailer.util.js'; // Importamos con .js al final

export const emailWorker = new Worker<EmailJobData>(
    'email-notifications',
    async (job: Job<EmailJobData>) => {
        const { notificacion_id, destinatario_id, titulo, mensaje } = job.data;

        try {
            const usuario = await prisma.usuario.findUnique({
                where: { id: destinatario_id },
                select: { email: true, nombre: true, activo: true },
            });

            if (!usuario) throw new Error(`Usuario ${destinatario_id} no encontrado.`);
            if (!usuario.activo) return; // Omitimos si está inactivo sin lanzar error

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

            throw new Error(errorMessage);
        }
    },
    { connection: redisConnection }
);

emailWorker.on('completed', (job: Job<EmailJobData>) => {
    console.info(`[BullMQ] Correo enviado (Job ${job.id})`);
});

emailWorker.on('failed', (job: Job<EmailJobData> | undefined, err: Error) => {
    console.error(`[BullMQ] Fallo (Job ${job?.id}): ${err.message}`);
});