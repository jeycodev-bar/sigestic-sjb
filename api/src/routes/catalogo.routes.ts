// api/src/routes/catalogo.routes.ts
import { Router } from 'express';
import { CatalogoController } from '../controllers/catalogo.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { RolUsuario } from '../generated/prisma/index.js'; // Importamos el Enum seguro

const router = Router();

router.use(AuthMiddleware.verifyToken);

// Rutas públicas o generales (si aplica)
router.get('/areas', CatalogoController.obtenerAreas);
router.get('/categorias-problema', CatalogoController.obtenerCategoriasProblema);

// Rutas protegidas que dependen del usuario actual
// router.use(AuthMiddleware.verifyToken);
router.get('/mis-activos', CatalogoController.obtenerActivosMiArea);



// Ruta pública para selectores — técnico y admin la necesitan
router.get(
    '/activos-selector',
    // AuthMiddleware.verifyToken, // ← redundante, ya está aplicado por el router.use de arriba
    AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR]),
    CatalogoController.obtenerActivosParaSelector
);

export default router;