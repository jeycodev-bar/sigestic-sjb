// api/src/modules/notificacion/notificacion.routes.ts
import { Router } from 'express';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { NotificacionController } from './notificacion.controller.js';

const router = Router();

// Todas las rutas de notificaciones requieren autenticación
router.use(AuthMiddleware.verifyToken);

// GET  /api/v1/notificaciones          — lista paginada + contador no leídas
router.get('/', NotificacionController.obtenerMisNotificaciones);

// PATCH /api/v1/notificaciones/marcar-todas — marcar todas como leídas
// IMPORTANTE: esta ruta debe ir ANTES de /:id/leida
// para que Express no interprete "marcar-todas" como un :id
router.patch('/marcar-todas', NotificacionController.marcarTodasComoLeidas);

// PATCH /api/v1/notificaciones/:id/leida — marcar una como leída
router.patch('/:id/leida', NotificacionController.marcarComoLeida);

export default router;