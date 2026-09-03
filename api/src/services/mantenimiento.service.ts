// api/src/services/mantenimiento.service.ts
import prisma from '../config/prisma.js';
import {
    EstadoMantenimiento,
    EstadoActivo,
    TipoMantenimiento,
    Prisma
} from '../generated/prisma/index.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js';
import { AppError } from '../errors/AppError.js';
import type {
    CrearMantenimientoDTO,
    ActualizarMantenimientoDTO,
    CambiarEstadoDTO,
    FiltrosMantenimientoDTO,
} from '../schemas/mantenimiento.schema.js';

// ── Transiciones de estado válidas ────────────────────────────────────────────
// Mapa explícito del ciclo de vida: qué estados puede seguir a cada estado.
// Centralizado aquí — si el negocio cambia, solo se edita este mapa.
const TRANSICIONES_VALIDAS: Readonly<Record<EstadoMantenimiento, EstadoMantenimiento[]>> = {
    [EstadoMantenimiento.PROGRAMADO]: [EstadoMantenimiento.EN_EJECUCION, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.EN_EJECUCION]: [EstadoMantenimiento.FINALIZADO, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.FINALIZADO]: [], // Estado terminal
    [EstadoMantenimiento.CANCELADO]: [], // Estado terminal
};

// ── Include reutilizable ──────────────────────────────────────────────────────
// Definido una vez — si se necesita cambiar qué relaciones se cargan,
// se cambia aquí y aplica a todas las consultas.
const INCLUDE_MANTENIMIENTO = {
    activo: {
        select: {
            id: true,
            codigo_patrimonial: true,
            marca: true,
            modelo: true,
            estado: true,
        },
    },
    tecnico: {
        select: {
            id: true,
            nombre: true,
            email: true,
        },
    },
} as const;

// ── Servicio ──────────────────────────────────────────────────────────────────
export class MantenimientoService {

    // ── LISTADO CON FILTROS Y PAGINACIÓN ──────────────────────────────────────
    // static async obtenerTodos(filtros: FiltrosMantenimientoDTO) {
    //     const {
    //         activo_id, tecnico_id, tipo, estado,
    //         fecha_desde, fecha_hasta, page, limit, busqueda,
    //     } = filtros;

    //     // const where: Parameters<typeof prisma.mantenimiento.findMany>[0]['where'] = {};
    //     const where: Prisma.MantenimientoWhereInput = {};

    //     if (activo_id) where.activo_id = activo_id;
    //     if (tecnico_id) where.tecnico_id = tecnico_id;
    //     if (tipo) where.tipo = tipo;
    //     if (estado) where.estado = estado;

    //     if (fecha_desde ?? fecha_hasta) {
    //         where.fecha_programada = {
    //             ...(fecha_desde && { gte: new Date(fecha_desde) }),
    //             ...(fecha_hasta && { lte: new Date(fecha_hasta) }),
    //         };
    //     }

    //     //NUEVO: Integración del filtro de búsqueda global
    //     if (busqueda?.trim()) {
    //         const termino = busqueda.trim();
    //         where.OR = [
    //             {
    //                 activo: {
    //                     OR: [
    //                         { marca: { contains: termino, mode: 'insensitive' } },
    //                         { modelo: { contains: termino, mode: 'insensitive' } },
    //                         { codigo_patrimonial: { contains: termino, mode: 'insensitive' } },
    //                     ],
    //                 },
    //             },
    //             {
    //                 tecnico: {
    //                     nombre: { contains: termino, mode: 'insensitive' },
    //                 },
    //             },
    //         ];
    //     }

    //     const skip = (page - 1) * limit;

    //     const [mantenimientos, total] = await prisma.$transaction([
    //         prisma.mantenimiento.findMany({
    //             where,
    //             skip,
    //             take: limit,
    //             include: INCLUDE_MANTENIMIENTO,
    //             orderBy: { fecha_programada: 'asc' },
    //         }),
    //         prisma.mantenimiento.count({ where }),
    //     ]);

