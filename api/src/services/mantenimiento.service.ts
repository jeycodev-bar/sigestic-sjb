import prisma from '../config/prisma.js';
import {
    EstadoMantenimiento,
    EstadoActivo,
    RolUsuario,
    Prisma
} from '../generated/prisma/index.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js';
import { AppError } from '../errors/AppError.js';
import { NotificacionService } from './notificacion.service.js';
import { TipoNotificacion } from '../generated/prisma/index.js';
import {
    emitirMantenimientoNuevo,
    emitirMantenimientoActualizado,
} from '../sockets/socketEmitter.js';
import type {
    CrearMantenimientoDTO,
    ActualizarMantenimientoDTO,
    CambiarEstadoDTO,
    FiltrosMantenimientoDTO,
} from '../schemas/mantenimiento.schema.js';

// ── Transiciones de estado válidas ────────────────────────────────────────────
const TRANSICIONES_VALIDAS: Readonly<Record<EstadoMantenimiento, EstadoMantenimiento[]>> = {
    [EstadoMantenimiento.PROGRAMADO]: [EstadoMantenimiento.EN_EJECUCION, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.EN_EJECUCION]: [EstadoMantenimiento.FINALIZADO, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.FINALIZADO]: [],
    [EstadoMantenimiento.CANCELADO]: [],
};

// ── Include reutilizable ──────────────────────────────────────────────────────
const INCLUDE_MANTENIMIENTO = {
    activo: {
        select: {
            id: true,
            codigo_patrimonial: true,
            marca: true,
            modelo: true,
            estado: true,
            imagen_url: true,   // ← NUEVO
        },
    },
    tecnico: {
        select: {
            id: true,
            nombre: true,
            email: true,
        },
    },
    programado_por: {
        select: { id: true, nombre: true, email: true },
    },
} as const;

// ── Servicio ──────────────────────────────────────────────────────────────────
export class MantenimientoService {

    static async obtenerTodos(filtros: FiltrosMantenimientoDTO) {
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);
        const where: Prisma.MantenimientoWhereInput = {};

        if (filtros.activo_id) where.activo_id = filtros.activo_id;
        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;
        if (filtros.tipo) where.tipo = filtros.tipo;
        if (filtros.estado) where.estado = filtros.estado;

        if (filtros.fecha_desde || filtros.fecha_hasta) {
            where.fecha_programada = {
                ...(filtros.fecha_desde && { gte: new Date(filtros.fecha_desde) }),
                ...(filtros.fecha_hasta && { lte: new Date(filtros.fecha_hasta) }),
            };
        }

        if (filtros.busqueda?.trim()) {
            const termino = filtros.busqueda.trim();
            where.OR = [
                {
                    activo: {
                        OR: [
                            { marca: { contains: termino, mode: 'insensitive' } },
                            { modelo: { contains: termino, mode: 'insensitive' } },
                            { codigo_patrimonial: { contains: termino, mode: 'insensitive' } },
                        ],
                    },
                },
                {
                    tecnico: {
                        nombre: { contains: termino, mode: 'insensitive' },
                    },
                },
            ];
        }

        const [mantenimientos, total] = await Promise.all([
            prisma.mantenimiento.findMany({
                where,
                skip,
                take,
                include: INCLUDE_MANTENIMIENTO,
                orderBy: { fecha_programada: 'asc' },
            }),
            prisma.mantenimiento.count({ where }),
        ]);

