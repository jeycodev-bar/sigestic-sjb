// api/src/modules/auth/auth.controller.ts
import { usuarioAutenticado } from '#shared/utils/request.utils.js';
import type { CambiarPasswordDTO } from './auth.schema.js';
import type { Request, Response, NextFunction } from 'express';
import type { LoginDTO } from './auth.schema.js';
import { AuthService } from './auth.service.js';
import { AuthRateLimiter } from './auth.rate-limiter.js';
import { NotFoundError, TooManyRequestsError, ValidationError } from '#shared/errors/index.js';
import prisma from '#shared/config/prisma.js';

export class AuthController {
    static async login(
        req: Request<unknown, unknown, LoginDTO>,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            // email/password ya llegan validados y tipados por el middleware
            // validate(loginSchema) en auth.routes.ts — mismo criterio que el
            // resto de los módulos. Ya no hace falta el chequeo manual
            // !email || !password que había acá antes: Zod es ahora la única
            // fuente de verdad para esa validación.
            const { email, password } = req.body;

            // req.ip refleja la IP directa del socket salvo que se
            // habilite 'trust proxy' en app.ts para entornos detrás de un
            // reverse proxy (nginx, load balancer) — necesario en
            // producción para que este límite por IP sea preciso.
            const ip = req.ip ?? 'desconocida';

            const { bloqueado, segundosRestantes } = await AuthRateLimiter.verificarBloqueo(email, ip);
            if (bloqueado) {
                const minutos = Math.ceil(segundosRestantes / 60);
                next(new TooManyRequestsError(
                    `Demasiados intentos fallidos. Inténtalo nuevamente en ${minutos} minuto(s).`,
                    segundosRestantes
                ));
                return;
            }

            try {
                const resultado = await AuthService.login(email, password);
                await AuthRateLimiter.registrarExito(email);
                res.status(200).json({ success: true, mensaje: 'Autenticación exitosa', data: resultado });
            } catch (error) {
                // Se compara por error.name (string primitivo) en vez de
                // `instanceof UnauthorizedError`. instanceof compara
                // identidad de referencia del constructor — si alguna vez
                // el bundling/resolución de módulos llega a cargar dos
                // copias distintas de la clase de error (por ejemplo, un
                // dist/ desactualizado corriendo en paralelo a src/), la
                // comparación por instanceof falla en silencio aunque el
                // código fuente sea idéntico. Comparar por .name es inmune
                // a ese problema — mismo criterio que ya usa
                // errorHandler.middleware.ts para reconocer errores de Prisma.
                const esCredencialInvalida =
                    error instanceof Error &&
                    (error.name === 'UnauthorizedError' ||
                        (error as { statusCode?: number }).statusCode === 401);

                if (esCredencialInvalida) {
                    await AuthRateLimiter.registrarFallo(email, ip);
                }
                throw error;
            }
        } catch (error) {
            next(error);
        }
    }

    static async cambiarPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = usuarioAutenticado(req);
            const { password_actual, password_nueva } = req.body as CambiarPasswordDTO;
            const ip = req.ip ?? 'desconocida';

            // Mismo freno que el login: la contraseña actual no se puede adivinar a ciegas
            const clave = `cambio:${id}`;
            const { bloqueado, segundosRestantes } = await AuthRateLimiter.verificarBloqueo(clave, ip);
            if (bloqueado) {
                next(new TooManyRequestsError('Demasiados intentos fallidos. Espera unos minutos.', segundosRestantes));
                return;
            }
            try {
                const data = await AuthService.cambiarPassword(id, password_actual, password_nueva);
                await AuthRateLimiter.registrarExito(clave);
                res.json({ success: true, data, message: 'Contraseña actualizada' });
            } catch (error) {
                if (error instanceof ValidationError) await AuthRateLimiter.registrarFallo(clave, ip);
                throw error;
            }
        } catch (error) {
            next(error);
        }
    }

    static async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.usuario?.id;

            if (!userId) {
                next(new ValidationError('ID de usuario no disponible en el token'));
                return;
            }

            const usuario = await prisma.usuario.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    nombre: true,
                    email: true,
                    rol: true,
                    // Campo escalar necesario para TicketForm y AsignarUsuarioModal
                    area_id: true,
                    debe_cambiar_password: true,
                    area: { select: { id: true, nombre: true } },
                },
            });

            if (!usuario) {
                next(new NotFoundError('Usuario'));
                return;
            }

            res.status(200).json({ success: true, data: usuario });
        } catch (error) {
            next(error);
        }
    }
}