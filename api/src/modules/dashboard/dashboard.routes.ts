// api/src/modules/dashboard/dashboard.routes.ts
import { Router } from 'express';
import { DashboardController } from './dashboard.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);

// Todos los roles ven el dashboard, pero el servicio devuelve los mismos datos.
// Si en el futuro el SOLICITANTE necesita una vista reducida, se agrega aquí
// un endpoint separado sin tocar el existente.
router.get(
    '/stats',
    AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR, RolUsuario.SOLICITANTE]),
    DashboardController.getStats
);

export default router;