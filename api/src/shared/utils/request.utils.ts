// // api/src/shared/utils/request.utils.ts
// import type { Request, NextFunction } from 'express';
// import { AppError, UnauthorizedError } from '#shared/errors/index.js';

// const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// /**
//  * Extrae un parámetro de ruta que debe ser un UUID (todos los ids del sistema
//  * son @db.Uuid). Un id malformado responde 400 aquí; sin esta guarda, Prisma
//  * lo rechaza con un error de columna que el errorHandler traduciría a 503.
//  *
//  * @returns el valor si es válido, null si ya se llamó next(error)
//  */
// export function extraerParamId(
//     params: Request['params'],
//     nombre: string,
//     next: NextFunction
// ): string | null {
//     const valor = params[nombre];
//     if (typeof valor !== 'string' || !UUID_REGEX.test(valor)) {
//         next(new AppError(`Parámetro de ruta '${nombre}' inválido o ausente`, 400));
//         return null;
//     }
//     return valor;
// }

// /**
//  * Extrae el usuario autenticado del request con la garantía resuelta en
//  * runtime, no asumida con `!`. Todo endpoint que llega aquí debe estar
//  * protegido por `AuthMiddleware.verifyToken`.
//  */
// export function usuarioAutenticado(req: Request): NonNullable<Request['usuario']> {
//     if (!req.usuario) {
//         throw new UnauthorizedError('Petición no autenticada.');
//     }
//     return req.usuario;
// }


// api/src/shared/utils/request.utils.ts
import type { Request, NextFunction } from 'express';
import { AppError, UnauthorizedError } from '#shared/errors/index.js';
import { esUuid } from './uuid.util.js';

/**
 * Extrae un parámetro de ruta que debe ser un UUID (todos los ids del sistema
 * son @db.Uuid). Un id malformado responde 400 aquí; sin esta guarda, Prisma
 * lo rechaza con un error de columna que el errorHandler traduciría a 503.
 *
 * @returns el valor si es válido, null si ya se llamó next(error)
 */
export function extraerParamId(
    params: Request['params'],
    nombre: string,
    next: NextFunction
): string | null {
    const valor = params[nombre];
    if (!esUuid(valor)) {
        next(new AppError(`Parámetro de ruta '${nombre}' inválido o ausente`, 400));
        return null;
    }
    return valor;
}

/**
 * Extrae el usuario autenticado del request con la garantía resuelta en
 * runtime, no asumida con `!`. Todo endpoint que llega aquí debe estar
 * protegido por `AuthMiddleware.verifyToken`.
 */
export function usuarioAutenticado(req: Request): NonNullable<Request['usuario']> {
    if (!req.usuario) {
        throw new UnauthorizedError('Petición no autenticada.');
    }
    return req.usuario;
}
