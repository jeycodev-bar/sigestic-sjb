// api/src/modules/ticket/ticket.comun.ts
// Piezas compartidas por los casos de uso: consultas, concurrencia e historial.
import { sincronizarRelojes } from '#modules/sla/sla.relojes.js';
import { NotFoundError, InvalidStateError, ConflictError } from '#shared/errors/index.js';
import type { EstadoTicket, TipoAccion } from '#generated/prisma/index.js';
import type { Prisma } from '#generated/prisma/index.js';
import type { PayloadTicketActualizado } from '#shared/sockets/eventos.js';
import { permiteAccion, type AccionTicket } from './ticket.estados.js';

export type Tx = Prisma.TransactionClient;

const MENSAJE_CONFLICTO =
    'El ticket fue modificado por otra persona mientras lo procesabas. Actualiza la vista e inténtalo de nuevo.';

export const INCLUDE_TICKET_LISTA = {
    solicitante: { select: { id: true, nombre: true, email: true } },
    tecnico: { select: { id: true, nombre: true } },
    categoria: { select: { id: true, nombre: true } },
    servicio: { select: { id: true, nombre: true } },
    area: { select: { id: true, nombre: true } },
    activo: {
        select: {
            id: true,
            codigo_patrimonial: true,
            marca: true,
            modelo: true,
            imagen_url: true,
            estado: true,
            area: { select: { nombre: true } },
        },
    },
} as const;

// Lo mínimo que se lee para decidir una transición y protegerla con
// comparación atómica (estado + técnico) al escribir.
const SELECT_SNAPSHOT = {
    id: true,
    estado: true,
    tecnico_id: true,
    solicitante_id: true,
    fecha_asignacion: true,
    fecha_inicio_atencion: true,
} as const;

interface SnapshotTicket {
    id: string;
    estado: EstadoTicket;
    tecnico_id: string | null;
    solicitante_id: string;
    fecha_asignacion: Date | null;
    fecha_inicio_atencion: Date | null;
}

interface SeguimientoInput {
    ticketId: string;
    usuarioId: string;
    tipo: TipoAccion;
    comentario: string;
    de: EstadoTicket | null;
    a: EstadoTicket | null;
    esPublico?: boolean;
}

export function buildSocketPayload(ticket: {
    id: string;
    numero_ticket: string;
    titulo: string;
    estado: string;
    prioridad: string;
    tecnico_id: string | null;
    solicitante_id: string;
    area_id: string;
}): PayloadTicketActualizado {
    return {
        ticketId: ticket.id,
        numeroTicket: ticket.numero_ticket,
        titulo: ticket.titulo,
        estado: ticket.estado,
        prioridad: ticket.prioridad,
        tecnicoId: ticket.tecnico_id,
        solicitanteId: ticket.solicitante_id,
        areaId: ticket.area_id,
        timestamp: new Date().toISOString(),
    };
}

export async function cargarSnapshot(tx: Tx, ticketId: string): Promise<SnapshotTicket> {
    const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, select: SELECT_SNAPSHOT });
    if (!ticket) throw new NotFoundError('Ticket');
    return ticket;
}

export function exigirAccion(accion: AccionTicket, estadoActual: EstadoTicket, mensaje: string): void {
    if (!permiteAccion(accion, estadoActual)) throw new InvalidStateError(mensaje);
}

/**
 * Compare-and-set: escribe solo si el ticket sigue en el mismo estado y con
 * el mismo técnico que se leyó. Si otra petición se adelantó, count es 0 y
 * se rechaza con 409 en vez de pisar el cambio ajeno (lost update).
 */
export async function aplicarSiNoCambio(
    tx: Tx,
    snapshot: SnapshotTicket,
    data: Prisma.TicketUncheckedUpdateManyInput
): Promise<void> {
    const { count } = await tx.ticket.updateMany({
        where: { id: snapshot.id, estado: snapshot.estado, tecnico_id: snapshot.tecnico_id },
        data,
    });
    if (count !== 1) throw new ConflictError(MENSAJE_CONFLICTO);
    await sincronizarRelojes(tx, snapshot.id);
}

export async function registrarSeguimiento(tx: Tx, input: SeguimientoInput): Promise<void> {
    await tx.seguimientoTicket.create({
        data: {
            tipo_accion: input.tipo,
            estado_anterior: input.de,
            estado_nuevo: input.a,
            es_publico: input.esPublico ?? true,
            ticket_id: input.ticketId,
            usuario_id: input.usuarioId,
            comentario: input.comentario,
        },
    });
}

export function recargar(tx: Tx, ticketId: string) {
    return tx.ticket.findUniqueOrThrow({ where: { id: ticketId }, include: INCLUDE_TICKET_LISTA });
}
