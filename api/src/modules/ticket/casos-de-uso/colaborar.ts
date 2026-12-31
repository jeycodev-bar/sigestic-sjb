// api/src/modules/ticket/casos-de-uso/colaborar.ts
// Comentarios y equipo involucrado.
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { emitirTicketActualizado, emitirNotaInterna } from '#shared/sockets/socketEmitter.js';
import prisma from '#shared/config/prisma.js';
import { NotFoundError, ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, EstadoActivo, TipoAccion, RolUsuario, TipoNotificacion } from '#generated/prisma/index.js';
import { puedeAccederTicket, puedeGestionarTicket } from '../ticket.politica.js';
import { cargarSnapshot, aplicarSiNoCambio, registrarSeguimiento, recargar, buildSocketPayload } from '../ticket.comun.js';

export interface AgregarComentarioInput {
    comentario: string;
    es_publico: boolean;
    usuario_id: string;
    usuario_rol: RolUsuario;
}

/**
 * Conversación del ticket. El comentario y sus avisos se confirman juntos.
 * Quien no gestiona el ticket (el solicitante) siempre escribe en público.
 */
export async function agregarComentario(ticketId: string, data: AgregarComentarioInput) {
    const { seguimiento, ticket } = await transaccionConAvisos(async (tx, avisar) => {
        const ticket = await tx.ticket.findUnique({
            where: { id: ticketId },
            select: {
                id: true,
                numero_ticket: true,
                titulo: true,
                estado: true,
                prioridad: true,
                area_id: true,
                solicitante_id: true,
                tecnico_id: true,
                tecnico: { select: { activo: true } },
            },
        });
        if (!ticket) throw new NotFoundError('Ticket');
        if (!puedeAccederTicket(ticket, data.usuario_id, data.usuario_rol)) {
            throw new ForbiddenError('No tienes permiso sobre este ticket');
        }
        if (ticket.estado === EstadoTicket.CERRADO || ticket.estado === EstadoTicket.CANCELADO) {
            throw new InvalidStateError('No se pueden agregar comentarios a tickets cerrados o cancelados');
        }

        const gestiona = puedeGestionarTicket(ticket, data.usuario_id, data.usuario_rol);
        const esPublico = gestiona ? data.es_publico : true;

        const seguimiento = await tx.seguimientoTicket.create({
            data: {
                tipo_accion: TipoAccion.COMENTARIO,
                comentario: data.comentario,
                es_publico: esPublico,
                ticket_id: ticketId,
                usuario_id: data.usuario_id,
            },
            include: { usuario: { select: { id: true, nombre: true, rol: true } } },
        });

        // Las notas internas no generan avisos
        let destinatarios: string[] = [];
        if (gestiona && esPublico) {
            destinatarios = [ticket.solicitante_id];
        } else if (!gestiona) {
            if (ticket.tecnico_id && ticket.tecnico?.activo) {
                destinatarios = [ticket.tecnico_id];
            } else {
                const administradores = await tx.usuario.findMany({
                    where: { rol: RolUsuario.ADMINISTRADOR, activo: true },
                    select: { id: true },
                });
                destinatarios = administradores.map((a) => a.id);
            }
        }

        for (const destinatario_id of destinatarios.filter((id) => id !== data.usuario_id)) {
            await avisar({
                ticket_id: ticketId,
                destinatario_id,
                tipo: TipoNotificacion.COMENTARIO_PUBLICO,
                titulo: `Nueva respuesta en ${ticket.numero_ticket}`,
                // Sin el texto del comentario: el correo no debe exponer su contenido
                mensaje: `${seguimiento.usuario.nombre} respondió en el ticket "${ticket.titulo}".`,
            });
        }

        return { seguimiento, ticket };
    });

    // Refrescar pantallas abiertas. Una nota interna no llega al solicitante
    const payload = buildSocketPayload(ticket);
    if (seguimiento.es_publico) emitirTicketActualizado(payload);
    else emitirNotaInterna(payload);

    return seguimiento;
}

export async function vincularActivo(
    ticketId: string,
    activoId: string | null,
    usuarioId: string,
    usuarioRol: RolUsuario
) {
    return prisma.$transaction(async (tx) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        if (!puedeGestionarTicket(snapshot, usuarioId, usuarioRol)) {
            throw new ForbiddenError('No tienes permiso sobre este ticket');
        }

        if (snapshot.estado === EstadoTicket.CERRADO || snapshot.estado === EstadoTicket.CANCELADO) {
            throw new InvalidStateError('No se puede modificar un ticket cerrado o cancelado');
        }

        if (activoId !== null) {
            const activo = await tx.activo.findUnique({
                where: { id: activoId },
                select: { id: true, estado: true },
            });
            if (!activo) throw new NotFoundError('Activo');
            if (activo.estado === EstadoActivo.DE_BAJA) {
                throw new InvalidStateError('No se puede vincular un activo dado de baja');
            }
        }

        await aplicarSiNoCambio(tx, snapshot, { activo_id: activoId });
        await registrarSeguimiento(tx, {
            ticketId,
            usuarioId,
            tipo: TipoAccion.COMENTARIO,
            comentario: activoId
                ? 'Equipo vinculado al ticket por el técnico.'
                : 'Equipo desvinculado del ticket.',
            de: null,
            a: null,
            esPublico: false,
        });

        return recargar(tx, ticketId);
    });
}
