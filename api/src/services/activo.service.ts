// api/src/services/activo.service.ts
import { Prisma } from '../generated/prisma/index.js';
import prisma from '../config/prisma.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js';
import { AppError } from '../errors/AppError.js';
import type {
    CrearActivoDTO,
    ActualizarActivoDTO,
    RegistrarTrasladoDTO,
    FiltrosActivoDTO,
} from '../schemas/activo.schema.js';

import fs from 'fs';
import path from 'path';

import { EstadoActivo, RolUsuario, EstadoTicket } from '../generated/prisma/index.js';

import type { CambiarEstadoActivoDTO } from '../schemas/activo.schema.js';

export class ActivoService {

    // ── LISTADO CON FILTROS Y PAGINACIÓN ─────────────────────────────────────
    // static async obtenerTodos(filtros: FiltrosActivoDTO) {
    //     const { categoria_id, area_id, estado, busqueda, page, limit } = filtros;

    //     const where: Record<string, unknown> = {};

    //     if (categoria_id) where.categoria_id = categoria_id;
    //     if (area_id) where.area_id = area_id;
    //     if (estado) where.estado = estado;
    //     if (busqueda) {
    //         where.OR = [
    //             { codigo_patrimonial: { contains: busqueda, mode: 'insensitive' } },
    //             { marca: { contains: busqueda, mode: 'insensitive' } },
    //             { modelo: { contains: busqueda, mode: 'insensitive' } },
    //             { numero_serie: { contains: busqueda, mode: 'insensitive' } },
    //             { nombre: { contains: busqueda, mode: 'insensitive' } },
    //         ];
    //     }

    //     const skip = (page - 1) * limit;

    //     const [activos, total] = await prisma.$transaction([
    //         prisma.activo.findMany({
    //             where,
    //             skip,
    //             take: limit,
    //             include: {
    //                 categoria: { select: { id: true, nombre: true } },
    //                 area: { select: { id: true, nombre: true } },
    //                 usuario_asignado: { select: { id: true, nombre: true, email: true } },
    //                 _count: { select: { tickets: true, mantenimientos: true } },
    //             },
    //             orderBy: { codigo_patrimonial: 'asc' },
    //         }),
    //         prisma.activo.count({ where }),
    //     ]);

    //     return {
    //         data: activos,
    //         pagination: {
    //             total,
    //             page,
    //             limit,
    //             totalPages: Math.ceil(total / limit),
    //         },
    //     };
    // }
    static async obtenerTodos(filtros: FiltrosActivoDTO) {
        // 1. Uso de la utilidad universal para sanitizar inputs
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

        // 2. Tipado estricto: Adiós a Record<string, unknown>
        const where: Prisma.ActivoWhereInput = {};

        if (filtros.categoria_id) where.categoria_id = filtros.categoria_id;
        if (filtros.area_id) where.area_id = filtros.area_id;

        // Si tienes un enum para el estado de los activos, asegúrate de castearlo
        if (filtros.estado) where.estado = filtros.estado;

        // Búsqueda full-text optimizada
        if (filtros.busqueda?.trim()) {
            const termino = filtros.busqueda.trim();
            where.OR = [
                { codigo_patrimonial: { contains: termino, mode: 'insensitive' } },
                { marca: { contains: termino, mode: 'insensitive' } },
                { modelo: { contains: termino, mode: 'insensitive' } },
                { numero_serie: { contains: termino, mode: 'insensitive' } },
                { nombre: { contains: termino, mode: 'insensitive' } },
            ];
        }

        // 3. Promise.all para lecturas concurrentes de alto rendimiento
        const [activos, total] = await Promise.all([
            prisma.activo.findMany({
                where,
                skip,
                take, // Usamos el take ya procesado
                include: {
                    categoria: { select: { id: true, nombre: true } },
                    area: { select: { id: true, nombre: true } },
                    usuario_asignado: { select: { id: true, nombre: true, email: true } },
                    _count: { select: { tickets: true, mantenimientos: true } },
                },
                orderBy: { codigo_patrimonial: 'asc' },
            }),
            prisma.activo.count({ where }),
        ]);

        // 4. Retornamos con la utilidad universal
        return buildPaginatedResponse(activos, total, page, limit);
    }

