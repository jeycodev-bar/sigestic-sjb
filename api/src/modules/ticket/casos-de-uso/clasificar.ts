// api/src/modules/ticket/casos-de-uso/clasificar.ts
// Corrección de la clasificación por el personal, con motivo registrado.
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import prisma from '#shared/config/prisma.js';
import { ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { RolUsuario, TipoAccion } from '#generated/prisma/index.js';
import { ESTADOS_ACTIVOS } from '../ticket.estados.js';
import { clasificar } from '../ticket.prioridad.js';
import type { ClasificarTicketDTO } from '../ticket.schema.js';
import { aplicarSiNoCambio, buildSocketPayload, cargarSnapshot, recargar, registrarSeguimiento } from '../ticket.comun.js';

export async function clasificarTicket(
    ticketId: string,
    usuario: { id: string; rol: RolUsuario },
    datos: ClasificarTicketDTO
) {
    const ticket = await prisma.$transaction(async (tx) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        if (usuario.rol !== RolUsuario.ADMINISTRADOR && snapshot.tecnico_id !== usuario.id) {
            throw new ForbiddenError('Solo el técnico asignado o un administrador pueden reclasificar');
        }
        if (!ESTADOS_ACTIVOS.includes(snapshot.estado)) {
            throw new InvalidStateError('Solo se reclasifican tickets sin resolver');
        }

        const previo = await tx.ticket.findUniqueOrThrow({
            where: { id: ticketId },
            select: { tipo: true, prioridad: true, categoria: { select: { prioridad_sugerida: true } } },
        });
        const nueva = clasificar(datos, previo.categoria.prioridad_sugerida);

        await aplicarSiNoCambio(tx, snapshot, { ...nueva });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: usuario.id,
            tipo: TipoAccion.CAMBIO_PRIORIDAD,
            comentario: `${previo.tipo} ${previo.prioridad} → ${nueva.tipo} ${nueva.prioridad}. Motivo: ${datos.motivo}`,
            de: null,
            a: null,
        });
        return recargar(tx, ticketId);
    });

    emitirTicketActualizado(buildSocketPayload(ticket));
    return ticket;
}
