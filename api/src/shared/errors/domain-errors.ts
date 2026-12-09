// api/src/shared/errors/domain-errors.ts
import { AppError } from './AppError.js';
import { ErrorCode } from './error-codes.js';

/**
 * Subclases de conveniencia para los casos de error más frecuentes en los
 * servicios de dominio. Cada una fija su statusCode y su ErrorCode —
 * elimina la posibilidad de escribir el código HTTP equivocado a mano,
 * y hace el punto de uso autoexplicativo: `throw new NotFoundError('Ticket')`
 * en vez de `throw new AppError('Ticket no encontrado', 404)`.
 */

export class NotFoundError extends AppError {
    constructor(recurso: string) {
        super(`${recurso} no encontrado`, 404, ErrorCode.NO_ENCONTRADO);
        this.name = 'NotFoundError';
    }
}

export class ValidationError extends AppError {
    constructor(mensaje: string) {
        super(mensaje, 422, ErrorCode.VALIDACION);
        this.name = 'ValidationError';
    }
}

// export class ConflictError extends AppError {
//     constructor(mensaje: string) {
//         super(mensaje, 409, ErrorCode.CONFLICTO);
//         this.name = 'ConflictError';
//     }
// }
export class ConflictError extends AppError {
    constructor(mensaje: string, details?: Record<string, unknown>) {
        super(mensaje, 409, ErrorCode.CONFLICTO, details);
        this.name = 'ConflictError';
    }
}

export class UnauthorizedError extends AppError {
    constructor(mensaje = 'No autenticado') {
        super(mensaje, 401, ErrorCode.NO_AUTORIZADO);
        this.name = 'UnauthorizedError';
    }
}

export class ForbiddenError extends AppError {
    constructor(mensaje = 'No tienes permiso para realizar esta acción') {
        super(mensaje, 403, ErrorCode.PROHIBIDO);
        this.name = 'ForbiddenError';
    }
}

export class InvalidStateError extends AppError {
    constructor(mensaje: string) {
        super(mensaje, 422, ErrorCode.ESTADO_INVALIDO);
        this.name = 'InvalidStateError';
    }
}

export class TooManyRequestsError extends AppError {
    constructor(
        mensaje = 'Demasiadas solicitudes. Inténtalo nuevamente más tarde.',
        segundosRestantes?: number
    ) {
        super(
            mensaje,
            429,
            ErrorCode.DEMASIADOS_INTENTOS,
            segundosRestantes !== undefined ? { segundosRestantes } : undefined
        );
        this.name = 'TooManyRequestsError';
    }
}