    // ── DETALLE DE UN ACTIVO ──────────────────────────────────────────────────
    static async obtenerPorId(id: string) {
        const activo = await prisma.activo.findUnique({
            where: { id },
            include: {
                categoria: { select: { id: true, nombre: true } },
                area: { select: { id: true, nombre: true } },
                usuario_asignado: { select: { id: true, nombre: true, email: true } },
                tickets: {
                    select: {
                        id: true,
                        numero_ticket: true,
                        titulo: true,
                        estado: true,
                        prioridad: true,
                        fecha_creacion: true,
                        solicitante: { select: { nombre: true } },
                        tecnico: { select: { nombre: true } },
                    },
                    orderBy: { fecha_creacion: 'desc' },
                    take: 10,
                },
                mantenimientos: {
                    select: {
                        id: true,
                        tipo: true,
                        estado: true,
                        fecha_programada: true,
                        fecha_realizada: true,
                        tecnico: { select: { nombre: true } },
                    },
                    orderBy: { fecha_programada: 'desc' },
                    take: 10,
                },
                traslados: {
                    select: {
                        id: true,
                        fecha_traslado: true,
                        motivo: true,
                        origen_area: { select: { nombre: true } },
                        destino_area: { select: { nombre: true } },
                        usuario_autoriza: { select: { nombre: true } },
                    },
                    orderBy: { fecha_traslado: 'desc' },
                    take: 10,
                },

                //CUENTA CUANTOS REGISTROS TOTALES DE TICKET Y MANTENIMIENTOS HAY
                // ── Fix: sin esto, activo._count llega undefined y el frontend cae siempre al fallback `?? 0` en la matriz de atributos.
                _count: {
                    select: { tickets: true, mantenimientos: true },
                },

            },
        });

        if (!activo) throw new AppError('Activo no encontrado', 404);
        return activo;
    }

    // ── CREAR ACTIVO ──────────────────────────────────────────────────────────
    static async crear(data: CrearActivoDTO) {
        const existente = await prisma.activo.findUnique({
            where: { codigo_patrimonial: data.codigo_patrimonial },
        });
        if (existente) {
            throw new AppError(
                `El código patrimonial "${data.codigo_patrimonial}" ya está registrado`,
                409
            );
        }

        const area = await prisma.area.findUnique({ where: { id: data.area_id } });
        if (!area) throw new AppError('El área indicada no existe', 404);

        const categoria = await prisma.categoriaActivo.findUnique({
            where: { id: data.categoria_id },
        });
        if (!categoria) throw new AppError('La categoría indicada no existe', 404);

        return await prisma.activo.create({
            data: {
                codigo_patrimonial: data.codigo_patrimonial,
                marca: data.marca,
                modelo: data.modelo,
                categoria_id: data.categoria_id,
                area_id: data.area_id,
                // Campos opcionales: convertimos undefined → null para Prisma
                nombre: data.nombre ?? null,
                numero_serie: data.numero_serie ?? null,
                observaciones: data.observaciones ?? null,
                usuario_asignado_id: data.usuario_asignado_id ?? null,
                estado: data.estado ?? 'OPERATIVO',
                fecha_adquisicion: data.fecha_adquisicion
                    ? new Date(data.fecha_adquisicion)
                    : null,
                valor_compra: data.valor_compra !== undefined
                    ? data.valor_compra
                    : null,
            },
            include: {
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                usuario_asignado: { select: { nombre: true } },
            },
        });
    }

