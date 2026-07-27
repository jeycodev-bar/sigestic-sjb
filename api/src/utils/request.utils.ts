// api/src/utils/request.utils.ts
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError.js';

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