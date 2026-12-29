// api/src/modules/ticket/casos-de-uso/atender.ts
// Trabajo del técnico asignado.
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { ForbiddenError } from '#shared/errors/index.js';
import { TipoAccion, TipoNotificacion } from '#generated/prisma/index.js';
import { ACCION_TICKET } from '../ticket.estados.js';
import { calcularTiempoAtencionMinutos } from '../ticket.tiempo.js';
import type { ResolverTicketInput } from '../ticket.schema.js';
import { buildSocketPayload, cargarSnapshot, exigirAccion, aplicarSiNoCambio, registrarSeguimiento, recargar } from '../ticket.comun.js';

export async function iniciarTrabajo(ticketId: string, tecnicoId: string) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion(
            'INICIAR',
            snapshot.estado,
            'Solo se puede iniciar el trabajo en tickets con estado ASIGNADO'
        );
        if (snapshot.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede iniciar este ticket');
        }

        await aplicarSiNoCambio(tx, snapshot, {
            estado: ACCION_TICKET.INICIAR.hacia,
            fecha_inicio_atencion: new Date(),
        });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: tecnicoId,
            tipo: TipoAccion.CAMBIO_ESTADO,
            comentario: 'Atención iniciada.',
            de: snapshot.estado,
            a: ACCION_TICKET.INICIAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Atención iniciada`,
            mensaje: 'El técnico inició la atención de tu ticket.',
            enviar_email: false,
        });
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}

export async function ponerEnEspera(ticketId: string, tecnicoId: string, motivo: string) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion(
            'PONER_EN_ESPERA',
            snapshot.estado,
            'Solo se pueden poner en espera tickets EN_PROGRESO'
        );
        if (snapshot.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede cambiar este estado');
        }

        await aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.PONER_EN_ESPERA.hacia });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: tecnicoId,
            tipo: TipoAccion.CAMBIO_ESTADO,
            comentario: `En espera: ${motivo}`,
            de: snapshot.estado,
            a: ACCION_TICKET.PONER_EN_ESPERA.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — En espera`,
            mensaje: `Tu ticket está en espera. Motivo: ${motivo}`,
            enviar_email: true,
        });
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}

export async function reanudar(ticketId: string, tecnicoId: string) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion('REANUDAR', snapshot.estado, 'Solo se pueden reanudar tickets EN_ESPERA');
        if (snapshot.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede reanudar este ticket');
        }

        await aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.REANUDAR.hacia });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: tecnicoId,
            tipo: TipoAccion.CAMBIO_ESTADO,
            comentario: 'Atención reanudada.',
            de: snapshot.estado,
            a: ACCION_TICKET.REANUDAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Reanudado`,
            mensaje: 'La atención de tu ticket fue reanudada.',
            enviar_email: false,
        });
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}

export async function resolverTicket(ticketId: string, tecnicoId: string, data: ResolverTicketInput) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion('RESOLVER', snapshot.estado, 'Solo se pueden resolver tickets en estado EN_PROGRESO');
        if (snapshot.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede resolver este ticket');
        }

        const fechaResolucion = new Date();

        // Primero se asegura el cambio de estado; el tiempo se calcula después,
        // con el historial ya estable, y dentro de la misma transacción.
        await aplicarSiNoCambio(tx, snapshot, {
            estado: ACCION_TICKET.RESOLVER.hacia,
            solucion_aplicada: data.solucion_aplicada,
            fecha_resolucion: fechaResolucion,
        });

        const cambios = await tx.seguimientoTicket.findMany({
            where: { ticket_id: ticketId, tipo_accion: TipoAccion.CAMBIO_ESTADO },
            select: { estado_anterior: true, estado_nuevo: true, fecha: true },
            orderBy: { fecha: 'asc' },
        });
        // Tickets anteriores a la columna fecha_inicio_atencion caen a la fecha de asignación
        const inicioAtencion = snapshot.fecha_inicio_atencion ?? snapshot.fecha_asignacion ?? fechaResolucion;
        const tiempoMin = calcularTiempoAtencionMinutos(cambios, inicioAtencion, fechaResolucion);

        await tx.ticket.update({ where: { id: ticketId }, data: { tiempo_atencion_min: tiempoMin } });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: tecnicoId,
            tipo: TipoAccion.RESOLUCION,
            comentario: `Solución aplicada: ${data.solucion_aplicada}\nTiempo de atención: ${tiempoMin} minutos.`,
            de: snapshot.estado,
            a: ACCION_TICKET.RESOLVER.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.RESOLUCION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — Resuelto ✓`,
            mensaje: 'Tu ticket fue resuelto. Por favor evalúa la atención recibida para cerrarlo.',
            enviar_email: true,
        });
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}
