// api/src/shared/sockets/socketAuth.middleware.ts
import jwt from 'jsonwebtoken';
import type { Socket } from 'socket.io';
import { env } from '#shared/config/env.js';
import type { RolUsuario } from '#generated/prisma/index.js';

export interface SocketData {
    usuarioId: string;
    nombre: string;
    rol: RolUsuario;
    area_id: string | null;
}

export function socketAuthMiddleware(
    socket: Socket,
    next: (err?: Error) => void
): void {
    // El token llega en el handshake auth — nunca en query params (inseguro)
    const token = socket.handshake.auth.token as string | undefined;

    if (!token) {
        next(new Error('AUTH_REQUIRED'));
        return;
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as {
            id: string;
            nombre: string;
            rol: RolUsuario;
            area_id: string | null;
        };

        // Adjuntar datos del usuario al socket — disponibles en todos los handlers
        socket.data = {
            usuarioId: decoded.id,
            nombre: decoded.nombre,
            rol: decoded.rol,
            area_id: decoded.area_id,
        } satisfies SocketData;

        next();
    } catch {
        next(new Error('TOKEN_INVALIDO'));
    }
}