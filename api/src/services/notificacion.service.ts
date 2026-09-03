// // api/src/services/notificacion.service.ts
// import prisma from '../config/prisma.js';
// import { emailQueue } from '../config/queue.config.js';
// import { getSocketServer } from '../sockets/socketServer.js';
// import { sala } from '../sockets/eventos.js';
// import { TipoNotificacion } from '../generated/prisma/index.js';

// export interface CrearNotificacionDTO {
//     ticket_id: string;
//     destinatario_id: string;
//     tipo: TipoNotificacion;
//     titulo: string;
//     mensaje: string;
//     enviar_email?: boolean;
// }

// export class NotificacionService {
//     /**
//      * Pipeline event-driven: persiste → WebSocket → cola de email.
//      * Ninguna operación bloquea a las demás.
//      * Si WebSocket o BullMQ fallan, la notificación ya está en BD
//      * y el usuario la verá en su próxima sesión.
//      */
//     static async emitir(data: CrearNotificacionDTO): Promise<void> {
//         const enviarEmail = data.enviar_email ?? true;

//         // 1 — Persistir (fuente de verdad)
//         const notificacion = await prisma.notificacion.create({
//             data: {
//                 ticket_id: data.ticket_id,
//                 destinatario_id: data.destinatario_id,
//                 tipo: data.tipo,
//                 titulo: data.titulo,
//                 mensaje: data.mensaje,
//                 enviar_email: enviarEmail,
//             },
//         });

//         // 2 — WebSocket (tiempo real, best-effort)
//         try {
//             const io = getSocketServer();
//             // sala.usuario() garantiza nomenclatura consistente
//             io.to(sala.usuario(data.destinatario_id)).emit('notificacion', {
//                 id: notificacion.id,
//                 tipo: notificacion.tipo,
//                 titulo: notificacion.titulo,
//                 mensaje: notificacion.mensaje,
//                 ticketId: notificacion.ticket_id,
//                 timestamp: notificacion.fecha_creacion.toISOString(),
//                 leida: false,
//             });
//         } catch (error) {
//             // WebSocket nunca bloquea la operación de negocio
//             console.error('[Socket] No se pudo emitir la notificación:', error);
//         }

//         // 3 — Cola de email (asíncrono, con reintentos)
//         if (enviarEmail) {
//             try {
//                 await emailQueue.add('enviar-correo', {
//                     notificacion_id: notificacion.id,
//                     destinatario_id: data.destinatario_id,
//                     titulo: data.titulo,
//                     mensaje: data.mensaje,
//                 });
//             } catch (error) {
//                 // Si Redis no está disponible, no falla la operación
//                 console.error('[BullMQ] No se pudo encolar el email:', error);
//             }
//         }
//     }
// }


// api/src/services/notificacion.service.ts
import prisma from '../config/prisma.js';
import { emailQueue } from '../config/queue.config.js';
import { emitirNotificacion } from '../sockets/socketEmitter.js';
import { TipoNotificacion } from '../generated/prisma/index.js';

export interface CrearNotificacionDTO {
    ticket_id: string;
    destinatario_id: string;
    tipo: TipoNotificacion;
    titulo: string;
    mensaje: string;
    enviar_email?: boolean;
}

export class NotificacionService {
    /**
     * Pipeline event-driven: persiste → WebSocket → cola de email.
     * Ninguna operación bloquea a las demás.
     * Si WebSocket o BullMQ fallan, la notificación ya está en BD
     * y el usuario la verá en su próxima sesión.
     */
    static async emitir(data: CrearNotificacionDTO): Promise<void> {
        const enviarEmail = data.enviar_email ?? true;

        // 1 — Persistir (fuente de verdad para id y timestamp)
        const notificacion = await prisma.notificacion.create({
            data: {
                ticket_id: data.ticket_id,
                destinatario_id: data.destinatario_id,
                tipo: data.tipo,
                titulo: data.titulo,
                mensaje: data.mensaje,
                enviar_email: enviarEmail,
            },
        });

        // 2 — WebSocket (tiempo real, best-effort). El payload usa el id
        // y la fecha REALES del registro persistido — nunca datos generados
        // en la capa de transporte, para que "marcar como leída" siempre
        // apunte a una fila que realmente existe en BD.
        emitirNotificacion(data.destinatario_id, {
            id: notificacion.id,
            tipo: notificacion.tipo,
            titulo: notificacion.titulo,
            mensaje: notificacion.mensaje,
            ticketId: notificacion.ticket_id,
            timestamp: notificacion.fecha_creacion.toISOString(),
            leida: false,
        });

        // 3 — Cola de email (asíncrono, con reintentos)
        if (enviarEmail) {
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
        }
    }
}