        return buildPaginatedResponse(mantenimientos, total, page, limit);
    }

    static async obtenerPorId(id: string) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            include: INCLUDE_MANTENIMIENTO,
        });
        if (!mantenimiento) throw new AppError('Mantenimiento no encontrado', 404);
        return mantenimiento;
    }

    static async obtenerProximos(diasVista: number = 7) {
        const hoy = new Date();
        const hasta = new Date();
        hasta.setDate(hasta.getDate() + diasVista);

        return await prisma.mantenimiento.findMany({
            where: {
                estado: EstadoMantenimiento.PROGRAMADO,
                fecha_programada: { gte: hoy, lte: hasta },
            },
            include: INCLUDE_MANTENIMIENTO,
            orderBy: { fecha_programada: 'asc' },
        });
    }

    // ── CREAR ─────────────────────────────────────────────────────────────────
    static async crear(data: CrearMantenimientoDTO, programadoPorId: string) {
        const activo = await prisma.activo.findUnique({
            where: { id: data.activo_id },
            select: { id: true, estado: true, codigo_patrimonial: true },
        });
        if (!activo) throw new AppError('El activo indicado no existe', 404);
        if (activo.estado === EstadoActivo.DE_BAJA) {
            throw new AppError(
                `El activo ${activo.codigo_patrimonial} está dado de baja y no puede recibir mantenimientos`,
                422
            );
        }

        const tecnico = await prisma.usuario.findUnique({
            where: { id: data.tecnico_id },
            select: { id: true, activo: true },
        });
        if (!tecnico) throw new AppError('El técnico indicado no existe', 404);
        if (!tecnico.activo) throw new AppError('El técnico indicado está inactivo', 422);

        const conflicto = await prisma.mantenimiento.findFirst({
            where: {
                activo_id: data.activo_id,
                estado: { in: [EstadoMantenimiento.PROGRAMADO, EstadoMantenimiento.EN_EJECUCION] },
                fecha_programada: new Date(data.fecha_programada),
            },
        });
        if (conflicto) {
            throw new AppError(
                'Ya existe un mantenimiento activo para ese activo en esa fecha',
                409
            );
        }

        const nuevoMantenimiento = await prisma.mantenimiento.create({
            data: {
                activo_id: data.activo_id,
                tecnico_id: data.tecnico_id,
                programado_por_id: programadoPorId,
                tipo: data.tipo,
                descripcion: data.descripcion,
                fecha_programada: new Date(data.fecha_programada),
                estado: EstadoMantenimiento.PROGRAMADO,
                observaciones: data.observaciones ?? null,
            },
            include: INCLUDE_MANTENIMIENTO,
        });

        // Acción infrecuente (solo admin) — el cliente hace un refetch simple.
        void emitirMantenimientoNuevo(nuevoMantenimiento.id);

        void NotificacionService.emitir({
            mantenimiento_id: nuevoMantenimiento.id,
            destinatario_id: nuevoMantenimiento.tecnico_id,
            tipo: TipoNotificacion.MANTENIMIENTO_ASIGNADO,
            titulo: 'Nuevo mantenimiento asignado',
            mensaje: `Se te asignó un mantenimiento ${nuevoMantenimiento.tipo.toLowerCase()} para el equipo ${activo.codigo_patrimonial}, programado para ${new Date(data.fecha_programada).toLocaleDateString('es-PE')}.`,
            enviar_email: true,
        }).catch(console.error);

        return nuevoMantenimiento;
    }

    // ── ACTUALIZAR DATOS (solo si está PROGRAMADO) ────────────────────────────
    static async actualizar(id: string, data: ActualizarMantenimientoDTO) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            select: { id: true, estado: true },
        });
        if (!mantenimiento) throw new AppError('Mantenimiento no encontrado', 404);

        if (mantenimiento.estado !== EstadoMantenimiento.PROGRAMADO) {
            throw new AppError(
                'Solo se pueden editar mantenimientos en estado PROGRAMADO',
                422
            );
        }

        return await prisma.mantenimiento.update({
            where: { id },
            data: {
                ...(data.tecnico_id !== undefined && { tecnico_id: data.tecnico_id }),
                ...(data.tipo !== undefined && { tipo: data.tipo }),
                ...(data.descripcion !== undefined && { descripcion: data.descripcion }),
                ...(data.observaciones !== undefined && { observaciones: data.observaciones ?? null }),
                ...(data.fecha_programada !== undefined && {
                    fecha_programada: new Date(data.fecha_programada),
                }),
            },
            include: INCLUDE_MANTENIMIENTO,
        });
    }

    // ── CAMBIAR ESTADO (con validación de transiciones y de propiedad) ────────
    static async cambiarEstado(
        id: string,
        data: CambiarEstadoDTO,
        usuarioId: string,
        usuarioRol: RolUsuario
    ) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            select: {
                id: true,
                estado: true,
                activo_id: true,
                tecnico_id: true,
                programado_por_id: true,
                tipo: true,
            },
        });
        if (!mantenimiento) throw new AppError('Mantenimiento no encontrado', 404);

        const transicionesPermitidas = TRANSICIONES_VALIDAS[mantenimiento.estado];
        if (!transicionesPermitidas.includes(data.estado)) {
            throw new AppError(
                `Transición inválida: ${mantenimiento.estado} → ${data.estado}`,
                422
            );
        }

        // Cancelar es exclusivo de administración — mismo criterio que ya
        // aplica el frontend (solo el admin ve el botón "Cancelar").
        if (data.estado === EstadoMantenimiento.CANCELADO && usuarioRol !== RolUsuario.ADMINISTRADOR) {
            throw new AppError('Solo un administrador puede cancelar un mantenimiento', 403);
        }

        // Iniciar/Finalizar: el técnico solo puede operar SU PROPIO
        // mantenimiento asignado. El admin puede operar cualquiera.
        if (
            usuarioRol === RolUsuario.TECNICO &&
            mantenimiento.tecnico_id !== usuarioId
        ) {
            throw new AppError(
                'Solo el técnico asignado puede modificar el estado de este mantenimiento',
                403
            );
        }

        const resultado = await prisma.$transaction(async (tx) => {
            const estadoActivo = (() => {
                if (data.estado === EstadoMantenimiento.EN_EJECUCION) return EstadoActivo.EN_MANTENIMIENTO;
                if (
                    data.estado === EstadoMantenimiento.FINALIZADO ||
                    data.estado === EstadoMantenimiento.CANCELADO
                ) return EstadoActivo.OPERATIVO;
                return null;
            })();

            if (estadoActivo !== null) {
                await tx.activo.update({
                    where: { id: mantenimiento.activo_id },
                    data: { estado: estadoActivo },
                });
            }

            return await tx.mantenimiento.update({
                where: { id },
                data: {
                    estado: data.estado,
                    observaciones: data.observaciones ?? null,
                    ...(data.fecha_realizada && {
                        fecha_realizada: new Date(data.fecha_realizada),
                    }),
                },
                include: INCLUDE_MANTENIMIENTO,
            });
        });

        void emitirMantenimientoActualizado({
            mantenimientoId: resultado.id,
            tecnicoId: resultado.tecnico.id,
            estado: resultado.estado,
            fechaRealizada: resultado.fecha_realizada?.toISOString() ?? null,
            timestamp: new Date().toISOString(),
        });

        if (data.estado === EstadoMantenimiento.FINALIZADO) {
            void NotificacionService.emitir({
                mantenimiento_id: resultado.id,
                destinatario_id: mantenimiento.programado_por_id,
                tipo: TipoNotificacion.MANTENIMIENTO_COMPLETADO,
                titulo: 'Mantenimiento completado',
                mensaje: `El mantenimiento ${mantenimiento.tipo.toLowerCase()} del equipo ${resultado.activo.codigo_patrimonial} fue finalizado por ${resultado.tecnico.nombre}.`,
                enviar_email: false,
            }).catch(console.error);
        }

        return resultado;
    }
}