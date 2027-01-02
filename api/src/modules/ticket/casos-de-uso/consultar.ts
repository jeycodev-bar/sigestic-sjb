// api/src/modules/ticket/casos-de-uso/consultar.ts
// Lectura de tickets.
import { estadoDeReloj } from '#modules/sla/sla.relojes.js';
import prisma from '#shared/config/prisma.js';
import { MAX_ADJUNTOS, SELECT_ADJUNTO } from './adjuntos.js';
import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import { NotFoundError, ForbiddenError } from '#shared/errors/index.js';
import { RolUsuario, TipoAccion } from '#generated/prisma/index.js';
import type { Prisma } from '#generated/prisma/index.js';
import { condicionVisibilidad, puedeLeerTicket, veSoloLoPublico } from '../ticket.politica.js';
import type { FiltrosTicket } from '../ticket.schema.js';
import { INCLUDE_TICKET_LISTA } from '../ticket.comun.js';

export async function obtenerTodosLosTickets(
    filtros: FiltrosTicket,
    usuarioId: string,
    usuarioRol: RolUsuario
) {
    const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

    const rangoCreacion: Prisma.DateTimeFilter = {
        ...(filtros.fecha_desde && { gte: new Date(filtros.fecha_desde) }),
        ...(filtros.fecha_hasta && { lte: new Date(filtros.fecha_hasta) }),
    };

    const filtrosUsuario: Prisma.TicketWhereInput = {
        ...(filtros.estado && { estado: filtros.estado }),
        ...(filtros.prioridad && { prioridad: filtros.prioridad }),
        ...(filtros.area_id && { area_id: filtros.area_id }),
        // El técnico no puede salirse de su alcance filtrando por otro técnico
        ...(usuarioRol !== RolUsuario.TECNICO && filtros.tecnico_id && { tecnico_id: filtros.tecnico_id }),
        ...(Object.keys(rangoCreacion).length > 0 && { fecha_creacion: rangoCreacion }),
    };

    const termino = filtros.busqueda?.trim();
    const condiciones: Prisma.TicketWhereInput[] = [
        condicionVisibilidad(usuarioId, usuarioRol),
        filtrosUsuario,
        ...(termino
            ? [{
                OR: [
                    { numero_ticket: { contains: termino, mode: 'insensitive' as const } },
                    { titulo: { contains: termino, mode: 'insensitive' as const } },
                    { descripcion: { contains: termino, mode: 'insensitive' as const } },
                ],
            }]
            : []),
    ];
    const where: Prisma.TicketWhereInput = { AND: condiciones };

    const [tickets, total] = await Promise.all([
        prisma.ticket.findMany({
            where,
            include: INCLUDE_TICKET_LISTA,
            orderBy: [{ fecha_creacion: 'desc' }, { prioridad: 'desc' }, { id: 'desc' }],
            skip,
            take,
        }),
        prisma.ticket.count({ where }),
    ]);

    return buildPaginatedResponse(tickets, total, page, limit);
}

export async function obtenerTicketPorId(id: string, usuarioId: string, usuarioRol: RolUsuario) {

    const ticket = await prisma.ticket.findUnique({
        where: { id },
        include: {
            ...INCLUDE_TICKET_LISTA,
            seguimientos: {
                // Solicitante: solo notas públicas. Técnico/Admin: todas.
                select: {
                    id: true,
                    tipo_accion: true,
                    comentario: true,
                    estado_anterior: true,
                    estado_nuevo: true,
                    es_publico: true,
                    fecha: true,
                    usuario: { select: { id: true, nombre: true, rol: true } },
                },
                orderBy: { fecha: 'asc' as const },
            },
            adjuntos: {
                where: { retirado_en: null },
                select: SELECT_ADJUNTO,
            },
            sla: { orderBy: { metrica: 'asc' } },
            evaluacion: {
                select: { id: true, calificacion: true, comentario: true, fecha: true },
            },
        },
    });

    if (!ticket) throw new NotFoundError('Ticket');

    if (!puedeLeerTicket(ticket, usuarioId, usuarioRol)) {
        throw new ForbiddenError('No tienes permiso para ver este ticket');
    }

    // Se calcula con todos los archivos: el solicitante no ve los internos, pero ocupan cupo.
    // Es un sí/no para no revelar cuántos hay
    const admite_adjuntos = ticket.adjuntos.length < MAX_ADJUNTOS;

    if (veSoloLoPublico(ticket, usuarioId, usuarioRol)) {
        // Las reclasificaciones antiguas se guardaron como públicas: se excluyen por tipo
        const publicos = ticket.seguimientos.filter(
            (s) => s.es_publico && s.tipo_accion !== TipoAccion.CAMBIO_PRIORIDAD
        );
        return {
            ...ticket,
            admite_adjuntos,
            seguimientos: publicos,
            adjuntos: ticket.adjuntos.filter((a) => a.es_publico),
            sla: [], // los plazos son de gestión interna en esta entrega
        };
    }

    const sla = ticket.sla.map((r) => ({
        metrica: r.metrica,
        estado: estadoDeReloj(r),
        objetivo_min: r.objetivo_min,
        vence_en: r.vence_en,
        detenido_en: r.detenido_en,
    }));
    return { ...ticket, admite_adjuntos, sla };
}
