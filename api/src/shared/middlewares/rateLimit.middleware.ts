// api/src/shared/middlewares/rateLimit.middleware.ts
// Tope general por IP. Es amplio porque una sede puede salir con una sola IP.
// En memoria: con varias instancias de la API habrá que pasarlo a Redis.
import type { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { TooManyRequestsError } from '#shared/errors/index.js';

const limitador = new RateLimiterMemory({ points: 600, duration: 60 });

export function limitarPeticiones(req: Request, _res: Response, next: NextFunction): void {
    limitador.consume(req.ip ?? 'desconocida').then(
        () => next(),
        () => next(new TooManyRequestsError('Demasiadas peticiones. Espera un momento.', 60))
    );
}
