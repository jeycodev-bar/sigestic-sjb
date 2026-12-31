// api/src/modules/ticket/ticket.servicio.ts
import prisma from '#shared/config/prisma.js';
import { InvalidStateError, NotFoundError } from '#shared/errors/index.js';

/** Servicio del catálogo que puede usarse hoy en una solicitud. */
export async function exigirServicioDisponible(id: string | undefined) {
    if (!id) throw new InvalidStateError('Una solicitud requiere elegir un servicio del catálogo');
    const servicio = await prisma.servicio.findUnique({
        where: { id },
        select: {
            id: true,
            nombre: true,
            prioridad: true,
            activo: true,
            categoria_id: true,
            categoria: { select: { activo: true } },
        },
    });
    if (!servicio) throw new NotFoundError('Servicio');
    if (!servicio.activo || !servicio.categoria.activo) {
        throw new InvalidStateError('El servicio no está disponible');
    }
    return servicio;
}
