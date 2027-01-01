// api/src/modules/usuario/usuario.routes.ts
import { Router } from 'express';
import { UsuarioController } from './usuario.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { validate } from '#shared/middlewares/validate.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';
import {
    filtrosUsuarioSchema,
    crearUsuarioSchema,
    actualizarUsuarioSchema, restablecerPasswordSchema } from './usuario.schema.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);

const soloAdmin = AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]);
const tecnicoOAdmin = AuthMiddleware.requireRole([
    RolUsuario.TECNICO,
    RolUsuario.ADMINISTRADOR,
]);

// GET /api/v1/usuarios/tecnicos — selector en formularios (técnico + admin)
router.get('/tecnicos', tecnicoOAdmin, UsuarioController.obtenerTecnicos);

// Devuelve todos los usuarios activos con su área para el modal de asignación
router.get(
    '/para-asignar',
    tecnicoOAdmin,
    UsuarioController.obtenerParaAsignar
);

// GET /api/v1/usuarios — panel de administración
router.get(
    '/',
    soloAdmin,
    validate(filtrosUsuarioSchema, 'query'),
    UsuarioController.obtenerUsuarios
);

// GET /api/v1/usuarios/:id
router.get('/:id', soloAdmin, UsuarioController.obtenerPorId);

// POST /api/v1/usuarios — crear usuario
router.post(
    '/',
    soloAdmin,
    validate(crearUsuarioSchema),
    UsuarioController.crearUsuario
);

// PATCH /api/v1/usuarios/:id — actualizar datos
router.patch(
    '/:id',
    soloAdmin,
    validate(actualizarUsuarioSchema),
    UsuarioController.actualizarUsuario
);

// PATCH /api/v1/usuarios/:id/estado — activar/desactivar
router.patch('/:id/password', soloAdmin, validate(restablecerPasswordSchema), UsuarioController.restablecerPassword);
router.patch('/:id/estado', soloAdmin, UsuarioController.cambiarEstado);

export default router;