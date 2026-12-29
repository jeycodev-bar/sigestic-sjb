// api/src/modules/mantenimiento/mantenimiento.service.ts
import prisma from '#shared/config/prisma.js';
import {
    EstadoMantenimiento,
    EstadoActivo,
    RolUsuario,
    type Prisma
} from '#generated/prisma/index.js';
import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import { NotFoundError, ConflictError, InvalidStateError, ForbiddenError } from '#shared/errors/index.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { TipoNotificacion } from '#generated/prisma/index.js';
import {
    emitirMantenimientoNuevo,
    emitirMantenimientoActualizado,
} from '#shared/sockets/socketEmitter.js';
import type {
    CrearMantenimientoDTO,
    ActualizarMantenimientoDTO,
    CambiarEstadoDTO,
    FiltrosMantenimientoDTO,
} from './mantenimiento.schema.js';

const TRANSICIONES_VALIDAS: Readonly<Record<EstadoMantenimiento, EstadoMantenimiento[]>> = {
    [EstadoMantenimiento.PROGRAMADO]: [EstadoMantenimiento.EN_EJECUCION, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.EN_EJECUCION]: [EstadoMantenimiento.FINALIZADO, EstadoMantenimiento.CANCELADO],
    [EstadoMantenimiento.FINALIZADO]: [],
    [EstadoMantenimiento.CANCELADO]: [],
};

const INCLUDE_MANTENIMIENTO = {
    activo: {
        select: {
            id: true,
            codigo_patrimonial: true,
            marca: true,
            modelo: true,
            estado: true,
            imagen_url: true,
        },
    },
    tecnico: {
        select: { id: true, nombre: true, email: true },
    },
    programado_por: {
        select: { id: true, nombre: true, email: true },
    },
} as const;

export class MantenimientoService {

    static async obtenerTodos(
        filtros: FiltrosMantenimientoDTO,
        usuarioId: string,
        usuarioRol: RolUsuario
    ) {
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);
        const where: Prisma.MantenimientoWhereInput = {};

        if (filtros.activo_id) where.activo_id = filtros.activo_id;
        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;
        if (filtros.tipo) where.tipo = filtros.tipo;
        if (filtros.estado) where.estado = filtros.estado;

