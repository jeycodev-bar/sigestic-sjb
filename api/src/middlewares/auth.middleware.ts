// api/src/middlewares/auth.middleware.ts
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { RolUsuario } from '../generated/prisma/index.js'; // Importamos el Enum seguro
import { env } from '../config/env.js';

// const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_dev_key';

export class AuthMiddleware {
    static verifyToken(req: Request, res: Response, next: NextFunction): void {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ success: false, error: 'Acceso denegado. Token no proporcionado o inválido.' });
            return;
        }

        const token = authHeader.split(' ')[1] as string;

        if (!token) {
            res.status(401).json({ success: false, error: 'Formato de token malformado.' });
            return;
        }

        try {
            // Ampliamos la definición del token para incluir el area_id y tipar correctamente el rol. tambien agregamos nombre: string;
            const decoded = jwt.verify(token, env.JWT_SECRET) as { id: string; nombre: string; rol: RolUsuario; area_id: string | null };

            req.usuario = decoded;
            next();
        } catch (error) {
            res.status(401).json({ success: false, error: 'Token inválido o ha expirado.' });
            return;
        }
    }

    // Usamos RolUsuario[] o string[] para máxima flexibilidad y seguridad de tipos
    static requireRole(rolesPermitidos: RolUsuario[]) {
        return (req: Request, res: Response, next: NextFunction): void => {
            if (!req.usuario) {
                res.status(401).json({ success: false, error: 'Petición no autenticada.' });
                return;
            }

            if (!rolesPermitidos.includes(req.usuario.rol)) {
                res.status(403).json({ success: false, error: 'Permisos insuficientes para realizar esta acción.' });
                return;
            }

            next();
        };
    }
}