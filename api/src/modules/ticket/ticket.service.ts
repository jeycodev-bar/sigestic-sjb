// api/src/modules/ticket/ticket.service.ts
import prisma from '#shared/config/prisma.js';
import type { Prisma } from '#generated/prisma/index.js';
import {
    EstadoTicket,
    EstadoActivo,
    RolUsuario,
    TipoAccion,
    TipoNotificacion,
    type Prioridad,
} from '#generated/prisma/index.js';
import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import { crearLogger } from '#shared/utils/logger.util.js';
import { anioActualLima } from '#shared/utils/fecha.util.js';
import { emitirTicketNuevo, emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import type { PayloadTicketActualizado } from '#shared/sockets/eventos.js';
import { NotificacionService, type CrearNotificacionDTO } from '#modules/notificacion/notificacion.service.js';
import { NotFoundError, ForbiddenError, InvalidStateError, ConflictError } from '#shared/errors/index.js';
import type { ResolverTicketInput, FiltrosTicket } from './ticket.schema.js';
import { ACCION_TICKET, permiteAccion, type AccionTicket } from './ticket.estados.js';
import { calcularTiempoAtencionMinutos } from './ticket.tiempo.js';

const log = crearLogger('TicketService');

type Tx = Prisma.TransactionClient;

const MENSAJE_CONFLICTO =
    'El ticket fue modificado por otra persona mientras lo procesabas. Actualiza la vista e inténtalo de nuevo.';

// ── Include reutilizable ──────────────────────────────────────────────────────
const INCLUDE_TICKET_LISTA = {
    solicitante: { select: { id: true, nombre: true, email: true } },
    tecnico: { select: { id: true, nombre: true } },
    categoria: { select: { id: true, nombre: true } },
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

// ── Tipos de entrada ──────────────────────────────────────────────────────────
export interface CrearTicketInput {
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    categoria_id: string;
    area_id: string;
    solicitante_id: string;
    activo_id?: string;
}

export interface AgregarComentarioInput {
    comentario: string;
    es_publico: boolean;
    usuario_id: string;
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

// ── Servicio ──────────────────────────────────────────────────────────────────
export class TicketService {

    // ── Utilidades internas ───────────────────────────────────────────────────

    private static buildSocketPayload(ticket: {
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

    private static notificar(dto: CrearNotificacionDTO): void {
        void NotificacionService.emitir(dto).catch((error: unknown) => {
            log.error(`No se pudo emitir la notificación "${dto.titulo}"`, error);
        });
    }

    private static async cargarSnapshot(tx: Tx, ticketId: string): Promise<SnapshotTicket> {
        const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, select: SELECT_SNAPSHOT });
        if (!ticket) throw new NotFoundError('Ticket');
        return ticket;
    }

    private static exigirAccion(accion: AccionTicket, estadoActual: EstadoTicket, mensaje: string): void {
        if (!permiteAccion(accion, estadoActual)) throw new InvalidStateError(mensaje);
    }

    /**
     * Compare-and-set: escribe solo si el ticket sigue en el mismo estado y con
     * el mismo técnico que se leyó. Si otra petición se adelantó, count es 0 y
     * se rechaza con 409 en vez de pisar el cambio ajeno (lost update).
     */
    private static async aplicarSiNoCambio(
        tx: Tx,
        snapshot: SnapshotTicket,
        data: Prisma.TicketUncheckedUpdateManyInput
    ): Promise<void> {
        const { count } = await tx.ticket.updateMany({
            where: { id: snapshot.id, estado: snapshot.estado, tecnico_id: snapshot.tecnico_id },
            data,
        });
        if (count !== 1) throw new ConflictError(MENSAJE_CONFLICTO);
    }

    private static async registrarSeguimiento(tx: Tx, input: SeguimientoInput): Promise<void> {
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

    private static recargar(tx: Tx, ticketId: string) {
        return tx.ticket.findUniqueOrThrow({ where: { id: ticketId }, include: INCLUDE_TICKET_LISTA });
    }

    /** Qué tickets puede ver cada rol; se combina con AND junto a los filtros del usuario. */
    private static condicionVisibilidad(usuarioId: string, rol: RolUsuario): Prisma.TicketWhereInput {
        switch (rol) {
            case RolUsuario.SOLICITANTE:
                return { solicitante_id: usuarioId };
            case RolUsuario.TECNICO:
                return {
                    OR: [
                        { tecnico_id: usuarioId },
                        { estado: EstadoTicket.PENDIENTE, tecnico_id: null },
                    ],
                };
            case RolUsuario.ADMINISTRADOR:
                return {};
        }
    }

    // ── Lectura ───────────────────────────────────────────────────────────────

    static async obtenerTodosLosTickets(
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
            TicketService.condicionVisibilidad(usuarioId, usuarioRol),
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

    static async obtenerTicketPorId(id: string, usuarioId: string, usuarioRol: RolUsuario) {
        const esSolicitante = usuarioRol === RolUsuario.SOLICITANTE;

        const ticket = await prisma.ticket.findUnique({
            where: { id },
            include: {
                ...INCLUDE_TICKET_LISTA,
                seguimientos: {
                    // Solicitante: solo notas públicas. Técnico/Admin: todas.
                    where: esSolicitante ? { es_publico: true } : {},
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
                    select: {
                        id: true,
                        nombre_archivo: true,
                        ruta: true,
                        tipo_mime: true,
                        tamanio_bytes: true,
                        fecha_subida: true,
                    },
                },
                evaluacion: {
                    select: { id: true, calificacion: true, comentario: true, fecha: true },
                },
            },
        });

        if (!ticket) throw new NotFoundError('Ticket');

        if (esSolicitante && ticket.solicitante_id !== usuarioId) {
            throw new ForbiddenError('No tienes permiso para ver este ticket');
        }

        return ticket;
    }

    // ── Crear ─────────────────────────────────────────────────────────────────

    static async crearTicket(data: CrearTicketInput) {
        const [categoria, area, activo] = await Promise.all([
            prisma.categoriaProblema.findUnique({ where: { id: data.categoria_id }, select: { id: true, activo: true } }),
            prisma.area.findUnique({ where: { id: data.area_id }, select: { id: true, activo: true } }),
            data.activo_id
                ? prisma.activo.findUnique({ where: { id: data.activo_id }, select: { id: true, estado: true } })
                : Promise.resolve(null),
        ]);

        if (!categoria) throw new NotFoundError('Categoría de problema');
        if (!categoria.activo) throw new InvalidStateError('La categoría de problema está inactiva');
        if (!area) throw new NotFoundError('Área');
        if (!area.activo) throw new InvalidStateError('El área está inactiva');
        if (data.activo_id) {
            if (!activo) throw new NotFoundError('Activo');
            if (activo.estado === EstadoActivo.DE_BAJA) {
                throw new InvalidStateError('No se puede vincular un activo dado de baja');
            }
        }

        const ticket = await prisma.$transaction(async (tx) => {
            // Contador por año (hora de Lima), incrementado de forma atómica dentro de la
            // misma transacción: se reinicia cada año y, si la creación falla, no deja huecos.
            const anio = anioActualLima();
            const [{ ultimo }] = await tx.$queryRaw<[{ ultimo: number }]>`
                INSERT INTO ticket_contador (anio, ultimo) VALUES (${anio}, 1)
                ON CONFLICT (anio) DO UPDATE SET ultimo = ticket_contador.ultimo + 1
                RETURNING ultimo
            `;
            const numeroTicket = `TIC-${String(anio)}-${String(ultimo).padStart(4, '0')}`;

            const nuevo = await tx.ticket.create({
                data: {
                    numero_ticket: numeroTicket,
                    titulo: data.titulo,
                    descripcion: data.descripcion,
                    prioridad: data.prioridad,
                    categoria_id: data.categoria_id,
                    area_id: data.area_id,
                    solicitante_id: data.solicitante_id,
                    activo_id: data.activo_id ?? null,
                    estado: EstadoTicket.PENDIENTE,
                },
            });

            await TicketService.registrarSeguimiento(tx, {
                ticketId: nuevo.id,
                usuarioId: data.solicitante_id,
                tipo: TipoAccion.CREACION,
                comentario: 'Ticket registrado en el sistema.',
                de: null,
                a: EstadoTicket.PENDIENTE,
            });

            return nuevo;
        });

        emitirTicketNuevo(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CREACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} registrado`,
            mensaje: 'Tu ticket fue registrado. Te notificaremos cuando sea asignado.',
        });

        void TicketService.notificarStaffTicketNuevo(ticket);

        return ticket;
    }

    /** Fan-out on write: cada técnico/administrador activo recibe su propia notificación. */
    private static async notificarStaffTicketNuevo(ticket: {
        id: string;
        numero_ticket: string;
        titulo: string;
        prioridad: Prioridad;
    }): Promise<void> {
        try {
            const staff = await prisma.usuario.findMany({
                where: {
                    rol: { in: [RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR] },
                    activo: true,
                },
                select: { id: true },
            });

            for (const miembro of staff) {
                TicketService.notificar({
                    ticket_id: ticket.id,
                    destinatario_id: miembro.id,
                    tipo: TipoNotificacion.CREACION_TICKET,
                    titulo: `Nuevo ticket: ${ticket.numero_ticket}`,
                    mensaje: `${ticket.titulo} — Prioridad ${ticket.prioridad}.`,
                    // Un correo por ticket nuevo a todo el staff sería spam;
                    // la campana y el socket cubren la urgencia.
                    enviar_email: false,
                });
            }
        } catch (error) {
            log.error('Error notificando al staff sobre un ticket nuevo', error);
        }
    }

    // ── Transiciones ──────────────────────────────────────────────────────────

    static async tomarTicket(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion('TOMAR', snapshot.estado, 'Solo se pueden tomar tickets en estado PENDIENTE');

            const ahora = new Date();
            await TicketService.aplicarSiNoCambio(tx, snapshot, {
                tecnico_id: tecnicoId,
                estado: ACCION_TICKET.TOMAR.hacia,
                fecha_asignacion: ahora,
                fecha_inicio_atencion: ahora,
            });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: tecnicoId,
                tipo: TipoAccion.ASIGNACION,
                comentario: 'Ticket tomado para atención.',
                de: snapshot.estado,
                a: ACCION_TICKET.TOMAR.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — En atención`,
            mensaje: 'Un técnico tomó tu ticket y comenzará la atención.',
        });

        return ticket;
    }

    static async asignarTecnicoPorAdmin(ticketId: string, tecnicoId: string, adminId: string) {
        const tecnico = await prisma.usuario.findUnique({
            where: { id: tecnicoId },
            select: { id: true, nombre: true, rol: true, activo: true },
        });

        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion(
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

            await TicketService.aplicarSiNoCambio(tx, snapshot, {
                tecnico_id: tecnicoId,
                estado: ACCION_TICKET.ASIGNAR.hacia,
                fecha_asignacion: new Date(),
            });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: adminId,
                tipo: TipoAccion.ASIGNACION,
                comentario: esReasignacion
                    ? `Ticket reasignado a ${tecnico.nombre}.`
                    : `Ticket asignado a ${tecnico.nombre}.`,
                de: snapshot.estado,
                a: ACCION_TICKET.ASIGNAR.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — Técnico asignado`,
            mensaje: 'Un técnico ha sido asignado a tu ticket y comenzará la atención pronto.',
        });

        if (ticket.tecnico_id) {
            TicketService.notificar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.ASIGNACION_TICKET,
                titulo: `Nuevo ticket asignado: ${ticket.numero_ticket}`,
                mensaje: `Se te asignó el ticket "${ticket.titulo}". Revísalo en el panel.`,
                enviar_email: true,
            });
        }

        return ticket;
    }

    static async iniciarTrabajo(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion(
                'INICIAR',
                snapshot.estado,
                'Solo se puede iniciar el trabajo en tickets con estado ASIGNADO'
            );
            if (snapshot.tecnico_id !== tecnicoId) {
                throw new ForbiddenError('Solo el técnico asignado puede iniciar este ticket');
            }

            await TicketService.aplicarSiNoCambio(tx, snapshot, {
                estado: ACCION_TICKET.INICIAR.hacia,
                fecha_inicio_atencion: new Date(),
            });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: tecnicoId,
                tipo: TipoAccion.CAMBIO_ESTADO,
                comentario: 'Atención iniciada.',
                de: snapshot.estado,
                a: ACCION_TICKET.INICIAR.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Atención iniciada`,
            mensaje: 'El técnico inició la atención de tu ticket.',
            enviar_email: false,
        });

        return ticket;
    }

    static async ponerEnEspera(ticketId: string, tecnicoId: string, motivo: string) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion(
                'PONER_EN_ESPERA',
                snapshot.estado,
                'Solo se pueden poner en espera tickets EN_PROGRESO'
            );
            if (snapshot.tecnico_id !== tecnicoId) {
                throw new ForbiddenError('Solo el técnico asignado puede cambiar este estado');
            }

            await TicketService.aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.PONER_EN_ESPERA.hacia });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: tecnicoId,
                tipo: TipoAccion.CAMBIO_ESTADO,
                comentario: `En espera: ${motivo}`,
                de: snapshot.estado,
                a: ACCION_TICKET.PONER_EN_ESPERA.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — En espera`,
            mensaje: `Tu ticket está en espera. Motivo: ${motivo}`,
            enviar_email: true,
        });

        return ticket;
    }

    static async reanudar(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion('REANUDAR', snapshot.estado, 'Solo se pueden reanudar tickets EN_ESPERA');
            if (snapshot.tecnico_id !== tecnicoId) {
                throw new ForbiddenError('Solo el técnico asignado puede reanudar este ticket');
            }

            await TicketService.aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.REANUDAR.hacia });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: tecnicoId,
                tipo: TipoAccion.CAMBIO_ESTADO,
                comentario: 'Atención reanudada.',
                de: snapshot.estado,
                a: ACCION_TICKET.REANUDAR.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Reanudado`,
            mensaje: 'La atención de tu ticket fue reanudada.',
            enviar_email: false,
        });

        return ticket;
    }

    static async resolverTicket(ticketId: string, tecnicoId: string, data: ResolverTicketInput) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion('RESOLVER', snapshot.estado, 'Solo se pueden resolver tickets en estado EN_PROGRESO');
            if (snapshot.tecnico_id !== tecnicoId) {
                throw new ForbiddenError('Solo el técnico asignado puede resolver este ticket');
            }

            const fechaResolucion = new Date();

            // Primero se asegura el cambio de estado; el tiempo se calcula después,
            // con el historial ya estable, y dentro de la misma transacción.
            await TicketService.aplicarSiNoCambio(tx, snapshot, {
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
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: tecnicoId,
                tipo: TipoAccion.RESOLUCION,
                comentario: `Solución aplicada: ${data.solucion_aplicada}\nTiempo de atención: ${tiempoMin} minutos.`,
                de: snapshot.estado,
                a: ACCION_TICKET.RESOLVER.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.RESOLUCION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} — Resuelto ✓`,
            mensaje: 'Tu ticket fue resuelto. Por favor evalúa la atención recibida para cerrarlo.',
            enviar_email: true,
        });

        return ticket;
    }

    static async cerrarYEvaluar(
        ticketId: string,
        solicitanteId: string,
        calificacion: number,
        comentario?: string
    ) {
        const { ticket, evaluacion } = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion('CERRAR', snapshot.estado, 'Solo se pueden evaluar tickets en estado RESUELTO');
            if (snapshot.solicitante_id !== solicitanteId) {
                throw new ForbiddenError('Solo el solicitante del ticket puede evaluarlo');
            }

            // El CAS impide dos cierres simultáneos; la restricción única de
            // evaluaciones.ticket_id es la segunda barrera a nivel de base de datos.
            await TicketService.aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.CERRAR.hacia });

            const evaluacionCreada = await tx.evaluacion.create({
                data: {
                    ticket_id: ticketId,
                    solicitante_id: solicitanteId,
                    calificacion,
                    comentario: comentario ?? null,
                },
            });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId: solicitanteId,
                tipo: TipoAccion.EVALUACION,
                comentario: `Ticket cerrado. Calificación: ${calificacion}/5.`,
                de: snapshot.estado,
                a: ACCION_TICKET.CERRAR.hacia,
            });

            return { ticket: await TicketService.recargar(tx, ticketId), evaluacion: evaluacionCreada };
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        if (ticket.tecnico_id) {
            TicketService.notificar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.CIERRE_TICKET,
                titulo: `Ticket ${ticket.numero_ticket} — Evaluado y cerrado`,
                mensaje: `El solicitante evaluó tu atención con ${calificacion}/5 estrellas.`,
                enviar_email: false,
            });
        }

        return { ticket, evaluacion };
    }

    static async cancelarTicket(
        ticketId: string,
        usuarioId: string,
        usuarioRol: RolUsuario,
        motivo: string
    ) {
        const ticket = await prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);
            TicketService.exigirAccion(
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

            await TicketService.aplicarSiNoCambio(tx, snapshot, { estado: ACCION_TICKET.CANCELAR.hacia });
            await TicketService.registrarSeguimiento(tx, {
                ticketId,
                usuarioId,
                tipo: TipoAccion.CAMBIO_ESTADO,
                comentario: `Ticket cancelado. Motivo: ${motivo}`,
                de: snapshot.estado,
                a: ACCION_TICKET.CANCELAR.hacia,
            });

            return TicketService.recargar(tx, ticketId);
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticket));

        TicketService.notificar({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticket.numero_ticket} — Cancelado`,
            mensaje: `Tu ticket fue cancelado. Motivo: ${motivo}`,
            enviar_email: true,
        });

        if (ticket.tecnico_id) {
            TicketService.notificar({
                ticket_id: ticket.id,
                destinatario_id: ticket.tecnico_id,
                tipo: TipoNotificacion.CAMBIO_ESTADO,
                titulo: `Ticket cancelado: ${ticket.numero_ticket}`,
                mensaje: `El ticket "${ticket.titulo}" que tenías asignado ha sido cancelado por administración.`,
                enviar_email: false,
            });
        }

        return ticket;
    }

    // ── Comentarios y vinculación de equipo ───────────────────────────────────

    static async agregarComentario(ticketId: string, data: AgregarComentarioInput) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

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

    static async vincularActivo(ticketId: string, activoId: string | null, usuarioId: string) {
        return prisma.$transaction(async (tx) => {
            const snapshot = await TicketService.cargarSnapshot(tx, ticketId);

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

            await TicketService.aplicarSiNoCambio(tx, snapshot, { activo_id: activoId });
            await TicketService.registrarSeguimiento(tx, {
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

            return TicketService.recargar(tx, ticketId);
        });
    }
}
