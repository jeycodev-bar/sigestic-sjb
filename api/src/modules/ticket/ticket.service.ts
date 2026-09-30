// api/src/modules/ticket/ticket.service.ts
import prisma from '#shared/config/prisma.js';
import type { Prisma } from '#generated/prisma/index.js';
import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import {
    EstadoTicket,
    TipoAccion,
    type Prioridad,
    RolUsuario,
    EstadoActivo
} from '#generated/prisma/index.js';

import {
    emitirTicketNuevo,
    emitirTicketActualizado,
} from '#shared/sockets/socketEmitter.js';

import type { PayloadTicketActualizado } from '#shared/sockets/eventos.js';

import { NotificacionService } from '#modules/notificacion/notificacion.service.js';
import { TipoNotificacion } from '#generated/prisma/index.js';

import { NotFoundError, ForbiddenError, InvalidStateError, ConflictError } from '#shared/errors/index.js';

import type { ResolverTicketInput, FiltrosTicket } from './ticket.schema.js';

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

// ── Servicio ──────────────────────────────────────────────────────────────────
export class TicketService {

    // Construye el payload estándar desde un ticket — centraliza la
    // transformación para que todos los métodos usen el mismo formato.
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

    static async obtenerTodosLosTickets(
        filtros: FiltrosTicket,
        usuarioId: string,
        usuarioRol: RolUsuario
    ) {
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

        const where: Prisma.TicketWhereInput = {};

        // ── Construcción del WHERE según rol ──────────────────────────────────
        // Solicitante: solo ve sus propios tickets
        if (usuarioRol === RolUsuario.SOLICITANTE) {
            where.solicitante_id = usuarioId;
        }

        // Técnico: sus tickets asignados + todos los PENDIENTE disponibles
        // para tomar. Es una unión OR — no se pueden combinar con AND directamente.
        if (usuarioRol === RolUsuario.TECNICO) {
            where.OR = [
                { tecnico_id: usuarioId },
                { estado: EstadoTicket.PENDIENTE, tecnico_id: null },
            ];
        }

        if (filtros.estado) {
            where.estado = filtros.estado;
            if (usuarioRol === RolUsuario.TECNICO) {
                delete where.OR;
                where.tecnico_id = usuarioId;
            }
        }

        if (filtros.prioridad) where.prioridad = filtros.prioridad;
        if (filtros.area_id) where.area_id = filtros.area_id;
        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;

        if (filtros.fecha_desde || filtros.fecha_hasta) {
            where.fecha_creacion = {
                ...(filtros.fecha_desde && { gte: new Date(filtros.fecha_desde) }),
                ...(filtros.fecha_hasta && { lte: new Date(filtros.fecha_hasta) }),
            };
        }

        if (filtros.busqueda?.trim()) {
            const termino = filtros.busqueda.trim();
            const condicionesBusqueda: Prisma.TicketWhereInput[] = [
                { numero_ticket: { contains: termino, mode: 'insensitive' } },
                { titulo: { contains: termino, mode: 'insensitive' } },
                { descripcion: { contains: termino, mode: 'insensitive' } },
            ];

            if (where.OR) {
                where.AND = [
                    { OR: where.OR },
                    { OR: condicionesBusqueda },
                ];
                delete where.OR;
            } else {
                where.OR = condicionesBusqueda;
            }
        }

        const [tickets, total] = await Promise.all([
            prisma.ticket.findMany({
                where,
                include: INCLUDE_TICKET_LISTA,
                orderBy: [
                    { fecha_creacion: 'desc' },
                    { prioridad: 'desc' },
                ],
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
                    select: {
                        id: true,
                        calificacion: true,
                        comentario: true,
                        fecha: true,
                    },
                },
            },
        });

        if (!ticket) throw new NotFoundError('Ticket');

        if (esSolicitante && ticket.solicitante_id !== usuarioId) {
            throw new ForbiddenError('No tienes permiso para ver este ticket');
        }

        return ticket;
    }

    // =========================================================================
    // 1. CREAR TICKET
    // =========================================================================
    static async crearTicket(data: CrearTicketInput) {
        const anio = new Date().getFullYear();

        // Secuencia atómica para evitar race condition en numeración
        const result = await prisma.$queryRaw<[{ nextval: bigint }]>`
            SELECT nextval('ticket_correlativo_seq')
        `;
        const correlativo = Number(result[0].nextval);
        const numeroTicket = `TIC-${anio}-${String(correlativo).padStart(4, '0')}`;

        const ticket = await prisma.$transaction(async (tx) => {
            const nuevoTicket = await tx.ticket.create({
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

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.CREACION,
                    estado_nuevo: EstadoTicket.PENDIENTE,
                    es_publico: true,
                    ticket_id: nuevoTicket.id,
                    usuario_id: data.solicitante_id,
                    comentario: 'Ticket registrado en el sistema.',
                },
            });

            return nuevoTicket;
        });

