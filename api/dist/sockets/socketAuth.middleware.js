// api/src/sockets/socketAuth.middleware.ts
// Middleware de autenticación para Socket.io.
// Verifica el JWT en el handshake antes de que la conexión se establezca.
// Un socket sin token válido se rechaza inmediatamente — nunca entra al sistema.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
export function socketAuthMiddleware(socket, next) {
    // El token llega en el handshake auth — nunca en query params (inseguro)
    const token = socket.handshake.auth['token'];
    if (!token) {
        next(new Error('AUTH_REQUIRED'));
        return;
    }
    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        // Adjuntar datos del usuario al socket — disponibles en todos los handlers
        socket.data = {
            usuarioId: decoded.id,
            nombre: decoded.nombre,
            rol: decoded.rol,
            area_id: decoded.area_id,
        };
        next();
    }
    catch {
        next(new Error('TOKEN_INVALIDO'));
    }
}
