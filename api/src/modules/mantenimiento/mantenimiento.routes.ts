// api/src/modules/mantenimiento/mantenimiento.routes.ts
import { Router } from 'express';
import { MantenimientoController } from './mantenimiento.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { validate } from '#shared/middlewares/validate.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';
import {
    crearMantenimientoSchema,
    actualizarMantenimientoSchema,
    cambiarEstadoSchema,
    filtrosMantenimientoSchema,
} from './mantenimiento.schema.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);

const soloTecnicoOAdmin = AuthMiddleware.requireRole([
    RolUsuario.TECNICO,
    RolUsuario.ADMINISTRADOR,
]);

// GET /api/v1/mantenimientos — Listado con filtros y paginación
router.get(
    '/',
    soloTecnicoOAdmin,
    validate(filtrosMantenimientoSchema, 'query'),
    MantenimientoController.obtenerMantenimientos
);

// GET /api/v1/mantenimientos/proximos — Alertas de próximos 7 días (configurable)
router.get(
    '/proximos',
    soloTecnicoOAdmin,
    MantenimientoController.obtenerProximos
);

// GET /api/v1/mantenimientos/:id — Detalle
router.get(
    '/:id',
    soloTecnicoOAdmin,
    MantenimientoController.obtenerPorId
);

// POST /api/v1/mantenimientos — Crear (solo ADMINISTRADOR programa mantenimientos)
router.post(
    '/',
    AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]),
    validate(crearMantenimientoSchema),
    MantenimientoController.crearMantenimiento
);

// PATCH /api/v1/mantenimientos/:id — Editar datos (solo si PROGRAMADO)
router.patch(
    '/:id',
    soloTecnicoOAdmin,
    validate(actualizarMantenimientoSchema),
    MantenimientoController.actualizarMantenimiento
);

// PATCH /api/v1/mantenimientos/:id/estado — Cambiar estado con validación de transiciones
router.patch(
    '/:id/estado',
    soloTecnicoOAdmin,
    validate(cambiarEstadoSchema),
    MantenimientoController.cambiarEstado
);

export default router;