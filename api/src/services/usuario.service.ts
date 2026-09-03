// api/src/services/usuario.service.ts
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js';
import { RolUsuario } from '../generated/prisma/index.js';
import { AppError } from '../errors/AppError.js';
import type {
    FiltrosUsuarioDTO,
    CrearUsuarioDTO,
    ActualizarUsuarioDTO,
} from '../schemas/usuario.schema.js';
import type { Prisma } from '../generated/prisma/index.js';

// Campos seguros que se devuelven en cualquier consulta — nunca el hash
const SELECT_USUARIO_SEGURO = {
    id: true,
    nombre: true,
    email: true,
    rol: true,
    activo: true,
    area_id: true,  // ← campo escalar necesario para comparaciones
    area: {
        select: { id: true, nombre: true },
    },
} as const;

const SALT_ROUNDS = 12;

export class UsuarioService {

    // static async obtenerTodos(filtros: FiltrosUsuarioDTO) {
    //     const { rol, activo, area_id, busqueda, page, limit } = filtros;

    //     const where: Prisma.UsuarioWhereInput = {};

    //     if (rol !== undefined) where.rol = rol;
    //     if (activo !== undefined) where.activo = activo;
    //     if (area_id !== undefined) where.area_id = area_id;

    //     if (busqueda) {
    //         where.OR = [
    //             { nombre: { contains: busqueda, mode: 'insensitive' } },
    //             { email: { contains: busqueda, mode: 'insensitive' } },
    //         ];
    //     }

    //     const skip = (page - 1) * limit;

    //     const [usuarios, total] = await prisma.$transaction([
    //         prisma.usuario.findMany({
    //             where,
    //             skip,
    //             take: limit,
    //             select: SELECT_USUARIO_SEGURO,
    //             orderBy: { nombre: 'asc' },
    //         }),
    //         prisma.usuario.count({ where }),
    //     ]);

    //     return {
    //         data: usuarios,
    //         pagination: {
    //             total,
    //             page,
    //             limit,
    //             totalPages: Math.ceil(total / limit),
    //         },
    //     };
    // }
    /**
     * Obtiene una lista paginada de usuarios aplicando filtros de negocio.
     * @param filtros DTO con los parámetros de búsqueda y paginación.
     * @returns Objeto paginado de dominio sin datos sensibles (ej. contraseñas).
     */
    static async obtenerTodos(filtros: FiltrosUsuarioDTO) {
        // 1. Sanitización universal de paginación
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

        const where: Prisma.UsuarioWhereInput = {};

        // 2. Filtros estrictos (Se usa !== undefined para soportar valores false y enum)
        if (filtros.rol !== undefined) where.rol = filtros.rol;
        if (filtros.activo !== undefined) where.activo = filtros.activo;
        if (filtros.area_id !== undefined) where.area_id = filtros.area_id;

        // 3. Búsqueda global (Case-insensitive)
        if (filtros.busqueda?.trim()) {
            const termino = filtros.busqueda.trim();
            where.OR = [
                { nombre: { contains: termino, mode: 'insensitive' } },
                { email: { contains: termino, mode: 'insensitive' } },
            ];
        }

        // 4. Ejecución concurrente sin bloquear la DB
        const [usuarios, total] = await Promise.all([
            prisma.usuario.findMany({
                where,
                skip,
                take,
                select: SELECT_USUARIO_SEGURO, // Capa de seguridad en la proyección
                orderBy: { nombre: 'asc' },
            }),
            prisma.usuario.count({ where }),
        ]);

        // 5. Respuesta empaquetada
        return buildPaginatedResponse(usuarios, total, page, limit);
    }

    static async obtenerPorId(id: string) {
        const usuario = await prisma.usuario.findUnique({
            where: { id },
            select: SELECT_USUARIO_SEGURO,
        });
        if (!usuario) throw new AppError('Usuario no encontrado', 404);
        return usuario;
    }

    // Útil para selectores en formularios — devuelve solo id y nombre
    static async obtenerTecnicosActivos() {
        return await prisma.usuario.findMany({
            where: {
                rol: RolUsuario.TECNICO,
                activo: true,
            },
            select: { id: true, nombre: true, email: true },
            orderBy: { nombre: 'asc' },
        });
    }

