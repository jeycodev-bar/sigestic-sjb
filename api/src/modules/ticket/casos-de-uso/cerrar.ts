// api/src/modules/ticket/casos-de-uso/cerrar.ts
// Fin del ciclo: evaluación o cancelación.
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, RolUsuario, TipoAccion, TipoNotificacion } from '#generated/prisma/index.js';
import { ACCION_TICKET } from '../ticket.estados.js';
import { buildSocketPayload, cargarSnapshot, exigirAccion, aplicarSiNoCambio, registrarSeguimiento, recargar } from '../ticket.comun.js';

export async function cerrarYEvaluar(
    ticketId: string,
    solicitanteId: string,
    calificacion: number,
    comentario?: string
) {
    const { ticket, evaluacion } = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion('CERRAR', snapshot.estado, 'Solo se pueden evaluar tickets en estado RESUELTO');
        if (snapshot.solicitante_id !== solicitanteId) {
            throw new ForbiddenError('Solo el solicitante del ticket puede evaluarlo');
        }

        // El CAS impide dos cierres simultáneos; la restricción única de
        // evaluaciones.ticket_id es la segunda barrera a nivel de base de datos.
        await aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.CERRAR.hacia });

        const evaluacionCreada = await tx.evaluacion.create({
            data: {
                ticket_id: ticketId,
                solicitante_id: solicitanteId,
                calificacion,
                comentario: comentario ?? null,
            },
        });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: solicitanteId,
            tipo: TipoAccion.EVALUACION,
            comentario: `Ticket cerrado. Calificación: ${calificacion}/5.`,
            de: snapshot.estado,
            a: ACCION_TICKET.CERRAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        if (ticket.tecnico_id) {
            await avisar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.CIERRE_TICKET,
                titulo: `Ticket ${ticket.numero_ticket} — Evaluado y cerrado`,
                mensaje: `El solicitante evaluó tu atención con ${calificacion}/5 estrellas.`,
                enviar_email: false,
            });
        }
        return { ticket, evaluacion: evaluacionCreada };
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return { ticket, evaluacion };
}

export async function cancelarTicket(
    ticketId: string,
    usuarioId: string,
    usuarioRol: RolUsuario,
    motivo: string
) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion(
            'CANCELAR',
            snapshot.estado,
            'No se puede cancelar un ticket resuelto, cerrado o ya cancelado'
        );

        if (usuarioRol === RolUsuario.SOLICITANTE) {
            if (snapshot.solicitante_id !== usuarioId) {
                throw new ForbiddenError('No tienes permiso para cancelar este ticket');
            }
            if (snapshot.estado !== EstadoTicket.PENDIENTE) {
                throw new InvalidStateError('Solo puedes cancelar el ticket mientras esté PENDIENTE');
            }
        }

        await aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.CANCELAR.hacia });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId,
            tipo: TipoAccion.CAMBIO_ESTADO,
            comentario: `Ticket cancelado. Motivo: ${motivo}`,
            de: snapshot.estado,
            a: ACCION_TICKET.CANCELAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Cancelado`,
            mensaje: `Tu ticket fue cancelado. Motivo: ${motivo}`,
            enviar_email: true,
        });

        if (ticket.tecnico_id) {
            await avisar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.CAMBIO_ESTADO,
                titulo: `Ticket cancelado: ${ticket.numero_ticket}`,
                mensaje: `El ticket "${ticket.titulo}" que tenías asignado ha sido cancelado por administración.`,
                enviar_email: false,
            });
        }
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}
