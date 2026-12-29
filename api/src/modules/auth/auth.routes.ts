// api/src/modules/auth/auth.routes.ts
import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { AuthMiddleware } from '../../shared/middlewares/auth.middleware.js';

import { validate } from '#shared/middlewares/validate.middleware.js';
import { loginSchema } from './auth.schema.js';

const router = Router();

router.post('/login', validate(loginSchema), AuthController.login);
router.get('/me', AuthMiddleware.verifyToken, AuthController.getMe);

export default router;