    // ── ACTUALIZAR ACTIVO ─────────────────────────────────────────────────────
    static async actualizar(id: string, data: ActualizarActivoDTO) {
        const activo = await prisma.activo.findUnique({ where: { id } });
        if (!activo) throw new AppError('Activo no encontrado', 404);

        if (data.estado === 'DE_BAJA') {
            const ticketsAbiertos = await prisma.ticket.count({
                where: {
                    activo_id: id,
                    estado: { notIn: ['CERRADO', 'CANCELADO'] },
                },
            });
            if (ticketsAbiertos > 0) {
                throw new AppError(
                    `No se puede dar de baja un activo con ${ticketsAbiertos} ticket(s) activo(s)`,
                    422
                );
            }
        }

        // Construimos el payload explícitamente.
        // Prisma acepta undefined para "no cambiar" y null para "borrar el valor".
        // No usamos spread de 'data' para evitar pasar undefined donde Prisma
        // espera string | null con exactOptionalPropertyTypes activo.
        return await prisma.activo.update({
            where: { id },
            data: {
                ...(data.marca !== undefined && { marca: data.marca }),
                ...(data.modelo !== undefined && { modelo: data.modelo }),
                ...(data.estado !== undefined && { estado: data.estado }),
                ...(data.categoria_id !== undefined && { categoria_id: data.categoria_id }),
                ...(data.area_id !== undefined && { area_id: data.area_id }),
                ...(data.nombre !== undefined && { nombre: data.nombre ?? null }),
                ...(data.numero_serie !== undefined && { numero_serie: data.numero_serie ?? null }),
                ...(data.observaciones !== undefined && { observaciones: data.observaciones ?? null }),
                ...(data.usuario_asignado_id !== undefined && { usuario_asignado_id: data.usuario_asignado_id ?? null }),
                ...(data.valor_compra !== undefined && { valor_compra: data.valor_compra ?? null }),
                ...(data.fecha_adquisicion !== undefined && {
                    fecha_adquisicion: data.fecha_adquisicion
                        ? new Date(data.fecha_adquisicion)
                        : null,
                }),
            },
            include: {
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                usuario_asignado: { select: { nombre: true } },
            },
        });
    }

    // ── REGISTRAR TRASLADO ────────────────────────────────────────────────────
    // Transacción atómica: actualiza area_id del activo + crea registro de traslado
    static async registrarTraslado(
        activoId: string,
        data: RegistrarTrasladoDTO,
        usuarioAutorizaId: string
    ) {
        const activo = await prisma.activo.findUnique({ where: { id: activoId } });
        if (!activo) throw new AppError('Activo no encontrado', 404);

        if (activo.area_id === data.destino_area_id) {
            throw new AppError('El activo ya se encuentra en el área destino', 422);
        }

        if (activo.estado === 'DE_BAJA') {
            throw new AppError('No se puede trasladar un activo dado de baja', 422);
        }

        const areaDestino = await prisma.area.findUnique({
            where: { id: data.destino_area_id },
        });
        if (!areaDestino) throw new AppError('El área destino no existe', 404);

        return await prisma.$transaction(async (tx) => {
            // 1. Mover el activo al nuevo área
            const activoActualizado = await tx.activo.update({
                where: { id: activoId },
                data: {
                    area_id: data.destino_area_id,
                    // Al trasladar, se desvincula del usuario anterior
                    usuario_asignado_id: null,
                },
            });

            // 2. Registrar el traslado en el historial
            const traslado = await tx.traslado.create({
                data: {
                    activo_id: activoId,
                    origen_area_id: activo.area_id,
                    destino_area_id: data.destino_area_id,
                    motivo: data.motivo,
                    usuario_autoriza_id: usuarioAutorizaId,
                },
                include: {
                    origen_area: { select: { nombre: true } },
                    destino_area: { select: { nombre: true } },
                    usuario_autoriza: { select: { nombre: true } },
                },
            });

            return { activo: activoActualizado, traslado };
        });
    }

