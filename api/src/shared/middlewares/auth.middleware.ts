// api/src/shared/middlewares/auth.middleware.ts
import { sesionVigente } from '#modules/auth/auth.token.js';
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "#shared/config/prisma.js";
import type { RolUsuario } from "#generated/prisma/index.js";
import { env } from "#shared/config/env.js";
import { UnauthorizedError, ForbiddenError } from "#shared/errors/index.js";

export class AuthMiddleware {
    /**
     * Valida el JWT y vuelve a leer al usuario en la base de datos: del token solo
     * se confía en el id. Así, desactivar a un usuario o cambiarle el rol o el área
     * surte efecto en la siguiente petición y no cuando el token expira (8 h).
     */
    /** Sesión válida y con la contraseña inicial ya cambiada. */
    static verifyToken(req: Request, res: Response, next: NextFunction): Promise<void> {
        return AuthMiddleware.autenticar(req, res, next, false);
    }

    /** Solo para /auth/me y el cambio de contraseña. */
    static verifyTokenParaCambio(req: Request, res: Response, next: NextFunction): Promise<void> {
        return AuthMiddleware.autenticar(req, res, next, true);
    }

    private static async autenticar(
        req: Request,
        _res: Response,
        next: NextFunction,
        permitirCambioPendiente: boolean
    ): Promise<void> {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader?.startsWith("Bearer ")) {
                next(new UnauthorizedError("Acceso denegado. Token no proporcionado o inválido."));
                return;
            }

            const token = authHeader.split(" ")[1];
            if (!token) {
                next(new UnauthorizedError("Formato de token malformado."));
                return;
            }

            let usuarioId: string;
            let payload: unknown;
            try {
                const decoded: unknown = jwt.verify(token, env.JWT_SECRET);
                payload = decoded;
                const id = typeof decoded === 'object' && decoded !== null && 'id' in decoded ? decoded.id : undefined;
                if (typeof id !== 'string') {
                    next(new UnauthorizedError('Token inválido o ha expirado.'));
                    return;
                }
                usuarioId = id;
            } catch {
                next(new UnauthorizedError('Token inválido o ha expirado.'));
                return;
            }

            const usuario = await prisma.usuario.findUnique({
                where: { id: usuarioId },
                select: { id: true, nombre: true, rol: true, area_id: true, activo: true, debe_cambiar_password: true, version_sesion: true },
            });

            if (!usuario?.activo) {
                next(new UnauthorizedError("Tu cuenta no existe o fue desactivada."));
                return;
            }

            if (!sesionVigente(payload, usuario.version_sesion)) {
                next(new UnauthorizedError('Tu sesión ya no es válida. Inicia sesión nuevamente.'));
                return;
            }
            if (usuario.debe_cambiar_password && !permitirCambioPendiente) {
                next(new ForbiddenError('Debes cambiar tu contraseña antes de continuar'));
                return;
            }

            req.usuario = {
                id: usuario.id,
                nombre: usuario.nombre,
                rol: usuario.rol,
                area_id: usuario.area_id,
            };
            next();
        } catch (error) {
            // Fallo de infraestructura (p. ej. base de datos caída): lo resuelve el errorHandler
            next(error);
        }
    }

    static requireRole(rolesPermitidos: RolUsuario[]) {
        return (req: Request, _res: Response, next: NextFunction): void => {
            if (!req.usuario) {
                next(new UnauthorizedError("Petición no autenticada."));
                return;
            }

            if (!rolesPermitidos.includes(req.usuario.rol)) {
                next(new ForbiddenError("Permisos insuficientes para realizar esta acción."));
                return;
            }

            next();
        };
    }
}
