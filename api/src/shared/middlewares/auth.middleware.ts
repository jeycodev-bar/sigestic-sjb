// api/src/shared/middlewares/auth.middleware.ts — versión alineada a la jerarquía de errores
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { RolUsuario } from '#generated/prisma/index.js';
import { env } from '#shared/config/env.js';
import { UnauthorizedError, ForbiddenError } from '#shared/errors/index.js';

export class AuthMiddleware {
    static verifyToken(req: Request, res: Response, next: NextFunction): void {
        const authHeader = req.headers.authorization;

        if (!authHeader?.startsWith('Bearer ')) {
            next(new UnauthorizedError('Acceso denegado. Token no proporcionado o inválido.'));
            return;
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            next(new UnauthorizedError('Formato de token malformado.'));
            return;
        }

        try {
            const decoded = jwt.verify(token, env.JWT_SECRET) as { id: string; nombre: string; rol: RolUsuario; area_id: string | null };

            req.usuario = decoded;
            next();
        } catch {
            next(new UnauthorizedError('Token inválido o ha expirado.'));
        }
    }

    static requireRole(rolesPermitidos: RolUsuario[]) {
        return (req: Request, res: Response, next: NextFunction): void => {
            if (!req.usuario) {
                next(new UnauthorizedError('Petición no autenticada.'));
                return;
            }

            if (!rolesPermitidos.includes(req.usuario.rol)) {
                next(new ForbiddenError('Permisos insuficientes para realizar esta acción.'));
                return;
            }

            next();
        };
    }
}