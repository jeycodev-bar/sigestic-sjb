// api/src/shared/errors/AppError.ts
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string | undefined;
    public readonly details: Record<string, unknown> | undefined;

    constructor(
        message: string,
        statusCode = 400,
        code?: string,
        details?: Record<string, unknown>
    ) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}