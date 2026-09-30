// api/src/shared/errors/index.ts
export { AppError } from './AppError.js';
export { ErrorCode } from './error-codes.js';
export {
    NotFoundError,
    ValidationError,
    ConflictError,
    UnauthorizedError,
    ForbiddenError,
    InvalidStateError,
    TooManyRequestsError,
} from './domain-errors.js';