// // api/src/modules/usuario/usuario.service.ts
// import bcrypt from 'bcrypt';
// import prisma from '#shared/config/prisma.js';
// import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
// import { RolUsuario } from '#generated/prisma/index.js';
// import { NotFoundError, ConflictError, InvalidStateError } from '#shared/errors/index.js';
// import type {
//     FiltrosUsuarioDTO,
//     CrearUsuarioDTO,
//     ActualizarUsuarioDTO,
// } from './usuario.schema.js';
// import type { Prisma } from '#generated/prisma/index.js';

// // Campos seguros que se devuelven en cualquier consulta — nunca el hash
// const SELECT_USUARIO_SEGURO = {
//     id: true,
//     nombre: true,
//     email: true,
//     rol: true,
//     activo: true,
//     area_id: true,  // ← campo escalar necesario para comparaciones
//     area: {
//         select: { id: true, nombre: true },
//     },
// } as const;

// const SALT_ROUNDS = 12;

// export class UsuarioService {

//     /**
//      * Obtiene una lista paginada de usuarios aplicando filtros de negocio.
//      * @param filtros DTO con los parámetros de búsqueda y paginación.
//      * @returns Objeto paginado de dominio sin datos sensibles (ej. contraseñas).
//      */
//     static async obtenerTodos(filtros: FiltrosUsuarioDTO) {
//         const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

//         const where: Prisma.UsuarioWhereInput = {};

//         // Se usa !== undefined para soportar valores false y enum
//         if (filtros.rol !== undefined) where.rol = filtros.rol;
//         if (filtros.activo !== undefined) where.activo = filtros.activo;
//         if (filtros.area_id !== undefined) where.area_id = filtros.area_id;

//         if (filtros.busqueda?.trim()) {
//             const termino = filtros.busqueda.trim();
//             where.OR = [
//                 { nombre: { contains: termino, mode: 'insensitive' } },
//                 { email: { contains: termino, mode: 'insensitive' } },
//             ];
//         }

//         const [usuarios, total] = await Promise.all([
//             prisma.usuario.findMany({
//                 where,
//                 skip,
//                 take,
//                 select: SELECT_USUARIO_SEGURO, // Capa de seguridad en la proyección
//                 orderBy: { nombre: 'asc' },
//             }),
//             prisma.usuario.count({ where }),
//         ]);

//         return buildPaginatedResponse(usuarios, total, page, limit);
//     }

//     static async obtenerPorId(id: string) {
//         const usuario = await prisma.usuario.findUnique({
//             where: { id },
//             select: SELECT_USUARIO_SEGURO,
//         });
//         if (!usuario) throw new NotFoundError('Usuario');
//         return usuario;
//     }

//     // Útil para selectores en formularios — devuelve solo id y nombre
//     static async obtenerTecnicosActivos() {
//         return await prisma.usuario.findMany({
//             where: {
//                 rol: RolUsuario.TECNICO,
//                 activo: true,
//             },
//             select: { id: true, nombre: true, email: true },
//             orderBy: { nombre: 'asc' },
//         });
//     }

//     static async crear(data: CrearUsuarioDTO) {
//         const existente = await prisma.usuario.findUnique({
//             where: { email: data.email },
//         });
//         if (existente) {
//             throw new ConflictError(`El correo "${data.email}" ya está registrado`);
//         }

//         if (data.area_id) {
//             const area = await prisma.area.findUnique({ where: { id: data.area_id } });
//             if (!area) throw new NotFoundError('Área');
//         }

//         const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

//         const nuevoUsuario = await prisma.usuario.create({
//             data: {
//                 nombre: data.nombre,
//                 email: data.email,
//                 password: passwordHash,
//                 rol: data.rol,
//                 area_id: data.area_id ?? null,
//             },
//             select: SELECT_USUARIO_SEGURO,
//         });

//         return nuevoUsuario;
//     }

//     static async actualizar(id: string, data: ActualizarUsuarioDTO) {
//         const usuario = await prisma.usuario.findUnique({
//             where: { id },
//             include: {
//                 activos_asignados: {
//                     select: {
//                         id: true,
//                         codigo_patrimonial: true,
//                         marca: true,
//                         modelo: true,
//                         area_id: true,
//                     },
//                 },
//             },
//         });
//         if (!usuario) throw new NotFoundError('Usuario');

