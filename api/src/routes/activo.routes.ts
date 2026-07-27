// api/src/routes/activo.routes.ts
import { Router } from 'express';
import { ActivoController } from '../controllers/activo.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { RolUsuario } from '../generated/prisma/index.js';
import {
    crearActivoSchema,
    actualizarActivoSchema,
    registrarTrasladoSchema,
    filtrosActivoSchema,
    asignarUsuarioSchema,
    cambiarEstadoActivoSchema
} from '../schemas/activo.schema.js';

import { uploadMiddleware } from '../middlewares/upload.middleware.js';

const router = Router();

// Todas las rutas de inventario requieren autenticación
router.use(AuthMiddleware.verifyToken);

// Solo TECNICO y ADMINISTRADOR acceden al inventario
const soloTecnicoOAdmin = AuthMiddleware.requireRole([
    RolUsuario.TECNICO,
    RolUsuario.ADMINISTRADOR,
]);

// GET /api/v1/activos — Lista con filtros y paginación
router.get(
    '/',
    soloTecnicoOAdmin,
    validate(filtrosActivoSchema, 'query'),
    ActivoController.obtenerActivos
);

// GET /api/v1/activos/estadisticas — KPIs del parque TIC
router.get('/estadisticas', soloTecnicoOAdmin, ActivoController.obtenerEstadisticas);

// GET /api/v1/activos/categorias — Catálogo de categorías
router.get('/categorias', soloTecnicoOAdmin, ActivoController.obtenerCategorias);

// GET /api/v1/activos/:id — Ficha completa con tickets e historial
router.get('/:id', soloTecnicoOAdmin, ActivoController.obtenerActivoPorId);

// POST /api/v1/activos — Registrar nuevo activo
router.post(
    '/',
    AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]),
    validate(crearActivoSchema),
    ActivoController.crearActivo
);

// PATCH /api/v1/activos/:id — Actualizar datos del activo
router.patch(
    '/:id',
    AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR]),
    validate(actualizarActivoSchema),
    ActivoController.actualizarActivo
);

// POST /api/v1/activos/:id/traslado — Registrar traslado
router.post(
    '/:id/traslado',
    AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR]),
    validate(registrarTrasladoSchema),
    ActivoController.registrarTraslado
);


// GET /api/v1/activos/:id/usuarios-area — usuarios del área del activo
router.get(
    '/:id/usuarios-area',
    soloTecnicoOAdmin,
    ActivoController.obtenerUsuariosPorArea
);

// PATCH /api/v1/activos/:id/asignar — asignar o desasignar usuario
router.patch(
    '/:id/asignar',
    AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]),
    validate(asignarUsuarioSchema),
    ActivoController.asignarUsuario
);

// PATCH /api/v1/activos/:id/estado — cambiar estado (técnico y admin)
router.patch(
    '/:id/estado',
    soloTecnicoOAdmin,
    validate(cambiarEstadoActivoSchema),
    ActivoController.cambiarEstado
);

// Agrega esta ruta (subir imágenes):
// POST /api/v1/activos/:id/imagen — sube o reemplaza imagen del activo
router.post(
    '/:id/imagen',
    soloTecnicoOAdmin,
    uploadMiddleware.single('imagen'),
    ActivoController.subirImagen
);

// DELETE /api/v1/activos/:id/imagen — elimina imagen
router.delete(
    '/:id/imagen',
    soloTecnicoOAdmin,
    ActivoController.eliminarImagen
);

export default router;