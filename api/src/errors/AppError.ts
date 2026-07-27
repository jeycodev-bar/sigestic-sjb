// api/src/errors/AppError.ts
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string | undefined;

    constructor(message: string, statusCode: number = 400, code?: string) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}