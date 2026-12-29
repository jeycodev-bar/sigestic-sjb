// api/src/modules/ticket/casos-de-uso/colaborar.ts
// Comentarios y equipo involucrado.
import prisma from '#shared/config/prisma.js';
import { NotFoundError, ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, EstadoActivo, type RolUsuario, TipoAccion } from '#generated/prisma/index.js';
import { puedeAccederTicket } from '../ticket.politica.js';
import { cargarSnapshot, aplicarSiNoCambio, registrarSeguimiento, recargar } from '../ticket.comun.js';

export interface AgregarComentarioInput {
    comentario: string;
    es_publico: boolean;
    usuario_id: string;
    usuario_rol: RolUsuario;
}

export async function agregarComentario(ticketId: string, data: AgregarComentarioInput) {
    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        select: { id: true, estado: true, solicitante_id: true, tecnico_id: true },
    });
    if (!ticket) throw new NotFoundError('Ticket');
    if (!puedeAccederTicket(ticket, data.usuario_id, data.usuario_rol)) {
        throw new ForbiddenError('No tienes permiso sobre este ticket');
    }

    if (ticket.estado === EstadoTicket.CERRADO || ticket.estado === EstadoTicket.CANCELADO) {
        throw new InvalidStateError('No se pueden agregar comentarios a tickets cerrados o cancelados');
    }

    return prisma.seguimientoTicket.create({
        data: {
            tipo_accion: TipoAccion.COMENTARIO,
            comentario: data.comentario,
            es_publico: data.es_publico,
            ticket_id: ticketId,
            usuario_id: data.usuario_id,
        },
        include: { usuario: { select: { id: true, nombre: true, rol: true } } },
    });
}

export async function vincularActivo(
    ticketId: string,
    activoId: string | null,
    usuarioId: string,
    usuarioRol: RolUsuario
) {
    return prisma.$transaction(async (tx) => {
        const snapshot = await cargarSnapshot(tx, ticketId);
        if (!puedeAccederTicket(snapshot, usuarioId, usuarioRol)) {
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
