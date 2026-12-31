// api/src/modules/catalogo/catalogo.routes.ts
import { Router } from 'express';
import { CatalogoController } from './catalogo.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js'; // Importamos el Enum seguro

const router = Router();

router.use(AuthMiddleware.verifyToken);

// Rutas públicas o generales (si aplica)
router.get('/areas', CatalogoController.obtenerAreas);
router.get('/categorias-problema', CatalogoController.obtenerCategoriasProblema);

// Rutas protegidas que dependen del usuario actual
router.get('/servicios', CatalogoController.obtenerServicios);
router.get('/mis-activos', CatalogoController.obtenerActivosMiArea);

// Ruta pública para selectores — técnico y admin la necesitan
router.get(
    '/activos-selector',
    AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR]),
    CatalogoController.obtenerActivosParaSelector
);

export default router;