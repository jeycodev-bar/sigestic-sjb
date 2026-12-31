// api/src/modules/configuracion/configuracion.routes.ts
import { Router } from 'express';
import { ConfiguracionController } from './configuracion.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { validate } from '#shared/middlewares/validate.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';
import {
    crearAreaSchema,
    actualizarAreaSchema,
    crearCategoriaActivoSchema,
    actualizarCategoriaActivoSchema,
    crearCategoriaProblemaSchema,
    actualizarCategoriaProblemaSchema,
    crearServicioSchema,
    actualizarServicioSchema,
    estadoServicioSchema,
} from './configuracion.schema.js';
import { ServicioController } from './servicio.controller.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);
router.use(AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]));

// ── Áreas ─────────────────────────────────────────────────────────────────────
router.get('/areas', ConfiguracionController.obtenerAreas);
router.get('/areas/:id', ConfiguracionController.obtenerAreaPorId);
router.post('/areas', validate(crearAreaSchema), ConfiguracionController.crearArea);
router.patch('/areas/:id', validate(actualizarAreaSchema), ConfiguracionController.actualizarArea);
router.patch('/areas/:id/estado', ConfiguracionController.cambiarEstadoArea);

// ── Categorías de activos ─────────────────────────────────────────────────────
router.get('/categorias-activo', ConfiguracionController.obtenerCategoriasActivo);
router.post('/categorias-activo', validate(crearCategoriaActivoSchema), ConfiguracionController.crearCategoriaActivo);
router.patch('/categorias-activo/:id', validate(actualizarCategoriaActivoSchema), ConfiguracionController.actualizarCategoriaActivo);
router.patch('/categorias-activo/:id/estado', ConfiguracionController.cambiarEstadoCategoriaActivo);

// ── Categorías de problemas ───────────────────────────────────────────────────
router.get('/categorias-problema', ConfiguracionController.obtenerCategoriasProblema);
router.post('/categorias-problema', validate(crearCategoriaProblemaSchema), ConfiguracionController.crearCategoriaProblema);
router.patch('/categorias-problema/:id', validate(actualizarCategoriaProblemaSchema), ConfiguracionController.actualizarCategoriaProblema);
router.patch('/categorias-problema/:id/estado', ConfiguracionController.cambiarEstadoCategoriaProblema);

router.get('/servicios', ServicioController.obtenerTodos);
router.post('/servicios', validate(crearServicioSchema), ServicioController.crear);
router.patch('/servicios/:id', validate(actualizarServicioSchema), ServicioController.actualizar);
router.patch('/servicios/:id/estado', validate(estadoServicioSchema), ServicioController.cambiarEstado);

export default router;