        // Eventos post-commit (fire-and-forget)
        emitirTicketNuevo(TicketService.buildSocketPayload(ticket));

        void NotificacionService.emitir({
            ticket_id: ticket.id,
            destinatario_id: ticket.solicitante_id,
            tipo: TipoNotificacion.CREACION_TICKET,
            titulo: `Ticket ${ticket.numero_ticket} registrado`,
            mensaje: 'Tu ticket fue registrado. Te notificaremos cuando sea asignado.',
        }).catch(console.error);

        void TicketService.notificarStaffTicketNuevo(ticket);

        return ticket;
    }

    // Notifica a todo el staff (técnicos + administradores) activo sobre un
    // ticket nuevo — fan-out on write: cada uno recibe su propia fila en
    // `notificaciones`, con su propio estado de lectura independiente.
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

            await Promise.all(
                staff.map((s) =>
                    NotificacionService.emitir({
                        ticket_id: ticket.id,
                        destinatario_id: s.id,
                        tipo: TipoNotificacion.CREACION_TICKET,
                        titulo: `Nuevo ticket: ${ticket.numero_ticket}`,
                        mensaje: `${ticket.titulo} — Prioridad ${ticket.prioridad}.`,
                        // Sin email: un correo por cada ticket nuevo a todo el
                        // staff sería spam. La campana + el socket ya cubren
                        // la urgencia en tiempo real.
                        enviar_email: false,
                    })
                )
            );
        } catch (error) {
            // Nunca debe romper la creación del ticket, que ya se completó
            console.error('Error notificando al staff sobre ticket nuevo:', error);
        }
    }

    // =========================================================================
    // 3. TOMAR TICKET (auto-tomar)
    // =========================================================================
    static async tomarTicket(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');
        if (ticket.estado !== EstadoTicket.PENDIENTE) {
            throw new InvalidStateError('Solo se pueden tomar tickets en estado PENDIENTE');
        }

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: {
                    tecnico_id: tecnicoId,
                    estado: EstadoTicket.EN_PROGRESO,
                    fecha_asignacion: new Date(),
                },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.ASIGNACION,
                    estado_anterior: EstadoTicket.PENDIENTE,
                    estado_nuevo: EstadoTicket.EN_PROGRESO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: tecnicoId,
                    comentario: 'Ticket tomado para atención.',
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — En atención`,
            mensaje: 'Un técnico tomó tu ticket y comenzará la atención.',
        }).catch(console.error);

        return ticketActualizado;
    }

    // =========================================================================
    // 7. RESOLVER TICKET
    // =========================================================================
    static async resolverTicket(ticketId: string, tecnicoId: string, data: ResolverTicketInput) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: {
                id: true,
                estado: true,
                tecnico_id: true,
                fecha_asignacion: true,
            },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (ticket.estado !== EstadoTicket.EN_PROGRESO) {
            throw new InvalidStateError('Solo se pueden resolver tickets en estado EN_PROGRESO');
        }
        if (ticket.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede resolver este ticket');
        }

        const fechaResolucion = new Date();
        const fechaBase = ticket.fecha_asignacion ?? fechaResolucion;

        const tiempoCalculado = await TicketService.calcularTiempoAtencionMinutos(
            ticketId,
            fechaBase,
            fechaResolucion
        );

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const ticketResuelto = await tx.ticket.update({
                where: { id: ticketId },
                data: {
                    estado: EstadoTicket.RESUELTO,
                    solucion_aplicada: data.solucion_aplicada,
                    tiempo_atencion_min: tiempoCalculado,
                    fecha_resolucion: fechaResolucion,
                },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.RESOLUCION,
                    estado_anterior: EstadoTicket.EN_PROGRESO,
                    estado_nuevo: EstadoTicket.RESUELTO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: tecnicoId,
                    comentario: `Solución aplicada: ${data.solucion_aplicada}\nTiempo de atención: ${tiempoCalculado} minutos.`,
                },
            });

            return ticketResuelto;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.RESOLUCION_TICKET,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — Resuelto ✓`,
            mensaje: 'Tu ticket fue resuelto. Por favor evalúa la atención recibida para cerrarlo.',
            enviar_email: true,
        }).catch(console.error);

        return ticketActualizado;
    }

    // =========================================================================
    // 9. CERRAR Y EVALUAR
    // =========================================================================
    static async cerrarYEvaluar(ticketId: string, solicitanteId: string, calificacion: number, comentario?: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, solicitante_id: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (ticket.estado !== EstadoTicket.RESUELTO) {
            throw new InvalidStateError('Solo se pueden evaluar tickets en estado RESUELTO');
        }

        if (ticket.solicitante_id !== solicitanteId) {
            throw new ForbiddenError('Solo el solicitante del ticket puede evaluarlo');
        }

        const evaluacionExistente = await prisma.evaluacion.findUnique({
            where: { ticket_id: ticketId },
        });
        if (evaluacionExistente) {
            throw new ConflictError('Este ticket ya fue evaluado');
        }

        const { ticket: ticketCerrado, evaluacion } = await prisma.$transaction(async (tx) => {
            const ticketC = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.CERRADO },
                include: INCLUDE_TICKET_LISTA,
            });

            const evalCreada = await tx.evaluacion.create({
                data: {
                    ticket_id: ticketId,
                    solicitante_id: solicitanteId,
                    calificacion,
                    comentario: comentario ?? null,
                },
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.EVALUACION,
                    estado_anterior: EstadoTicket.RESUELTO,
                    estado_nuevo: EstadoTicket.CERRADO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: solicitanteId,
                    comentario: `Ticket cerrado. Calificación: ${calificacion}/5.`,
                },
            });

            return { ticket: ticketC, evaluacion: evalCreada };
        });

        emitirTicketActualizado(TicketService.buildSocketPayload({
            ...ticketCerrado,
            tecnico_id: ticketCerrado.tecnico_id ?? null,
        }));

        if (ticketCerrado.tecnico_id) {
            void NotificacionService.emitir({
                ticket_id: ticketCerrado.id,
                destinatario_id: ticketCerrado.tecnico_id,
                tipo: TipoNotificacion.CIERRE_TICKET,
                titulo: `Ticket ${ticketCerrado.numero_ticket} — Evaluado y cerrado`,
                mensaje: `El solicitante evaluó tu atención con ${calificacion}/5 estrellas.`,
                enviar_email: false,
            }).catch(console.error);
        }

        return { ticket: ticketCerrado, evaluacion };
    }

    // ── AGREGAR COMENTARIO ────────────────────────────────────────────────────
    static async agregarComentario(
        ticketId: string,
        data: AgregarComentarioInput
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (
            ticket.estado === EstadoTicket.CERRADO ||
            ticket.estado === EstadoTicket.CANCELADO
        ) {
            throw new InvalidStateError('No se pueden agregar comentarios a tickets cerrados o cancelados');
        }

        return await prisma.seguimientoTicket.create({
            data: {
                tipo_accion: TipoAccion.COMENTARIO,
                comentario: data.comentario,
                es_publico: data.es_publico,
                ticket_id: ticketId,
                usuario_id: data.usuario_id,
            },
            include: {
                usuario: { select: { id: true, nombre: true, rol: true } },
            },
        });
    }

    // =========================================================================
    // 2. ASIGNAR POR ADMIN
    // =========================================================================
    static async asignarTecnicoPorAdmin(ticketId: string, tecnicoId: string, adminId: string) {
        const [ticket, tecnico] = await Promise.all([
            prisma.ticket.findUnique({
                where: { id: ticketId },
                select: { id: true, estado: true, tecnico_id: true },
            }),
            prisma.usuario.findUnique({
                where: { id: tecnicoId },
                select: { id: true, nombre: true, rol: true, activo: true },
            }),
        ]);

        if (!ticket) throw new NotFoundError('Ticket');
        if (ticket.estado !== EstadoTicket.PENDIENTE && ticket.estado !== EstadoTicket.ASIGNADO) {
            throw new InvalidStateError('Solo se pueden asignar tickets en estado PENDIENTE o ASIGNADO');
        }
        if (!tecnico) throw new NotFoundError('Técnico');
        if (!tecnico.activo) throw new InvalidStateError('El técnico está inactivo');
        if (tecnico.rol !== RolUsuario.TECNICO && tecnico.rol !== RolUsuario.ADMINISTRADOR) {
            throw new InvalidStateError('El usuario seleccionado no es un técnico');
        }

        const esReasignacion = ticket.estado === EstadoTicket.ASIGNADO;

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: {
                    tecnico_id: tecnicoId,
                    estado: EstadoTicket.ASIGNADO,
                    fecha_asignacion: new Date(),
                },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.ASIGNACION,
                    estado_anterior: ticket.estado,
                    estado_nuevo: EstadoTicket.ASIGNADO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: adminId,
                    comentario: esReasignacion
                        ? `Ticket reasignado a ${tecnico.nombre}.`
                        : `Ticket asignado a ${tecnico.nombre}.`,
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.ASIGNACION_TICKET,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — Técnico asignado`,
            mensaje: 'Un técnico ha sido asignado a tu ticket y comenzará la atención pronto.',
        }).catch(console.error);

        if (ticketActualizado.tecnico_id) {
            void NotificacionService.emitir({
                ticket_id: ticketActualizado.id,
                destinatario_id: ticketActualizado.tecnico_id,
                tipo: TipoNotificacion.ASIGNACION_TICKET,
                titulo: `Nuevo ticket asignado: ${ticketActualizado.numero_ticket}`,
                mensaje: `Se te asignó el ticket "${ticketActualizado.titulo}". Revísalo en el panel.`,
                enviar_email: true,
            }).catch(console.error);
        }

        return ticketActualizado;
    }

    // =========================================================================
    // 4. INICIAR TRABAJO
    // =========================================================================
    static async iniciarTrabajo(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });

        if (!ticket) throw new NotFoundError('Ticket');
        if (ticket.estado !== EstadoTicket.ASIGNADO) {
            throw new InvalidStateError('Solo se puede iniciar el trabajo en tickets con estado ASIGNADO');
        }
        if (ticket.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede iniciar este ticket');
        }

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.EN_PROGRESO },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.CAMBIO_ESTADO,
                    estado_anterior: EstadoTicket.ASIGNADO,
                    estado_nuevo: EstadoTicket.EN_PROGRESO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: tecnicoId,
                    comentario: 'Atención iniciada.',
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — Atención iniciada`,
            mensaje: 'El técnico inició la atención de tu ticket.',
            enviar_email: false, // No saturar al solicitante
        }).catch(console.error);

        return ticketActualizado;
    }

    // =========================================================================
    // 5. PONER EN ESPERA
    // =========================================================================
    static async ponerEnEspera(ticketId: string, tecnicoId: string, motivo: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (ticket.estado !== EstadoTicket.EN_PROGRESO) {
            throw new InvalidStateError('Solo se pueden poner en espera tickets EN_PROGRESO');
        }
        if (ticket.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede cambiar este estado');
        }

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.EN_ESPERA },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.CAMBIO_ESTADO,
                    estado_anterior: EstadoTicket.EN_PROGRESO,
                    estado_nuevo: EstadoTicket.EN_ESPERA,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: tecnicoId,
                    comentario: `En espera: ${motivo}`,
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — En espera`,
            mensaje: `Tu ticket está en espera. Motivo: ${motivo}`,
            enviar_email: true,
        }).catch(console.error);

        return ticketActualizado;
    }

    // =========================================================================
    // 6. REANUDAR
    // =========================================================================
    static async reanudar(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (ticket.estado !== EstadoTicket.EN_ESPERA) {
            throw new InvalidStateError('Solo se pueden reanudar tickets EN_ESPERA');
        }
        if (ticket.tecnico_id !== tecnicoId) {
            throw new ForbiddenError('Solo el técnico asignado puede reanudar este ticket');
        }

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.EN_PROGRESO },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.CAMBIO_ESTADO,
                    estado_anterior: EstadoTicket.EN_ESPERA,
                    estado_nuevo: EstadoTicket.EN_PROGRESO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: tecnicoId,
                    comentario: 'Atención reanudada.',
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — Reanudado`,
            mensaje: 'La atención de tu ticket fue reanudada.',
            enviar_email: false,
        }).catch(console.error);

        return ticketActualizado;
    }

    // =========================================================================
    // 8. CANCELAR TICKET
    // =========================================================================
    static async cancelarTicket(
        ticketId: string,
        usuarioId: string,
        usuarioRol: RolUsuario,
        motivo: string
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, solicitante_id: true, tecnico_id: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        // Un ticket resuelto ya solo espera evaluación — nadie puede cancelarlo desde ahí
        const estadosNoAnulables: EstadoTicket[] = [
            EstadoTicket.RESUELTO,
            EstadoTicket.CERRADO,
            EstadoTicket.CANCELADO,
        ];
        if (estadosNoAnulables.includes(ticket.estado)) {
            throw new InvalidStateError('No se puede cancelar un ticket resuelto, cerrado o ya cancelado');
        }

        if (usuarioRol === RolUsuario.SOLICITANTE) {
            if (ticket.solicitante_id !== usuarioId) {
                throw new ForbiddenError('No tienes permiso para cancelar este ticket');
            }
            if (ticket.estado !== EstadoTicket.PENDIENTE) {
                throw new InvalidStateError('Solo puedes cancelar el ticket mientras esté PENDIENTE');
            }
        }

        const ticketActualizado = await prisma.$transaction(async (tx) => {
            const actualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.CANCELADO },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.CAMBIO_ESTADO,
                    estado_anterior: ticket.estado,
                    estado_nuevo: EstadoTicket.CANCELADO,
                    es_publico: true,
                    ticket_id: ticketId,
                    usuario_id: usuarioId,
                    comentario: `Ticket cancelado. Motivo: ${motivo}`,
                },
            });

            return actualizado;
        });

        emitirTicketActualizado(TicketService.buildSocketPayload(ticketActualizado));

        void NotificacionService.emitir({
            ticket_id: ticketActualizado.id,
            destinatario_id: ticketActualizado.solicitante_id,
            tipo: TipoNotificacion.CAMBIO_ESTADO,
            titulo: `Ticket ${ticketActualizado.numero_ticket} — Cancelado`,
            mensaje: `Tu ticket fue cancelado. Motivo: ${motivo}`,
            enviar_email: true,
        }).catch(console.error);

        if (ticketActualizado.tecnico_id) {
            void NotificacionService.emitir({
                ticket_id: ticketActualizado.id,
                destinatario_id: ticketActualizado.tecnico_id,
                tipo: TipoNotificacion.CAMBIO_ESTADO,
                titulo: `Ticket cancelado: ${ticketActualizado.numero_ticket}`,
                mensaje: `El ticket "${ticketActualizado.titulo}" que tenías asignado ha sido cancelado por administración.`,
                enviar_email: false,
            }).catch(console.error);
        }

        return ticketActualizado;
    }

    static async vincularActivo(
        ticketId: string,
        activoId: string | null,
        usuarioId: string
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, area_id: true },
        });
        if (!ticket) throw new NotFoundError('Ticket');

        if (
            ticket.estado === EstadoTicket.CERRADO ||
            ticket.estado === EstadoTicket.CANCELADO
        ) {
            throw new InvalidStateError('No se puede modificar un ticket cerrado o cancelado');
        }

        if (activoId !== null) {
            const activo = await prisma.activo.findUnique({
                where: { id: activoId },
                select: { id: true, estado: true },
            });
            if (!activo) throw new NotFoundError('Activo');
            if (activo.estado === EstadoActivo.DE_BAJA) {
                throw new InvalidStateError('No se puede vincular un activo dado de baja');
            }
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
                where: { id: ticketId },
                data: { activo_id: activoId },
                include: INCLUDE_TICKET_LISTA,
            });

            await tx.seguimientoTicket.create({
                data: {
                    tipo_accion: TipoAccion.COMENTARIO,
                    es_publico: false,
                    ticket_id: ticketId,
                    usuario_id: usuarioId,
                    comentario: activoId
                        ? 'Equipo vinculado al ticket por el técnico.'
                        : 'Equipo desvinculado del ticket.',
                },
            });

            return ticketActualizado;
        });
    }

    // Calcula el tiempo de trabajo neto en minutos, descontando períodos en espera
    private static async calcularTiempoAtencionMinutos(
        ticketId: string,
        fechaAsignacion: Date,
        fechaResolucion: Date
    ): Promise<number> {
        const seguimientos = await prisma.seguimientoTicket.findMany({
            where: {
                ticket_id: ticketId,
                tipo_accion: TipoAccion.CAMBIO_ESTADO,
            },
            select: {
                estado_anterior: true,
                estado_nuevo: true,
                fecha: true,
            },
            orderBy: { fecha: 'asc' },
        });

        // Suma los intervalos en espera emparejando EN_PROGRESO→EN_ESPERA
        // con su correspondiente EN_ESPERA→EN_PROGRESO.
        let tiempoEnEsperaMs = 0;
        let inicioEspera: Date | null = null;

        for (const s of seguimientos) {
            if (
                s.estado_anterior === EstadoTicket.EN_PROGRESO &&
                s.estado_nuevo === EstadoTicket.EN_ESPERA
            ) {
                inicioEspera = new Date(s.fecha);
            }

            if (
                s.estado_anterior === EstadoTicket.EN_ESPERA &&
                s.estado_nuevo === EstadoTicket.EN_PROGRESO &&
                inicioEspera !== null
            ) {
                tiempoEnEsperaMs += new Date(s.fecha).getTime() - inicioEspera.getTime();
                inicioEspera = null;
            }
        }

        const tiempoTotalMs = fechaResolucion.getTime() - fechaAsignacion.getTime();
        const tiempoNetoMs = Math.max(0, tiempoTotalMs - tiempoEnEsperaMs);

        return Math.max(1, Math.round(tiempoNetoMs / 60_000));
    }
}