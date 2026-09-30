// api/src/shared/utils/request.utils.ts
import type { Request, NextFunction } from 'express';
import { AppError, UnauthorizedError } from '#shared/errors/index.js';

/**
 * Extrae un parámetro de ruta como string validado.
 * Con noUncheckedIndexedAccess, req.params[nombre] es string | undefined.
 * Este helper centraliza la guarda — ningún controlador repite la lógica inline.
 *
 * @returns el valor del parámetro si es válido, null si ya se llamó next(error)
 */
export function extraerParamId(
    params: Request['params'],
    nombre: string,
    next: NextFunction
): string | null {
    const valor = params[nombre];
    if (typeof valor !== 'string' || valor.trim() === '') {
        next(new AppError(`Parámetro de ruta '${nombre}' inválido o ausente`, 400));
        return null;
    }
    return valor;
}

/**
 * Extrae el usuario autenticado del request con la garantía resuelta en
 * runtime, no asumida con `!`. Todo endpoint que llega aquí debe estar
 * protegido por `AuthMiddleware.verifyToken` — si no lo está, esto lo
 * expone como un 401 explícito en vez de un `undefined` silencioso
 * propagándose más abajo en el controller o el service.
 */
export function usuarioAutenticado(req: Request): NonNullable<Request['usuario']> {
    if (!req.usuario) {
        throw new UnauthorizedError('Petición no autenticada.');
    }
    return req.usuario;
}