    static async crear(data: CrearUsuarioDTO) {
        const existente = await prisma.usuario.findUnique({
            where: { email: data.email },
        });
        if (existente) {
            throw new AppError(`El correo "${data.email}" ya está registrado`, 409);
        }

        if (data.area_id) {
            const area = await prisma.area.findUnique({ where: { id: data.area_id } });
            if (!area) throw new AppError('El área indicada no existe', 404);
        }

        const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

        const nuevoUsuario = await prisma.usuario.create({
            data: {
                nombre: data.nombre,
                email: data.email,
                password: passwordHash,
                rol: data.rol,
                area_id: data.area_id ?? null,
            },
            select: SELECT_USUARIO_SEGURO,
        });

        return nuevoUsuario;
    }

    // static async actualizar(id: string, data: ActualizarUsuarioDTO) {
    //     const usuario = await prisma.usuario.findUnique({ where: { id } });
    //     if (!usuario) throw new AppError('Usuario no encontrado', 404);

    //     return await prisma.usuario.update({
    //         where: { id },
    //         data: {
    //             ...(data.nombre !== undefined && { nombre: data.nombre }),
    //             ...(data.rol !== undefined && { rol: data.rol }),
    //             ...(data.area_id !== undefined && { area_id: data.area_id ?? null }),
    //         },
    //         select: SELECT_USUARIO_SEGURO,
    //     });
    // }
    static async actualizar(id: string, data: ActualizarUsuarioDTO) {
        const usuario = await prisma.usuario.findUnique({
            where: { id },
            include: {
                activos_asignados: {
                    select: {
                        id: true,
                        codigo_patrimonial: true,
                        marca: true,
                        modelo: true,
                        area_id: true,
                    },
                },
            },
        });
        if (!usuario) throw new AppError('Usuario no encontrado', 404);

        const cambiandoArea =
            data.area_id !== undefined &&
            data.area_id !== null &&
            data.area_id !== usuario.area_id;

        // Ejecutar la actualización
        const usuarioActualizado = await prisma.usuario.update({
            where: { id },
            data: {
                ...(data.nombre !== undefined && { nombre: data.nombre }),
                ...(data.rol !== undefined && { rol: data.rol }),
                ...(data.area_id !== undefined && { area_id: data.area_id ?? null }),
            },
            select: SELECT_USUARIO_SEGURO,
        });

        // Si cambió de área, detectar activos con inconsistencia
        // No bloqueamos ni modificamos nada — solo informamos al admin
        const activosAfectados = cambiandoArea
            ? usuario.activos_asignados.filter(
                (a) => a.area_id === usuario.area_id
            )
            : [];

        return {
            usuario: usuarioActualizado,
            advertencia: activosAfectados.length > 0
                ? `El usuario tiene ${activosAfectados.length} activo(s) asignado(s) en su área anterior que requieren revisión.`
                : null,
            activosAfectados: activosAfectados.map((a) => ({
                id: a.id,
                codigo_patrimonial: a.codigo_patrimonial,
                descripcion: `${a.marca} ${a.modelo}`,
            })),
        };
    }

    static async cambiarEstado(id: string, activo: boolean) {
        const usuario = await prisma.usuario.findUnique({ where: { id } });
        if (!usuario) throw new AppError('Usuario no encontrado', 404);

        // No permitir desactivar el último administrador activo
        if (!activo && usuario.rol === RolUsuario.ADMINISTRADOR) {
            const adminsActivos = await prisma.usuario.count({
                where: { rol: RolUsuario.ADMINISTRADOR, activo: true },
            });
            if (adminsActivos <= 1) {
                throw new AppError(
                    'No se puede desactivar el único administrador activo del sistema',
                    422
                );
            }
        }

        return await prisma.usuario.update({
            where: { id },
            data: { activo },
            select: SELECT_USUARIO_SEGURO,
        });
    }

    // Método específico para selectores — payload mínimo, accesible por técnicos
    // No usa paginación porque el volumen de una municipalidad es manejable
    static async obtenerTodosParaSelector() {
        return await prisma.usuario.findMany({
            where: { activo: true },
            select: {
                id: true,
                nombre: true,
                email: true,
                rol: true,
                area_id: true,   // escalar para comparar con activo.area_id
                area: {
                    select: { id: true, nombre: true },
                },
            },
            orderBy: [
                { area_id: 'asc' },
                { nombre: 'asc' },
            ],
        });
    }
}