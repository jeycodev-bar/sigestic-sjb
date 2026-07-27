// api/src/services/ticket.service.ts
import prisma from '../config/prisma.js';
import type { Prisma } from '../generated/prisma/index.js';
import {
    EstadoTicket,
    TipoAccion,
    Prioridad,
    RolUsuario,
    EstadoActivo
} from '../generated/prisma/index.js';
import { AppError } from '../errors/AppError.js';

import type { ResolverTicketInput, FiltrosTicket } from '../schemas/ticket.schema.js';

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
        },
    },
} as const;

const INCLUDE_TICKET_DETALLE = {
    ...INCLUDE_TICKET_LISTA,
    seguimientos: {
        where: { es_publico: true },
        select: {
            id: true,
            tipo_accion: true,
            comentario: true,
            estado_anterior: true,
            estado_nuevo: true,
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

// export interface ResolverTicketInput {
//     solucion_aplicada: string;
//     tiempo_atencion_min: number;
// }

export interface AgregarComentarioInput {
    comentario: string;
    es_publico: boolean;
    usuario_id: string;
}

// ── Servicio ──────────────────────────────────────────────────────────────────
export class TicketService {

    // ── OBTENER POR ROL ───────────────────────────────────────────────────────
    // static async obtenerTicketsPorRol(usuario: { id: string; rol: string }) {
    //     const rol = usuario.rol.toUpperCase();

    //     const where: Prisma.TicketWhereInput =
    //         rol === 'SOLICITANTE'
    //             ? { solicitante_id: usuario.id }
    //             : rol === 'TECNICO'
    //                 ? { OR: [{ estado: EstadoTicket.PENDIENTE }, { tecnico_id: usuario.id }] }
    //                 : rol === 'ADMINISTRADOR'
    //                     ? {}
    //                     : (() => { throw new AppError(`Rol no reconocido: ${usuario.rol}`, 403); })();

    //     return await prisma.ticket.findMany({
    //         where,
    //         include: INCLUDE_TICKET_LISTA,
    //         orderBy: { fecha_creacion: 'desc' },
    //     });
    // }

    static async obtenerPorId(id: string, usuarioId: string, usuarioRol: RolUsuario) {
        const rol = usuarioRol.toUpperCase();
        const esSolicitante = rol === RolUsuario.SOLICITANTE;

        const ticket = await prisma.ticket.findUnique({
            where: { id },
            include: {
                ...INCLUDE_TICKET_LISTA,
                seguimientos: {
                    // Solicitante: solo notas públicas
                    // Técnico/Admin: todas las notas
                    where: esSolicitante ? { es_publico: true } : {},
                    select: {
                        id: true,
                        tipo_accion: true,
                        comentario: true,
                        estado_anterior: true,
                        estado_nuevo: true,
                        es_publico: true, // ← exponer para que el técnico sepa cuáles son internas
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

        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (esSolicitante && ticket.solicitante_id !== usuarioId) {
            throw new AppError('No tienes permiso para ver este ticket', 403);
        }

        return ticket;
    }

    // ── CREAR ─────────────────────────────────────────────────────────────────
    static async crearTicket(data: CrearTicketInput) {
        const anio = new Date().getFullYear();

        // Secuencia atómica para evitar race condition en numeración
        // $queryRaw devuelve el siguiente valor de la secuencia de Postgres
        const result = await prisma.$queryRaw<[{ nextval: bigint }]>`
            SELECT nextval('ticket_correlativo_seq')
        `;
        const correlativo = Number(result[0]?.nextval ?? 1);
        const numeroTicket = `TIC-${anio}-${String(correlativo).padStart(4, '0')}`;

        return await prisma.$transaction(async (tx) => {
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
    }

    // ── ASIGNAR TÉCNICO ───────────────────────────────────────────────────────
    static async asignarTecnico(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.PENDIENTE) {
            throw new AppError(
                'Solo se pueden tomar tickets en estado PENDIENTE',
                422
            );
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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

            return ticketActualizado;
        });
    }

    // ── RESOLVER ──────────────────────────────────────────────────────────────
    static async resolverTicket(
        ticketId: string,
        tecnicoId: string,
        data: ResolverTicketInput
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: {
                id: true,
                estado: true,
                tecnico_id: true,
                fecha_asignacion: true,
            },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.EN_PROGRESO) {
            throw new AppError(
                'Solo se pueden resolver tickets en estado EN_PROGRESO',
                422
            );
        }

        if (ticket.tecnico_id !== tecnicoId) {
            throw new AppError(
                'Solo el técnico asignado puede resolver este ticket',
                403
            );
        }

        const fechaResolucion = new Date();

        // Calculamos el tiempo automáticamente desde el historial
        // Si no hay fecha de asignación (caso borde), usamos la fecha de creación
        const fechaBase = ticket.fecha_asignacion ?? fechaResolucion;
        const tiempoCalculado = await TicketService.calcularTiempoAtencionMinutos(
            ticketId,
            fechaBase,
            fechaResolucion
        );

        return await prisma.$transaction(async (tx) => {
            const ticketResuelto = await tx.ticket.update({
                where: { id: ticketId },
                data: {
                    estado: EstadoTicket.RESUELTO,
                    solucion_aplicada: data.solucion_aplicada,
                    // Tiempo calculado automáticamente — no viene del frontend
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
    }

    // ── CERRAR Y EVALUAR ──────────────────────────────────────────────────────
    static async cerrarYEvaluar(
        ticketId: string,
        solicitanteId: string,
        calificacion: number,
        comentario?: string
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, solicitante_id: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.RESUELTO) {
            throw new AppError(
                'Solo se pueden evaluar tickets en estado RESUELTO',
                422
            );
        }

        if (ticket.solicitante_id !== solicitanteId) {
            throw new AppError(
                'Solo el solicitante del ticket puede evaluarlo',
                403
            );
        }

        const evaluacionExistente = await prisma.evaluacion.findUnique({
            where: { ticket_id: ticketId },
        });
        if (evaluacionExistente) {
            throw new AppError('Este ticket ya fue evaluado', 409);
        }

        return await prisma.$transaction(async (tx) => {
            const ticketCerrado = await tx.ticket.update({
                where: { id: ticketId },
                data: { estado: EstadoTicket.CERRADO },
                include: INCLUDE_TICKET_LISTA,
            });

            const evaluacion = await tx.evaluacion.create({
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

            return { ticket: ticketCerrado, evaluacion };
        });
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
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (
            ticket.estado === EstadoTicket.CERRADO ||
            ticket.estado === EstadoTicket.CANCELADO
        ) {
            throw new AppError(
                'No se pueden agregar comentarios a tickets cerrados o cancelados',
                422
            );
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

    // Agrega estos métodos al TicketService existente

    // ── ASIGNAR POR ADMINISTRADOR (PENDIENTE → ASIGNADO) ─────────────────────────
    static async asignarPorAdmin(
        ticketId: string,
        tecnicoId: string,
        adminId: string
    ) {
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

        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (
            ticket.estado !== EstadoTicket.PENDIENTE &&
            ticket.estado !== EstadoTicket.ASIGNADO
        ) {
            throw new AppError(
                'Solo se pueden asignar tickets en estado PENDIENTE o ASIGNADO',
                422
            );
        }

        if (!tecnico) throw new AppError('Técnico no encontrado', 404);
        if (!tecnico.activo) throw new AppError('El técnico está inactivo', 422);
        if (tecnico.rol !== RolUsuario.TECNICO && tecnico.rol !== RolUsuario.ADMINISTRADOR) {
            throw new AppError('El usuario seleccionado no es un técnico', 422);
        }

        const esReasignacion = ticket.estado === EstadoTicket.ASIGNADO;

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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

            return ticketActualizado;
        });
    }

    // ── INICIAR TRABAJO (ASIGNADO → EN_PROGRESO) ──────────────────────────────────
    static async iniciarTrabajo(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.ASIGNADO) {
            throw new AppError(
                'Solo se puede iniciar el trabajo en tickets con estado ASIGNADO',
                422
            );
        }

        if (ticket.tecnico_id !== tecnicoId) {
            throw new AppError('Solo el técnico asignado puede iniciar este ticket', 403);
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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

            return ticketActualizado;
        });
    }

    // ── PONER EN ESPERA (EN_PROGRESO → EN_ESPERA) ─────────────────────────────────
    static async ponerEnEspera(
        ticketId: string,
        tecnicoId: string,
        motivo: string
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.EN_PROGRESO) {
            throw new AppError(
                'Solo se pueden poner en espera tickets EN_PROGRESO',
                422
            );
        }

        if (ticket.tecnico_id !== tecnicoId) {
            throw new AppError('Solo el técnico asignado puede cambiar este estado', 403);
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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

            return ticketActualizado;
        });
    }

    // ── REANUDAR (EN_ESPERA → EN_PROGRESO) ────────────────────────────────────────
    static async reanudar(ticketId: string, tecnicoId: string) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true, tecnico_id: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (ticket.estado !== EstadoTicket.EN_ESPERA) {
            throw new AppError('Solo se pueden reanudar tickets EN_ESPERA', 422);
        }

        if (ticket.tecnico_id !== tecnicoId) {
            throw new AppError('Solo el técnico asignado puede reanudar este ticket', 403);
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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

            return ticketActualizado;
        });
    }

    // ── CANCELAR (cualquier estado activo → CANCELADO) ────────────────────────────
    static async cancelar(
        ticketId: string,
        adminId: string,
        motivo: string
    ) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            select: { id: true, estado: true },
        });
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        const estadosNoAnulables: EstadoTicket[] = [
            EstadoTicket.CERRADO,
            EstadoTicket.CANCELADO,
        ];
        if (estadosNoAnulables.includes(ticket.estado)) {
            throw new AppError('No se puede cancelar un ticket ya cerrado o cancelado', 422);
        }

        return await prisma.$transaction(async (tx) => {
            const ticketActualizado = await tx.ticket.update({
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
                    usuario_id: adminId,
                    comentario: `Ticket cancelado. Motivo: ${motivo}`,
                },
            });

            return ticketActualizado;
        });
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
        if (!ticket) throw new AppError('Ticket no encontrado', 404);

        if (
            ticket.estado === EstadoTicket.CERRADO ||
            ticket.estado === EstadoTicket.CANCELADO
        ) {
            throw new AppError(
                'No se puede modificar un ticket cerrado o cancelado',
                422
            );
        }

        if (activoId !== null) {
            const activo = await prisma.activo.findUnique({
                where: { id: activoId },
                select: { id: true, estado: true },
            });
            if (!activo) throw new AppError('Activo no encontrado', 404);
            if (activo.estado === EstadoActivo.DE_BAJA) {
                throw new AppError('No se puede vincular un activo dado de baja', 422);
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
        // Traemos todo el historial de cambios de estado del ticket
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

        // Calculamos los intervalos en espera sumando pares EN_PROGRESO→EN_ESPERA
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

        // Tiempo total - tiempo en espera = tiempo de trabajo neto
        const tiempoTotalMs = fechaResolucion.getTime() - fechaAsignacion.getTime();
        const tiempoNetoMs = Math.max(0, tiempoTotalMs - tiempoEnEsperaMs);

        // Convertir a minutos, mínimo 1 minuto
        return Math.max(1, Math.round(tiempoNetoMs / 60_000));
    }

    // Reemplaza el método obtenerTodos existente:
    static async obtenerTodos(
        filtros: FiltrosTicket,
        usuarioId: string,
        usuarioRol: RolUsuario
    ) {
        const {
            page, limit,
            busqueda, estado, prioridad,
            area_id, tecnico_id,
            fecha_desde, fecha_hasta,
        } = filtros;

        // ── Construcción del WHERE según rol ──────────────────────────────────────
        // Nunca se construye con strings mágicos — siempre Prisma types
        const where: Prisma.TicketWhereInput = {};

        // Solicitante: solo ve sus propios tickets
        if (usuarioRol === RolUsuario.SOLICITANTE) {
            where.solicitante_id = usuarioId;
        }

        // Técnico: sus tickets asignados + todos los PENDIENTE disponibles para tomar
        // Esto es una unión OR — no se pueden combinar con AND directamente
        if (usuarioRol === RolUsuario.TECNICO) {
            where.OR = [
                { tecnico_id: usuarioId },
                { estado: EstadoTicket.PENDIENTE, tecnico_id: null },
            ];
        }

        // Filtros opcionales — solo se aplican si vienen en la query
        // Se agregan DESPUÉS del OR para no sobreescribirlo
        if (estado) {
            where.estado = estado as EstadoTicket;
            // Si el técnico filtra por estado, descartar el OR y aplicar solo su estado
            if (usuarioRol === RolUsuario.TECNICO) {
                delete where.OR;
                where.tecnico_id = usuarioId;
            }
        }

        if (prioridad) where.prioridad = prioridad as Prioridad;
        if (area_id) where.area_id = area_id;
        if (tecnico_id) where.tecnico_id = tecnico_id;

        if (fecha_desde ?? fecha_hasta) {
            where.fecha_creacion = {
                ...(fecha_desde && { gte: new Date(fecha_desde) }),
                ...(fecha_hasta && { lte: new Date(fecha_hasta) }),
            };
        }

        // Búsqueda full-text sobre número de ticket, título y descripción
        if (busqueda?.trim()) {
            const termino = busqueda.trim();
            const condicionesBusqueda: Prisma.TicketWhereInput[] = [
                { numero_ticket: { contains: termino, mode: 'insensitive' } },
                { titulo: { contains: termino, mode: 'insensitive' } },
                { descripcion: { contains: termino, mode: 'insensitive' } },
            ];

            // Si ya había un OR (técnico sin filtro de estado), combinar correctamente
            if (where.OR) {
                // El registro debe cumplir (OR de rol) AND (OR de búsqueda)
                // Prisma no soporta AND directo con OR — usamos AND explícito
                where.AND = [
                    { OR: where.OR as Prisma.TicketWhereInput[] },
                    { OR: condicionesBusqueda },
                ];
                delete where.OR;
            } else {
                where.OR = condicionesBusqueda;
            }
        }

        const skip = (page - 1) * limit;

        // COUNT y SELECT en una sola transacción — snapshot consistente
        const [total, tickets] = await prisma.$transaction([
            prisma.ticket.count({ where }),
            prisma.ticket.findMany({
                where,
                include: INCLUDE_TICKET_LISTA,
                orderBy: [
                    // Críticos primero, luego más recientes
                    // Prisma ordena enums por posición en el schema — CRITICA es el último
                    // Por eso usamos desc para que aparezca primero
                    { prioridad: 'desc' },
                    { fecha_creacion: 'desc' },
                ],
                skip,
                take: limit,
            }),
        ]);

        return {
            data: tickets,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        };
    }
}