//         const cambiandoArea =
//             data.area_id !== undefined &&
//             data.area_id !== null &&
//             data.area_id !== usuario.area_id;

//         const usuarioActualizado = await prisma.usuario.update({
//             where: { id },
//             data: {
//                 ...(data.nombre !== undefined && { nombre: data.nombre }),
//                 ...(data.rol !== undefined && { rol: data.rol }),
//                 ...(data.area_id !== undefined && { area_id: data.area_id ?? null }),
//             },
//             select: SELECT_USUARIO_SEGURO,
//         });

//         // Si cambió de área, detectar activos con inconsistencia — no
//         // bloqueamos ni modificamos nada, solo informamos al admin.
//         const activosAfectados = cambiandoArea
//             ? usuario.activos_asignados.filter(
//                 (a) => a.area_id === usuario.area_id
//             )
//             : [];

//         return {
//             usuario: usuarioActualizado,
//             advertencia: activosAfectados.length > 0
//                 ? `El usuario tiene ${activosAfectados.length} activo(s) asignado(s) en su área anterior que requieren revisión.`
//                 : null,
//             activosAfectados: activosAfectados.map((a) => ({
//                 id: a.id,
//                 codigo_patrimonial: a.codigo_patrimonial,
//                 descripcion: `${a.marca} ${a.modelo}`,
//             })),
//         };
//     }

//     static async cambiarEstado(id: string, activo: boolean, usuarioSolicitanteId: string) {
//         const usuario = await prisma.usuario.findUnique({ where: { id } });
//         if (!usuario) throw new NotFoundError('Usuario');

//         if (!activo) {
//             // Un administrador no puede desactivar su propia cuenta — evita que
//             // quede sin sesión activa para revertir la acción si fue un error,
//             // y es la misma categoría de protección que el chequeo de abajo:
//             // ambas existen para que el sistema nunca quede sin administración
//             // operativa por una sola acción.
//             if (id === usuarioSolicitanteId) {
//                 throw new InvalidStateError('No puedes desactivar tu propia cuenta');
//             }

//             // No permitir desactivar el último administrador activo
//             if (usuario.rol === RolUsuario.ADMINISTRADOR) {
//                 const adminsActivos = await prisma.usuario.count({
//                     where: { rol: RolUsuario.ADMINISTRADOR, activo: true },
//                 });
//                 if (adminsActivos <= 1) {
//                     throw new InvalidStateError('No se puede desactivar el único administrador activo del sistema');
//                 }
//             }
//         }

//         return await prisma.usuario.update({
//             where: { id },
//             data: { activo },
//             select: SELECT_USUARIO_SEGURO,
//         });
//     }

//     // Método específico para selectores — payload mínimo, accesible por técnicos.
//     // No usa paginación porque el volumen de una municipalidad es manejable.
//     static async obtenerTodosParaSelector() {
//         return await prisma.usuario.findMany({
//             where: { activo: true },
//             select: {
//                 id: true,
//                 nombre: true,
//                 email: true,
//                 rol: true,
//                 area_id: true,   // escalar para comparar con activo.area_id
//                 area: {
//                     select: { id: true, nombre: true },
//                 },
//             },
//             orderBy: [
//                 { area_id: 'asc' },
//                 { nombre: 'asc' },
//             ],
//         });
//     }
// }





