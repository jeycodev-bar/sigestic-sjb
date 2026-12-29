// api/src/modules/notificacion/notificacion.service.ts
import prisma from '#shared/config/prisma.js';
import { emailQueue } from '#shared/config/queue.config.js';
import { emitirNotificacion } from '#shared/sockets/socketEmitter.js';
import type { TipoNotificacion } from '#generated/prisma/index.js';
import { AppError, NotFoundError } from '#shared/errors/index.js';
import { idTrabajoCorreo } from '#shared/utils/correo.util.js';
import { env } from '#shared/config/env.js';
import { getPaginationParams } from '#shared/utils/pagination.util.js';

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
            // Se mantiene como AppError genérico (no una subclase de dominio):
            // esto no es un error de negocio del usuario ni de datos externos,
            // es una violación de invariante del propio código llamador — un
            // bug de programación (un servicio olvidó vincular la notificación
            // a su entidad de origen). Un 500 puro es semánticamente correcto.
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
            mantenimientoId: notificacion.mantenimiento_id,
            timestamp: notificacion.fecha_creacion.toISOString(),
            leida: false,
        });

        if (enviarEmail && SMTP_CONFIGURADO) {
            try {
                await emailQueue.add('enviar-correo', {
                    notificacion_id: notificacion.id,
                    destinatario_id: data.destinatario_id,
                    titulo: data.titulo,
                    mensaje: data.mensaje,
                }, { jobId: idTrabajoCorreo(notificacion.id) });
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

    /**
     * Obtiene una página de notificaciones del usuario, junto al contador
     * de no leídas — usado por la campana de notificaciones en el frontend.
     */
    static async obtenerMisNotificaciones(usuarioId: string, page: number, limit: number) {
        const { skip, take } = getPaginationParams(page, limit);

        const [notificacionesRaw, total, noLeidas] = await Promise.all([
            prisma.notificacion.findMany({
                where: { destinatario_id: usuarioId },
                orderBy: { fecha_creacion: 'desc' },
                skip,
                take,
            }),
            prisma.notificacion.count({
                where: { destinatario_id: usuarioId },
            }),
            prisma.notificacion.count({
                where: { destinatario_id: usuarioId, leida: false },
            }),
        ]);

        // Mapeo explícito al DTO del contrato (PayloadNotificacion) — nunca
        // se expone la fila cruda de Prisma directamente al frontend.
        const notificaciones = notificacionesRaw.map((n) => ({
            id: n.id,
            tipo: n.tipo,
            titulo: n.titulo,
            mensaje: n.mensaje,
            ticketId: n.ticket_id,
            mantenimientoId: n.mantenimiento_id,
            timestamp: n.fecha_creacion.toISOString(),
            leida: n.leida,
        }));

        return { notificaciones, total, noLeidas };
    }

    static async marcarComoLeida(id: string, usuarioId: string): Promise<void> {
        const resultado = await prisma.notificacion.updateMany({
            where: {
                id,
                destinatario_id: usuarioId,
                leida: false,
            },
            data: {
                leida: true,
                fecha_lectura: new Date(),
            },
        });

        if (resultado.count === 0) {
            throw new NotFoundError('Notificación (o ya estaba leída)');
        }
    }

    static async marcarTodasComoLeidas(usuarioId: string): Promise<void> {
        await prisma.notificacion.updateMany({
            where: { destinatario_id: usuarioId, leida: false },
            data: { leida: true, fecha_lectura: new Date() },
        });
    }
}