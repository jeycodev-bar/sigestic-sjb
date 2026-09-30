// api/src/modules/reporte/reporte.routes.ts
import { Router } from 'express';
import { ReporteController } from './reporte.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { validate } from '#shared/middlewares/validate.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';
import {
    filtrosReporteTicketsSchema,
    filtrosReporteInventarioSchema,
    filtrosReporteMantenimientosSchema,
    filtrosReporteTecnicosSchema,
} from './reporte.schema.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);
router.use(AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]));

router.get(
    '/tickets',
    validate(filtrosReporteTicketsSchema, 'query'),
    ReporteController.getTickets
);

router.get(
    '/inventario',
    validate(filtrosReporteInventarioSchema, 'query'),
    ReporteController.getInventario
);

router.get(
    '/mantenimientos',
    validate(filtrosReporteMantenimientosSchema, 'query'),
    ReporteController.getMantenimientos
);

router.get(
    '/tecnicos',
    validate(filtrosReporteTecnicosSchema, 'query'),
    ReporteController.getTecnicos
);

export default router;