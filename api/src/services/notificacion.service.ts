// api/src/services/notificacion.service.ts
import prisma from '../config/prisma.js';
import { emailQueue } from '../config/queue.config.js';
import { emitirNotificacion } from '../sockets/socketEmitter.js';
import { TipoNotificacion } from '../generated/prisma/index.js';
import { AppError } from '../errors/AppError.js';
import { env } from '../config/env.js';

const SMTP_CONFIGURADO = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

export interface CrearNotificacionDTO {
    destinatario_id: string;
    tipo: TipoNotificacion;
    titulo: string;
    mensaje: string;
    enviar_email?: boolean;
    ticket_id?: string;
    mantenimiento_id?: string;
}

export class NotificacionService {
    /**
     * Pipeline event-driven: persiste → WebSocket → cola de email.
     * Ninguna operación bloquea a las demás.
     * Si WebSocket o BullMQ fallan, la notificación ya está en BD
     * y el usuario la verá en su próxima sesión.
     */
    static async emitir(data: CrearNotificacionDTO): Promise<void> {
        if (!data.ticket_id && !data.mantenimiento_id) {
            throw new AppError(
                'Toda notificación debe estar vinculada a un ticket o a un mantenimiento',
                500
            );
        }

        const enviarEmail = data.enviar_email ?? true;

        const notificacion = await prisma.notificacion.create({
            data: {
                ...(data.ticket_id && { ticket_id: data.ticket_id }),
                ...(data.mantenimiento_id && { mantenimiento_id: data.mantenimiento_id }),
                destinatario_id: data.destinatario_id,
                tipo: data.tipo,
                titulo: data.titulo,
                mensaje: data.mensaje,
                enviar_email: enviarEmail,
            },
        });

        emitirNotificacion(data.destinatario_id, {
            id: notificacion.id,
            tipo: notificacion.tipo,
            titulo: notificacion.titulo,
            mensaje: notificacion.mensaje,
            ticketId: notificacion.ticket_id,
            mantenimientoId: notificacion.mantenimiento_id,   // ← NUEVO
            timestamp: notificacion.fecha_creacion.toISOString(),
            leida: false,
        });

        // if (enviarEmail) {
        //     try {
        //         await emailQueue.add('enviar-correo', {
        //             notificacion_id: notificacion.id,
        //             destinatario_id: data.destinatario_id,
        //             titulo: data.titulo,
        //             mensaje: data.mensaje,
        //         });
        //     } catch (error) {
        //         console.error('[BullMQ] No se pudo encolar el email:', error);
        //     }
        // }
        if (enviarEmail && SMTP_CONFIGURADO) {
            try {
                await emailQueue.add('enviar-correo', {
                    notificacion_id: notificacion.id,
                    destinatario_id: data.destinatario_id,
                    titulo: data.titulo,
                    mensaje: data.mensaje,
                });
            } catch (error) {
                console.error('[BullMQ] No se pudo encolar el email:', error);
            }
        } else if (enviarEmail && !SMTP_CONFIGURADO) {
            // Deja constancia en BD sin generar tráfico de cola inútil —
            // así el campo estado_email sigue siendo veraz (no dice "ENVIADO"
            // cuando en realidad nunca se intentó).
            await prisma.notificacion.update({
                where: { id: notificacion.id },
                data: { estado_email: 'FALLIDO', error_mensaje: 'SMTP no configurado en este entorno' },
            }).catch(console.error);
        }
    }
}