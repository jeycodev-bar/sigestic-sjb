// api/src/modules/auth/auth.routes.ts
import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { AuthMiddleware } from '../../shared/middlewares/auth.middleware.js';

const router = Router();

router.post('/login', AuthController.login);
router.get('/me', AuthMiddleware.verifyToken, AuthController.getMe);

export default router;