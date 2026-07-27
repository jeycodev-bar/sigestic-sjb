// api/src/routes/reporte.routes.ts
import { Router } from 'express';
import { ReporteController } from '../controllers/reporte.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { RolUsuario } from '../generated/prisma/index.js';
import {
    filtrosReporteTicketsSchema,
    filtrosReporteInventarioSchema,
    filtrosReporteMantenimientosSchema,
    filtrosReporteTecnicosSchema,
} from '../schemas/reporte.schema.js';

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