// api/src/shared/middlewares/errorHandler.middleware.ts
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '#shared/errors/AppError.js';
import { crearLogger } from '#shared/utils/logger.util.js';

// Nombres de error que Prisma puede lanzar y que NUNCA deben exponer su
// mensaje crudo al cliente — contienen rutas de archivo, queries SQL,
// nombres de tablas/columnas, y detalles de conexión a la base de datos.
const NOMBRES_ERROR_PRISMA_SENSIBLES = new Set([
    'PrismaClientInitializationError',
    'PrismaClientKnownRequestError',
    'PrismaClientUnknownRequestError',
    'PrismaClientValidationError',
    'PrismaClientRustPanicError',
]);

const log = crearLogger('Errores');

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            error: err.message,
            ...(err.code && { code: err.code }),
            ...(err.details && { details: err.details }),
        });
        return;
    }

    if (err.name === 'MulterError') {
        const excede = (err as { code?: string }).code === 'LIMIT_FILE_SIZE';
        res.status(excede ? 413 : 400).json({
            success: false,
            error: excede ? 'El archivo supera el máximo de 5 MB' : 'Carga de archivo inválida',
        });
        return;
    }

    const prismaCode = (err as { code?: string }).code;

    if (prismaCode === 'P2002') {
        res.status(409).json({
            success: false,
            error: 'Ya existe un registro con ese valor único',
            code: 'RESTRICCION_UNICA',
        });
        return;
    }

    if (prismaCode === 'P2025') {
        res.status(404).json({
            success: false,
            error: 'Registro no encontrado',
            code: 'NO_ENCONTRADO',
        });
        return;
    }

    if (prismaCode === 'P2003' || prismaCode === 'P2014') {
        res.status(409).json({
            success: false,
            error: 'No se puede completar la operación: el registro tiene datos relacionados',
            code: 'RESTRICCION_RELACION',
        });
        return;
    }

    // Blindaje explícito: cualquier error identificable como proveniente de
    // Prisma (incluyendo fallos de conexión/inicialización, que no tienen
    // .code pero sí .name) se trata SIEMPRE como 503 genérico — nunca se
    // reenvía err.message, porque ese mensaje incluye rutas de archivo del
    // servidor, fragmentos de código y detalles de infraestructura interna.
    if (NOMBRES_ERROR_PRISMA_SENSIBLES.has(err.name)) {
        log.error(`Error de base de datos en ${req.method} ${req.path}`, err);
        res.status(503).json({
            success: false,
            error: 'El servicio no está disponible en este momento. Inténtalo más tarde.',
            code: 'SERVICIO_NO_DISPONIBLE',
        });
        return;
    }

    // Última red de seguridad: cualquier error no reconocido, sin importar
    // su origen o el controlador que lo haya dejado escapar, nunca expone
    // err.message al cliente. El detalle completo solo va a los logs del
    // servidor, jamás a la respuesta HTTP.
    log.error(`Error no manejado en ${req.method} ${req.path}`, err);

    res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
    });
};