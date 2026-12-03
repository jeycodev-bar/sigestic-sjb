// // api/src/shared/sockets/socketAuth.middleware.ts
// import jwt from 'jsonwebtoken';
// import type { Socket } from 'socket.io';
// import { env } from '#shared/config/env.js';
// import type { RolUsuario } from '#generated/prisma/index.js';

// export interface SocketData {
//     usuarioId: string;
//     nombre: string;
//     rol: RolUsuario;
//     area_id: string | null;
// }

// export function socketAuthMiddleware(
//     socket: Socket,
//     next: (err?: Error) => void
// ): void {
//     // El token llega en el handshake auth — nunca en query params (inseguro)
//     const token = socket.handshake.auth.token as string | undefined;

//     if (!token) {
//         next(new Error('AUTH_REQUIRED'));
//         return;
//     }

//     try {
//         const decoded = jwt.verify(token, env.JWT_SECRET) as {
//             id: string;
//             nombre: string;
//             rol: RolUsuario;
//             area_id: string | null;
//         };

//         // Adjuntar datos del usuario al socket — disponibles en todos los handlers
//         socket.data = {
//             usuarioId: decoded.id,
//             nombre: decoded.nombre,
//             rol: decoded.rol,
//             area_id: decoded.area_id,
//         } satisfies SocketData;

//         next();
//     } catch {
//         next(new Error('TOKEN_INVALIDO'));
//     }
// }



// api/src/shared/sockets/socketAuth.middleware.ts
import jwt from 'jsonwebtoken';
import type { Socket } from 'socket.io';
import prisma from '#shared/config/prisma.js';
import { env } from '#shared/config/env.js';
import type { RolUsuario } from '#generated/prisma/index.js';
import { crearLogger } from '#shared/utils/logger.util.js';
import { esUuid } from '#shared/utils/uuid.util.js';

const log = crearLogger('SocketAuth');

export interface SocketData {
    usuarioId: string;
    nombre: string;
    rol: RolUsuario;
    area_id: string | null;
    /** Instante (ms desde epoch) en que vence el token; null si el token no lo declara. */
    expiraEn: number | null;
}

// Únicos mensajes que se devuelven al cliente; cualquier otro fallo es ERROR_INTERNO
const ERRORES_PUBLICOS = new Set(['AUTH_REQUIRED', 'TOKEN_INVALIDO', 'CUENTA_INACTIVA']);

function leerToken(token: string): { usuarioId: string; expiraEn: number | null } {
    let decoded: unknown;
    try {
        decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
        throw new Error('TOKEN_INVALIDO');
    }

    if (typeof decoded !== 'object' || decoded === null || !('id' in decoded) || !esUuid(decoded.id)) {
        throw new Error('TOKEN_INVALIDO');
    }

    const expiraEn = 'exp' in decoded && typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
    return { usuarioId: decoded.id, expiraEn };
}

async function autenticar(socket: Socket): Promise<void> {
    // El token llega en el handshake auth — nunca en query params (inseguro)
    const token = socket.handshake.auth.token as unknown;
    if (typeof token !== 'string' || token === '') throw new Error('AUTH_REQUIRED');

    const { usuarioId, expiraEn } = leerToken(token);

    // Del token solo se confía en el id: rol, área y estado activo se leen de la base de datos,
    // para que una cuenta desactivada o con otro rol no conserve sus salas hasta que expire el token.
    const usuario = await prisma.usuario.findUnique({
        where: { id: usuarioId },
        select: { id: true, nombre: true, rol: true, area_id: true, activo: true },
    });
    if (!usuario?.activo) throw new Error('CUENTA_INACTIVA');

    socket.data = {
        usuarioId: usuario.id,
        nombre: usuario.nombre,
        rol: usuario.rol,
        area_id: usuario.area_id,
        expiraEn,
    } satisfies SocketData;
}

export function socketAuthMiddleware(
    socket: Socket,
    next: (err?: Error) => void
): void {
    autenticar(socket).then(
        () => {
            next();
        },
        (error: unknown) => {
            if (error instanceof Error && ERRORES_PUBLICOS.has(error.message)) {
                next(error);
                return;
            }
            log.error('Error autenticando el socket', error);
            next(new Error('ERROR_INTERNO'));
        }
    );
}