        // Un técnico solo debe ver sus propios mantenimientos asignados.
        // Se sobreescribe deliberadamente cualquier `tecnico_id` que llegue
        // por query — la restricción de negocio nunca debe depender de lo
        // que el cliente decida enviar. El ADMINISTRADOR conserva visión total.
        if (usuarioRol === RolUsuario.TECNICO) {
            where.tecnico_id = usuarioId;
        }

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
                    tecnico: { nombre: { contains: termino, mode: 'insensitive' } },
                },
            ];
        }

        const [mantenimientos, total] = await Promise.all([
            prisma.mantenimiento.findMany({
                where,
                skip,
                take,
                include: INCLUDE_MANTENIMIENTO,
                // Más reciente asignado primero — por fecha de creación del
                // registro, no por fecha programada (que es una fecha futura
                // planeada, un criterio distinto).
                orderBy: { fecha_creacion: 'desc' },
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
        if (!mantenimiento) throw new NotFoundError('Mantenimiento');
        return mantenimiento;
    }

    static async obtenerProximos(diasVista = 7) {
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

    static async crear(data: CrearMantenimientoDTO, programadoPorId: string) {
        const activo = await prisma.activo.findUnique({
            where: { id: data.activo_id },
            select: { id: true, estado: true, codigo_patrimonial: true },
        });
        if (!activo) throw new NotFoundError('Activo');
        if (activo.estado === EstadoActivo.DE_BAJA) {
            throw new InvalidStateError(
                `El activo ${activo.codigo_patrimonial} está dado de baja y no puede recibir mantenimientos`
            );
        }

        const tecnico = await prisma.usuario.findUnique({
            where: { id: data.tecnico_id },
            select: { id: true, activo: true },
        });
        if (!tecnico) throw new NotFoundError('Técnico');
        if (!tecnico.activo) throw new InvalidStateError('El técnico indicado está inactivo');

        const conflicto = await prisma.mantenimiento.findFirst({
            where: {
                activo_id: data.activo_id,
                estado: { in: [EstadoMantenimiento.PROGRAMADO, EstadoMantenimiento.EN_EJECUCION] },
                fecha_programada: new Date(data.fecha_programada),
            },
        });
        if (conflicto) {
            throw new ConflictError('Ya existe un mantenimiento activo para ese activo en esa fecha');
        }

        const nuevoMantenimiento = await transaccionConAvisos(async (tx, avisar) => {
            const creado = await tx.mantenimiento.create({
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

            await avisar({
                mantenimiento_id: creado.id,
                destinatario_id: creado.tecnico_id,
                tipo: TipoNotificacion.MANTENIMIENTO_ASIGNADO,
                titulo: 'Nuevo mantenimiento asignado',
                mensaje: `Se te asignó un mantenimiento ${creado.tipo.toLowerCase()} para el equipo ${activo.codigo_patrimonial}, programado para ${new Date(data.fecha_programada).toLocaleDateString('es-PE')}.`,
                enviar_email: true,
            });
            return creado;
        });

        emitirMantenimientoNuevo(nuevoMantenimiento.id);

        return nuevoMantenimiento;
    }

    static async actualizar(id: string, data: ActualizarMantenimientoDTO) {
        const mantenimiento = await prisma.mantenimiento.findUnique({
            where: { id },
            select: { id: true, estado: true },
        });
        if (!mantenimiento) throw new NotFoundError('Mantenimiento');

        if (mantenimiento.estado !== EstadoMantenimiento.PROGRAMADO) {
            throw new InvalidStateError('Solo se pueden editar mantenimientos en estado PROGRAMADO');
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
        if (!mantenimiento) throw new NotFoundError('Mantenimiento');

        const transicionesPermitidas = TRANSICIONES_VALIDAS[mantenimiento.estado];
        if (!transicionesPermitidas.includes(data.estado)) {
            throw new InvalidStateError(`Transición inválida: ${mantenimiento.estado} → ${data.estado}`);
        }

        if (data.estado === EstadoMantenimiento.CANCELADO && usuarioRol !== RolUsuario.ADMINISTRADOR) {
            throw new ForbiddenError('Solo un administrador puede cancelar un mantenimiento');
        }

        if (usuarioRol === RolUsuario.TECNICO && mantenimiento.tecnico_id !== usuarioId) {
            throw new ForbiddenError('Solo el técnico asignado puede modificar el estado de este mantenimiento');
        }

        const resultado = await transaccionConAvisos(async (tx, avisar) => {
            if (data.estado === EstadoMantenimiento.EN_EJECUCION) {
                const { count } = await tx.activo.updateMany({
                    where: { id: mantenimiento.activo_id, estado: { not: EstadoActivo.DE_BAJA } },
                    data: { estado: EstadoActivo.EN_MANTENIMIENTO },
                });
                if (count === 0) throw new InvalidStateError('El activo está de baja');
            } else if (mantenimiento.estado === EstadoMantenimiento.EN_EJECUCION) {
                // Solo se libera si no queda otro mantenimiento en curso
                const otros = await tx.mantenimiento.count({
                    where: {
                        activo_id: mantenimiento.activo_id,
                        estado: EstadoMantenimiento.EN_EJECUCION,
                        id: { not: id },
                    },
                });
                if (otros === 0) {
                    await tx.activo.updateMany({
                        where: { id: mantenimiento.activo_id, estado: EstadoActivo.EN_MANTENIMIENTO },
                        data: { estado: EstadoActivo.OPERATIVO },
                    });
                }
            }

            const actualizado = await tx.mantenimiento.update({
                where: { id },
                data: {
                    estado: data.estado,
                    ...(data.observaciones !== undefined && { observaciones: data.observaciones }),
                    ...(data.fecha_realizada && {
                        fecha_realizada: new Date(data.fecha_realizada),
                    }),
                },
                include: INCLUDE_MANTENIMIENTO,
            });

            if (data.estado === EstadoMantenimiento.FINALIZADO) {
                await avisar({
                    mantenimiento_id: actualizado.id,
                    destinatario_id: mantenimiento.programado_por_id,
                    tipo: TipoNotificacion.MANTENIMIENTO_COMPLETADO,
                    titulo: 'Mantenimiento completado',
                    mensaje: `El mantenimiento ${mantenimiento.tipo.toLowerCase()} del equipo ${actualizado.activo.codigo_patrimonial} fue finalizado por ${actualizado.tecnico.nombre}.`,
                    enviar_email: false,
                });
            }
            return actualizado;
        });

        emitirMantenimientoActualizado({
            mantenimientoId: resultado.id,
            tecnicoId: resultado.tecnico.id,
            estado: resultado.estado,
            fechaRealizada: resultado.fecha_realizada?.toISOString() ?? null,
            timestamp: new Date().toISOString(),
        });


        return resultado;
    }
}