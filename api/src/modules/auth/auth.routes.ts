// api/src/modules/auth/auth.routes.ts
import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { AuthMiddleware } from '../../shared/middlewares/auth.middleware.js';

import { validate } from '#shared/middlewares/validate.middleware.js';
import { loginSchema, cambiarPasswordSchema } from './auth.schema.js';

const router = Router();

router.post('/login', validate(loginSchema), AuthController.login);
router.get('/me', AuthMiddleware.verifyTokenParaCambio, AuthController.getMe);
router.post(
    '/cambiar-password',
    AuthMiddleware.verifyTokenParaCambio,
    validate(cambiarPasswordSchema),
    AuthController.cambiarPassword
);

export default router;