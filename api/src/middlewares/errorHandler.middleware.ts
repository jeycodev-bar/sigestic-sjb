// api/src/middlewares/errorHandler.middleware.ts
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError.js';

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    // next es requerido por Express para reconocer el middleware como error handler
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    next: NextFunction
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            error: err.message,
            ...(err.code && { code: err.code }),
        });
        return;
    }

    // Error de Prisma: violación de constraint unique
    if ((err as { code?: string }).code === 'P2002') {
        res.status(409).json({
            success: false,
            error: 'Ya existe un registro con ese valor único',
        });
        return;
    }

    // Error de Prisma: registro no encontrado
    if ((err as { code?: string }).code === 'P2025') {
        res.status(404).json({
            success: false,
            error: 'Registro no encontrado',
        });
        return;
    }

    console.error('[ERROR NO MANEJADO]', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
    });

    res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
    });
};