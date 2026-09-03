// api/src/errors/AppError.ts
export class AppError extends Error {
    statusCode;
    code;
    constructor(message, statusCode = 400, code) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
