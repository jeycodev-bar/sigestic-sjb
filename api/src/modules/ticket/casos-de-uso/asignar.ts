// api/src/modules/ticket/casos-de-uso/asignar.ts
// Quién atiende el ticket.
import prisma from '#shared/config/prisma.js';
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { NotFoundError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, RolUsuario, TipoAccion, TipoNotificacion } from '#generated/prisma/index.js';
import { ACCION_TICKET } from '../ticket.estados.js';
import { buildSocketPayload, cargarSnapshot, exigirAccion, aplicarSiNoCambio, registrarSeguimiento, recargar } from '../ticket.comun.js';

export async function tomarTicket(ticketId: string, tecnicoId: string) {
    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion('TOMAR', snapshot.estado, 'Solo se pueden tomar tickets en estado PENDIENTE');

        const ahora = new Date();
        await aplicarSiNoCambio(tx, snapshot, {
            tecnico_id: tecnicoId,
            estado: ACCION_TICKET.TOMAR.hacia,
            fecha_asignacion: ahora,
            fecha_inicio_atencion: ahora,
        });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: tecnicoId,
            tipo: TipoAccion.ASIGNACION,
            comentario: 'Ticket tomado para atención.',
            de: snapshot.estado,
            a: ACCION_TICKET.TOMAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — En atención`,
            mensaje: 'Un técnico tomó tu ticket y comenzará la atención.',
        });
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}

export async function asignarTecnicoPorAdmin(ticketId: string, tecnicoId: string, adminId: string) {
    const tecnico = await prisma.usuario.findUnique({
        where: { id: tecnicoId },
        select: { id: true, nombre: true, rol: true, activo: true },
    });

    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        exigirAccion(
            'ASIGNAR',
            snapshot.estado,
            'Solo se pueden asignar tickets en estado PENDIENTE o ASIGNADO'
        );
        if (!tecnico) throw new NotFoundError('Técnico');
        if (!tecnico.activo) throw new InvalidStateError('El técnico está inactivo');
        if (tecnico.rol !== RolUsuario.TECNICO && tecnico.rol !== RolUsuario.ADMINISTRADOR) {
            throw new InvalidStateError('El usuario seleccionado no es un técnico');
        }

        const esReasignacion = snapshot.estado === EstadoTicket.ASIGNADO;

        await aplicarSiNoCambio(tx, snapshot, {
            tecnico_id: tecnicoId,
            estado: ACCION_TICKET.ASIGNAR.hacia,
            fecha_asignacion: new Date(),
        });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId: adminId,
            tipo: TipoAccion.ASIGNACION,
            comentario: esReasignacion
                ? `Ticket reasignado a ${tecnico.nombre}.`
                : `Ticket asignado a ${tecnico.nombre}.`,
            de: snapshot.estado,
            a: ACCION_TICKET.ASIGNAR.hacia,
        });

        const ticket = await recargar(tx, ticketId);
        await avisar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — Técnico asignado`,
            mensaje: 'Un técnico ha sido asignado a tu ticket y comenzará la atención pronto.',
        });

        if (ticket.tecnico_id) {
            await avisar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.ASIGNACION_TICKET,
                titulo: `Nuevo ticket asignado: ${ticket.numero_ticket}`,
                mensaje: `Se te asignó el ticket "${ticket.titulo}". Revísalo en el panel.`,
                enviar_email: true,
            });
        }
        return ticket;
    });

    emitirTicketActualizado(buildSocketPayload(ticket));

    return ticket;
}
