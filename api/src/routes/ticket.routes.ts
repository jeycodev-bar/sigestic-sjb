// api/src/routes/ticket.routes.ts
import { Router } from 'express';
import { TicketController } from '../controllers/ticket.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { RolUsuario } from '../generated/prisma/index.js';

import { validate } from '../middlewares/validate.middleware.js';
// import { resolverTicketSchema, filtrosTicketSchema } from '../schemas/ticket.schema.js';
import { resolverTicketSchema, filtrosTicketSchema, crearTicketSchema, motivoTicketSchema } from '../schemas/ticket.schema.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);

const soloTecnicoOAdmin = AuthMiddleware.requireRole([
    RolUsuario.TECNICO,
    RolUsuario.ADMINISTRADOR,
]);

const soloAdminOSolicitante = AuthMiddleware.requireRole([
    RolUsuario.SOLICITANTE,
    RolUsuario.ADMINISTRADOR,
]);

const soloAdmin = AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]);

// Lectura
// router.get('/', TicketController.obtenerTickets);
router.get('/:id', TicketController.obtenerTicketPorId);

router.get(
    '/',
    validate(filtrosTicketSchema, 'query'),
    TicketController.obtenerTodosLosTickets
);

// Creación
router.post('/', validate(crearTicketSchema), TicketController.crearTicket);

// ── Transiciones de estado ────────────────────────────────────────────────────
// Técnico toma ticket pendiente (PENDIENTE → EN_PROGRESO, autoasignación)
router.patch('/:id/tomar', soloTecnicoOAdmin, TicketController.tomarTicket);

// Admin asigna técnico (PENDIENTE|ASIGNADO → ASIGNADO)
router.patch('/:id/asignar', soloAdmin, TicketController.asignarTecnicoPorAdmin);

// Técnico inicia trabajo (ASIGNADO → EN_PROGRESO)
router.patch('/:id/iniciar', soloTecnicoOAdmin, TicketController.iniciarTrabajo);

// Técnico pone en espera (EN_PROGRESO → EN_ESPERA)
router.patch('/:id/espera', soloTecnicoOAdmin, validate(motivoTicketSchema), TicketController.ponerEnEspera);

// Técnico reanuda (EN_ESPERA → EN_PROGRESO)
router.patch('/:id/reanudar', soloTecnicoOAdmin, TicketController.reanudar);

// Técnico resuelve (EN_PROGRESO → RESUELTO)
// router.patch('/:id/resolver', soloTecnicoOAdmin, TicketController.resolverTicket);
router.patch(
    '/:id/resolver',
    soloTecnicoOAdmin,
    validate(resolverTicketSchema), // <-- Árbitro añadido
    TicketController.resolverTicket
);

// Solicitante cierra y evalúa (RESUELTO → CERRADO)
router.patch('/:id/cerrar', TicketController.cerrarTicket);

// Admin cancela (cualquier estado activo → CANCELADO)
router.patch('/:id/cancelar', soloAdminOSolicitante, validate(motivoTicketSchema), TicketController.cancelarTicket);

// Comentarios internos
router.post('/:id/comentarios', soloTecnicoOAdmin, TicketController.agregarComentario);

// Vincular/desvincular activo al ticket (técnico y admin)
router.patch(
    '/:id/activo',
    soloTecnicoOAdmin,
    TicketController.vincularActivo
);

export default router;