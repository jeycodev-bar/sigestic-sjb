// api/src/routes/notificacion.routes.ts
import { Router } from 'express';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import {
    obtenerMisNotificaciones,
    marcarComoLeida,
    marcarTodasComoLeidas,
} from '../controllers/notificacion.controller.js';

const router = Router();

// Todas las rutas de notificaciones requieren autenticación
router.use(AuthMiddleware.verifyToken);

// GET  /api/v1/notificaciones          — lista paginada + contador no leídas
router.get('/', obtenerMisNotificaciones);

// PATCH /api/v1/notificaciones/marcar-todas — marcar todas como leídas
// IMPORTANTE: esta ruta debe ir ANTES de /:id/leida
// para que Express no interprete "marcar-todas" como un :id
router.patch('/marcar-todas', marcarTodasComoLeidas);

// PATCH /api/v1/notificaciones/:id/leida — marcar una como leída
router.patch('/:id/leida', marcarComoLeida);

export default router;