    // ── ESTADÍSTICAS PARA DASHBOARD ───────────────────────────────────────────
    static async obtenerEstadisticas() {
        const [porEstado, porCategoria, totalActivos] = await prisma.$transaction([
            prisma.activo.groupBy({
                by: ['estado'],
                _count: { _all: true },
            }),
            prisma.activo.groupBy({
                by: ['categoria_id'],
                _count: { _all: true },
                orderBy: { _count: { categoria_id: 'desc' } },
                take: 5,
            }),
            prisma.activo.count(),
        ]);

        // Resolver nombres de categorías
        const categoriaIds = porCategoria.map((c) => c.categoria_id);
        const categorias = await prisma.categoriaActivo.findMany({
            where: { id: { in: categoriaIds } },
            select: { id: true, nombre: true },
        });
        const mapCategorias = Object.fromEntries(categorias.map((c) => [c.id, c.nombre]));

        return {
            totalActivos,
            porEstado: porEstado.map((e) => ({ estado: e.estado, cantidad: e._count._all })),
            porCategoria: porCategoria.map((c) => ({
                categoria: mapCategorias[c.categoria_id] ?? 'Desconocida',
                cantidad: c._count._all,
            })),
        };
    }

    // ── CATÁLOGO: CATEGORÍAS DE ACTIVOS ───────────────────────────────────────
    static async obtenerCategorias() {
        return await prisma.categoriaActivo.findMany({
            where: { activo: true },
            select: { id: true, nombre: true },
            orderBy: { nombre: 'asc' },
        });
    }



    // Agrega al ActivoService existente:

    // api/src/services/activo.service.ts — reemplaza el método asignarUsuario
    static async asignarUsuario(activoId: string, usuarioId: string | null) {
        const activo = await prisma.activo.findUnique({
            where: { id: activoId },
            select: {
                id: true,
                codigo_patrimonial: true,
                estado: true,
                area_id: true,
                usuario_asignado_id: true,
            },
        });
        if (!activo) throw new AppError('Activo no encontrado', 404);

        if (activo.estado === EstadoActivo.DE_BAJA) {
            throw new AppError('No se puede asignar un activo dado de baja', 422);
        }

        if (usuarioId === null) {
            return {
                activo: await prisma.activo.update({
                    where: { id: activoId },
                    data: { usuario_asignado_id: null },
                    include: {
                        categoria: { select: { nombre: true } },
                        area: { select: { nombre: true } },
                        usuario_asignado: { select: { id: true, nombre: true, email: true } },
                    },
                }),
                advertencia: null,
            };
        }

        const usuario = await prisma.usuario.findUnique({
            where: { id: usuarioId },
            select: { id: true, nombre: true, activo: true, area_id: true },
        });
        if (!usuario) throw new AppError('Usuario no encontrado', 404);
        if (!usuario.activo) throw new AppError('No se puede asignar a un usuario inactivo', 422);

        // Diferente área: permitimos pero advertimos
        // Es decisión del administrador — no del sistema
        const advertencia =
            usuario.area_id !== activo.area_id
                ? 'El usuario no pertenece al área del activo. Verifica que la asignación sea correcta antes de confirmar.'
                : null;

        const activoActualizado = await prisma.activo.update({
            where: { id: activoId },
            data: { usuario_asignado_id: usuarioId },
            include: {
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                usuario_asignado: { select: { id: true, nombre: true, email: true } },
            },
        });

        return { activo: activoActualizado, advertencia };
    }

    // Obtener usuarios de un área específica — para el selector del modal
    static async obtenerUsuariosPorArea(area_id: string) {
        return await prisma.usuario.findMany({
            where: {
                area_id,
                activo: true,
            },
            select: {
                id: true,
                nombre: true,
                email: true,
                rol: true,
            },
            orderBy: { nombre: 'asc' },
        });
    }