    //     return {
    //         data: mantenimientos,
    //         pagination: {
    //             total,
    //             page,
    //             limit,
    //             totalPages: Math.ceil(total / limit),
    //         },
    //     };
    // }
    /**
     * Obtiene una lista paginada de mantenimientos aplicando filtros de negocio.
     */
    static async obtenerTodos(filtros: FiltrosMantenimientoDTO) {
        // 1. Sanitización y cálculo de parámetros de paginación
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

        const where: Prisma.MantenimientoWhereInput = {};

        // 2. Aplicación de filtros exactos
        if (filtros.activo_id) where.activo_id = filtros.activo_id;
        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;
        if (filtros.tipo) where.tipo = filtros.tipo;
        if (filtros.estado) where.estado = filtros.estado;

        // 3. Filtros de rango de fechas
        if (filtros.fecha_desde || filtros.fecha_hasta) {
            where.fecha_programada = {
                ...(filtros.fecha_desde && { gte: new Date(filtros.fecha_desde) }),
                ...(filtros.fecha_hasta && { lte: new Date(filtros.fecha_hasta) }),
            };
        }

        // 4. Búsqueda global (Relacional y Case-Insensitive)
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

        // 5. Ejecución concurrente para máximo rendimiento (Lectura paralela)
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

        // 6. Retorno de la estructura de paginación de Dominio
        return buildPaginatedResponse(mantenimientos, total, page, limit);
    }

    // ── DETALLE ───────────────────────────────────────────────────────────────
    static async obtenerPorId(id: string) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            include: INCLUDE_MANTENIMIENTO,
        });
        if (!mantenimiento) throw new AppError('Mantenimiento no encontrado', 404);
        return mantenimiento;
    }

    // ── PRÓXIMOS MANTENIMIENTOS (para el dashboard y alertas) ─────────────────
    static async obtenerProximos(diasVista: number = 7) {
        const hoy = new Date();
        const hasta = new Date();
        hasta.setDate(hasta.getDate() + diasVista);

        return await prisma.mantenimiento.findMany({
            where: {
                estado: EstadoMantenimiento.PROGRAMADO,
                fecha_programada: {
                    gte: hoy,
                    lte: hasta,
                },
            },
            include: INCLUDE_MANTENIMIENTO,
            orderBy: { fecha_programada: 'asc' },
        });
    }

    // ── CREAR ─────────────────────────────────────────────────────────────────
    static async crear(data: CrearMantenimientoDTO) {
        // 1. Verificar que el activo existe y no está de baja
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

        // 2. Verificar que el técnico existe
        const tecnico = await prisma.usuario.findUnique({
            where: { id: data.tecnico_id },
            select: { id: true, activo: true },
        });
        if (!tecnico) throw new AppError('El técnico indicado no existe', 404);
        if (!tecnico.activo) throw new AppError('El técnico indicado está inactivo', 422);

        // 3. Verificar que no hay otro mantenimiento PROGRAMADO o EN_EJECUCION
        //    para el mismo activo en la misma fecha (evita duplicados)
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

        return await prisma.mantenimiento.create({
            data: {
                activo_id: data.activo_id,
                tecnico_id: data.tecnico_id,
                tipo: data.tipo,
                descripcion: data.descripcion,
                fecha_programada: new Date(data.fecha_programada),
                estado: EstadoMantenimiento.PROGRAMADO,
                observaciones: data.observaciones ?? null,
            },
            include: INCLUDE_MANTENIMIENTO,
        });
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

    // ── CAMBIAR ESTADO (con validación de transiciones) ───────────────────────
    static async cambiarEstado(id: string, data: CambiarEstadoDTO) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            select: { id: true, estado: true, activo_id: true },
        });
        if (!mantenimiento) throw new AppError('Mantenimiento no encontrado', 404);

        const transicionesPermitidas = TRANSICIONES_VALIDAS[mantenimiento.estado];
        if (!transicionesPermitidas.includes(data.estado)) {
            throw new AppError(
                `Transición inválida: ${mantenimiento.estado} → ${data.estado}`,
                422
            );
        }

        // Cuando el técnico inicia el mantenimiento, el activo pasa a EN_MANTENIMIENTO.
        // Cuando finaliza o cancela, vuelve a OPERATIVO.
        // Todo en una sola transacción — consistencia garantizada.
        return await prisma.$transaction(async (tx) => {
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
    }
}