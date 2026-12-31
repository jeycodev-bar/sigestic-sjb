// api/src/modules/ticket/casos-de-uso/clasificar.ts
// Corrección de la clasificación por el personal, con motivo registrado.
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import prisma from '#shared/config/prisma.js';
import { ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { RolUsuario, TipoAccion, TipoTicket } from '#generated/prisma/index.js';
import { ESTADOS_ACTIVOS } from '../ticket.estados.js';
import { exigirServicioDisponible } from '../ticket.servicio.js';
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
            select: { tipo: true, prioridad: true, categoria_id: true },
        });
        const servicio =
            datos.tipo === TipoTicket.SOLICITUD ? await exigirServicioDisponible(datos.servicio_id) : null;
        const nueva = clasificar(datos, servicio?.prioridad ?? null);

        await aplicarSiNoCambio(tx, snapshot, {
            ...nueva,
            servicio_id: servicio?.id ?? null,
            categoria_id: servicio?.categoria_id ?? previo.categoria_id,
        });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: usuario.id,
            tipo: TipoAccion.CAMBIO_PRIORIDAD,
            esPublico: false, // el motivo es información interna de TIC
            comentario: `${previo.tipo} ${previo.prioridad} → ${nueva.tipo} ${nueva.prioridad}. ${servicio ? `Servicio: ${servicio.nombre}. ` : ''}Motivo: ${datos.motivo}`,
            de: null,
            a: null,
        });
        return recargar(tx, ticketId);
    });

    emitirTicketActualizado(buildSocketPayload(ticket));
    return ticket;
}