    static async cambiarEstado(
        id: string,
        dto: CambiarEstadoActivoDTO,
        usuarioRol: RolUsuario
    ) {
        const activo = await prisma.activo.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { tickets: true },
                },
            },
        });
        if (!activo) throw new AppError('Activo no encontrado', 404);

        // Reglas de negocio por estado y rol
        // TÉCNICO: solo puede pasar a EN_MANTENIMIENTO y de vuelta a OPERATIVO
        // ADMIN: puede cambiar a cualquier estado
        const transicionesPermitidas: Partial<Record<RolUsuario, EstadoActivo[]>> = {
            [RolUsuario.TECNICO]: [
                EstadoActivo.OPERATIVO,
                EstadoActivo.EN_MANTENIMIENTO,
            ],
            [RolUsuario.ADMINISTRADOR]: [
                EstadoActivo.OPERATIVO,
                EstadoActivo.EN_MANTENIMIENTO,
                EstadoActivo.EN_ALMACEN,
                EstadoActivo.DE_BAJA,
            ],
        };

        const permitidos = transicionesPermitidas[usuarioRol] ?? [];
        if (!permitidos.includes(dto.estado)) {
            throw new AppError(
                `Tu rol no tiene permiso para cambiar el activo al estado ${dto.estado}`,
                403
            );
        }

        // No dar de baja con tickets activos
        if (dto.estado === EstadoActivo.DE_BAJA) {
            const ticketsAbiertos = await prisma.ticket.count({
                where: {
                    activo_id: id,
                    estado: { notIn: [EstadoTicket.CERRADO, EstadoTicket.CANCELADO] },
                },
            });
            if (ticketsAbiertos > 0) {
                throw new AppError(
                    `No se puede dar de baja un activo con ${ticketsAbiertos} ticket(s) activo(s)`,
                    422
                );
            }
        }

        // No poner EN_ALMACEN si tiene usuario asignado
        if (
            dto.estado === EstadoActivo.EN_ALMACEN &&
            activo.usuario_asignado_id !== null
        ) {
            throw new AppError(
                'Desasigna el responsable antes de mover el activo a almacén',
                422
            );
        }

        return await prisma.activo.update({
            where: { id },
            data: {
                estado: dto.estado,
                observaciones: dto.observaciones
                    ? `${activo.observaciones ?? ''}\n[${new Date().toLocaleDateString('es-PE')}] ${dto.observaciones}`.trim()
                    : activo.observaciones,
            },
            include: {
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                usuario_asignado: { select: { id: true, nombre: true, email: true } },
            },
        });
    }


    //Métodos para subir imágenes
    static async subirImagen(
        activoId: string,
        rutaArchivo: string
    ): Promise<{ imagen_url: string }> {
        const activo = await prisma.activo.findUnique({
            where: { id: activoId },
            select: { id: true, imagen_url: true },
        });
        if (!activo) throw new AppError('Activo no encontrado', 404);

        // Si ya tenía imagen, eliminar el archivo anterior del disco
        if (activo.imagen_url) {
            const rutaAnterior = path.join(process.cwd(), activo.imagen_url);
            if (fs.existsSync(rutaAnterior)) {
                fs.unlinkSync(rutaAnterior);
            }
        }

        // La ruta se guarda relativa — portable entre entornos
        const imagen_url = `/uploads/activos/${path.basename(rutaArchivo)}`;

        await prisma.activo.update({
            where: { id: activoId },
            data: { imagen_url },
        });

        return { imagen_url };
    }

    static async eliminarImagen(activoId: string): Promise<void> {
        const activo = await prisma.activo.findUnique({
            where: { id: activoId },
            select: { id: true, imagen_url: true },
        });
        if (!activo) throw new AppError('Activo no encontrado', 404);
        if (!activo.imagen_url) throw new AppError('El activo no tiene imagen', 422);

        const rutaFisica = path.join(process.cwd(), activo.imagen_url);
        if (fs.existsSync(rutaFisica)) {
            fs.unlinkSync(rutaFisica);
        }

        await prisma.activo.update({
            where: { id: activoId },
            data: { imagen_url: null },
        });
    }
}