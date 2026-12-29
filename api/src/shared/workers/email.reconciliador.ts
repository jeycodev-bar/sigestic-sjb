// Reencola correos que quedaron PENDIENTE (Redis caído o reinicio antes de encolar).
// La propia tabla de notificaciones hace de bandeja de salida.
import prisma from '#shared/config/prisma.js';
import { emailQueue } from '#shared/config/queue.config.js';
import { idTrabajoCorreo } from '#shared/utils/correo.util.js';

const GRACIA_MS = 5 * 60_000; // no competir con el envío normal
const ANTIGUEDAD_MAXIMA_MS = 48 * 3_600_000; // no enviar avisos ya obsoletos

export async function reencolarPendientes(ahora = Date.now()): Promise<number> {
    const pendientes = await prisma.notificacion.findMany({
        where: {
            enviar_email: true,
            estado_email: 'PENDIENTE',
            fecha_creacion: {
                gte: new Date(ahora - ANTIGUEDAD_MAXIMA_MS),
                lte: new Date(ahora - GRACIA_MS),
            },
        },
        select: { id: true, destinatario_id: true, titulo: true, mensaje: true },
        orderBy: { fecha_creacion: 'asc' },
        take: 100,
    });

    for (const n of pendientes) {
        // Mismo jobId que el envío normal: BullMQ ignora el duplicado
        await emailQueue.add(
            'enviar-correo',
            { notificacion_id: n.id, destinatario_id: n.destinatario_id, titulo: n.titulo, mensaje: n.mensaje },
            { jobId: idTrabajoCorreo(n.id) }
        );
    }
    return pendientes.length;
}