// api/src/modules/usuario/usuario.service.ts
import bcrypt from 'bcrypt';
import prisma from '#shared/config/prisma.js';
import { getPaginationParams, buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import { EstadoMantenimiento, EstadoTicket, RolUsuario } from '#generated/prisma/index.js';
import { NotFoundError, ConflictError, InvalidStateError } from '#shared/errors/index.js';
import { invalidarSesionesDeUsuario } from '#shared/sockets/socketEmitter.js';
import type {
    FiltrosUsuarioDTO,
    CrearUsuarioDTO,
    ActualizarUsuarioDTO,
} from './usuario.schema.js';
import type { Prisma } from '#generated/prisma/index.js';

type Tx = Prisma.TransactionClient;

// Campos seguros que se devuelven en cualquier consulta — nunca el hash
const SELECT_USUARIO_SEGURO = {
    id: true,
    nombre: true,
    email: true,
    rol: true,
    activo: true,
    area_id: true, // campo escalar necesario para comparaciones
    area: {
        select: { id: true, nombre: true },
    },
} as const;

const SALT_ROUNDS = 12;

// Clave del candado de PostgreSQL que serializa las operaciones capaces de dejar
// al sistema sin administradores activos (desactivar o quitar el rol a uno).
const CANDADO_ADMINISTRACION = 7_426_001;

// Tickets en los que el usuario es el técnico responsable de un trabajo en curso
const ESTADOS_TICKET_CON_TECNICO = [
    EstadoTicket.ASIGNADO,
    EstadoTicket.EN_PROGRESO,
    EstadoTicket.EN_ESPERA,
];
const ESTADOS_MANTENIMIENTO_ACTIVOS = [
    EstadoMantenimiento.PROGRAMADO,
    EstadoMantenimiento.EN_EJECUCION,
];

async function bloquearAdministracion(tx: Tx): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${CANDADO_ADMINISTRACION})`;
}

/**
 * Sin este chequeo dentro del candado, dos administradores que se desactiven entre sí
 * a la vez verían, cada uno, al otro como activo y el sistema quedaría sin administración.
 */
async function exigirOtroAdministradorActivo(tx: Tx, usuarioId: string, mensaje: string): Promise<void> {
    const otros = await tx.usuario.count({
        where: { rol: RolUsuario.ADMINISTRADOR, activo: true, id: { not: usuarioId } },
    });
    if (otros === 0) throw new InvalidStateError(mensaje);
}

/** Un técnico desactivado dejaría tickets y mantenimientos sin nadie que pueda resolverlos. */
async function exigirSinTrabajoActivo(tx: Tx, usuarioId: string): Promise<void> {
    const tickets = await tx.ticket.count({
        where: { tecnico_id: usuarioId, estado: { in: ESTADOS_TICKET_CON_TECNICO } },
    });
    const mantenimientos = await tx.mantenimiento.count({
        where: { tecnico_id: usuarioId, estado: { in: ESTADOS_MANTENIMIENTO_ACTIVOS } },
    });
    if (tickets + mantenimientos > 0) {
        throw new InvalidStateError(
            `El usuario tiene ${tickets} ticket(s) y ${mantenimientos} mantenimiento(s) activos asignados. ` +
            'Resuélvelos, reasígnalos o cancélalos antes de continuar.'
        );
    }
}

export class UsuarioService {

    /**
     * Obtiene una lista paginada de usuarios aplicando filtros de negocio.
     * @param filtros DTO con los parámetros de búsqueda y paginación.
     * @returns Objeto paginado de dominio sin datos sensibles (ej. contraseñas).
     */
    static async obtenerTodos(filtros: FiltrosUsuarioDTO) {
        const { skip, take, page, limit } = getPaginationParams(filtros.page, filtros.limit);

        const where: Prisma.UsuarioWhereInput = {};

        // Se usa !== undefined para soportar valores false y enum
        if (filtros.rol !== undefined) where.rol = filtros.rol;
        if (filtros.activo !== undefined) where.activo = filtros.activo;
        if (filtros.area_id !== undefined) where.area_id = filtros.area_id;

        if (filtros.busqueda?.trim()) {
            const termino = filtros.busqueda.trim();
            where.OR = [
                { nombre: { contains: termino, mode: 'insensitive' } },
                { email: { contains: termino, mode: 'insensitive' } },
            ];
        }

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

        return buildPaginatedResponse(usuarios, total, page, limit);
    }

    static async obtenerPorId(id: string) {
        const usuario = await prisma.usuario.findUnique({
            where: { id },
            select: SELECT_USUARIO_SEGURO,
        });
        if (!usuario) throw new NotFoundError('Usuario');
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
            throw new ConflictError(`El correo "${data.email}" ya está registrado`);
        }

        if (data.area_id) {
            const area = await prisma.area.findUnique({
                where: { id: data.area_id },
                select: { id: true, activo: true },
            });
            if (!area) throw new NotFoundError('Área');
            if (!area.activo) throw new InvalidStateError('El área está inactiva');
        }

        const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

        return await prisma.usuario.create({
            data: {
                nombre: data.nombre,
                email: data.email,
                password: passwordHash,
                rol: data.rol,
                area_id: data.area_id ?? null,
            },
            select: SELECT_USUARIO_SEGURO,
        });
    }

    static async actualizar(id: string, data: ActualizarUsuarioDTO) {
        const { usuario, usuarioActualizado, cambiandoArea, cambiandoRol } = await prisma.$transaction(async (tx) => {
            await bloquearAdministracion(tx);

            const usuario = await tx.usuario.findUnique({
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
            if (!usuario) throw new NotFoundError('Usuario');

            const cambiandoArea =
                data.area_id !== undefined &&
                data.area_id !== null &&
                data.area_id !== usuario.area_id;
            const cambiandoRol = data.rol !== undefined && data.rol !== usuario.rol;

            if (cambiandoArea && data.area_id) {
                const area = await tx.area.findUnique({
                    where: { id: data.area_id },
                    select: { id: true, activo: true },
                });
                if (!area) throw new NotFoundError('Área');
                if (!area.activo) throw new InvalidStateError('El área está inactiva');
            }

            if (cambiandoRol) {
                if (usuario.rol === RolUsuario.ADMINISTRADOR) {
                    await exigirOtroAdministradorActivo(
                        tx,
                        id,
                        'No se puede quitar el rol de administrador al único administrador activo del sistema'
                    );
                }
                // Pasar a SOLICITANTE dejaría sin responsable el trabajo que tiene asignado
                if (data.rol === RolUsuario.SOLICITANTE) await exigirSinTrabajoActivo(tx, id);
            }

            const usuarioActualizado = await tx.usuario.update({
                where: { id },
                data: {
                    ...(data.nombre !== undefined && { nombre: data.nombre }),
                    ...(data.rol !== undefined && { rol: data.rol }),
                    ...(data.area_id !== undefined && { area_id: data.area_id ?? null }),
                },
                select: SELECT_USUARIO_SEGURO,
            });

            return { usuario, usuarioActualizado, cambiandoArea, cambiandoRol };
        });

        // Las salas de tiempo real y el menú del cliente dependen del rol: se cierra la sesión
        // para que vuelva a iniciar con sus permisos nuevos.
        if (cambiandoRol) invalidarSesionesDeUsuario(id, 'PERMISOS_MODIFICADOS');

        // Si cambió de área, detectar activos con inconsistencia — no
        // bloqueamos ni modificamos nada, solo informamos al admin.
        const activosAfectados = cambiandoArea
            ? usuario.activos_asignados.filter((a) => a.area_id === usuario.area_id)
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

    static async cambiarEstado(id: string, activo: boolean, usuarioSolicitanteId: string) {
        const usuarioActualizado = await prisma.$transaction(async (tx) => {
            if (!activo) await bloquearAdministracion(tx);

            const usuario = await tx.usuario.findUnique({
                where: { id },
                select: { id: true, rol: true },
            });
            if (!usuario) throw new NotFoundError('Usuario');

            if (!activo) {
                // Un administrador no puede desactivar su propia cuenta: se quedaría sin
                // sesión para revertir un error. Es la misma protección que el chequeo
                // siguiente: el sistema nunca debe quedar sin administración operativa.
                if (id === usuarioSolicitanteId) {
                    throw new InvalidStateError('No puedes desactivar tu propia cuenta');
                }

                if (usuario.rol === RolUsuario.ADMINISTRADOR) {
                    await exigirOtroAdministradorActivo(
                        tx,
                        id,
                        'No se puede desactivar el único administrador activo del sistema'
                    );
                }

                await exigirSinTrabajoActivo(tx, id);
            }

            return await tx.usuario.update({
                where: { id },
                data: { activo },
                select: SELECT_USUARIO_SEGURO,
            });
        });

        // Tras confirmar el cambio se corta su conexión en tiempo real; por HTTP,
        // AuthMiddleware.verifyToken ya lo rechaza en la siguiente petición.
        if (!activo) invalidarSesionesDeUsuario(id, 'CUENTA_DESACTIVADA');

        return usuarioActualizado;
    }

    // Método específico para selectores — payload mínimo, accesible por técnicos.
    // No usa paginación porque el volumen de una municipalidad es manejable.
    static async obtenerTodosParaSelector() {
        return await prisma.usuario.findMany({
            where: { activo: true },
            select: {
                id: true,
                nombre: true,
                email: true,
                rol: true,
                area_id: true, // escalar para comparar con activo.area_id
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
