// api/src/modules/ticket/ticket.routes.ts
import { recibirAdjunto } from '#shared/middlewares/upload.middleware.js';
import { AdjuntoController } from './adjunto.controller.js';
import { Router } from 'express';
import { TicketController } from './ticket.controller.js';
import { AuthMiddleware } from '#shared/middlewares/auth.middleware.js';
import { validate } from '#shared/middlewares/validate.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';
import {
    resolverTicketSchema,
    filtrosTicketSchema,
    crearTicketSchema,
    motivoTicketSchema,
    agregarComentarioSchema,
    cerrarTicketSchema,
    asignarTecnicoSchema,
    vincularActivoSchema,
    clasificarTicketSchema,
} from './ticket.schema.js';

const router = Router();

router.use(AuthMiddleware.verifyToken);

const soloTecnicoOAdmin = AuthMiddleware.requireRole([RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR]);
const soloAdminOSolicitante = AuthMiddleware.requireRole([RolUsuario.SOLICITANTE, RolUsuario.ADMINISTRADOR]);
const soloAdmin = AuthMiddleware.requireRole([RolUsuario.ADMINISTRADOR]);

// ── Lectura ───────────────────────────────────────────────────────────────────
router.get('/', validate(filtrosTicketSchema, 'query'), TicketController.obtenerTodosLosTickets);
router.get('/:id', TicketController.obtenerTicketPorId);

// ── Creación ──────────────────────────────────────────────────────────────────
router.post('/', validate(crearTicketSchema), TicketController.crearTicket);

// ── Transiciones de estado (ver ticket.estados.ts) ────────────────────────────
// PENDIENTE → EN_PROGRESO (autoasignación)
router.patch('/:id/tomar', soloTecnicoOAdmin, TicketController.tomarTicket);

// PENDIENTE | ASIGNADO → ASIGNADO
router.patch('/:id/asignar', soloAdmin, validate(asignarTecnicoSchema), TicketController.asignarTecnicoPorAdmin);

// ASIGNADO → EN_PROGRESO
router.patch('/:id/iniciar', soloTecnicoOAdmin, TicketController.iniciarTrabajo);

// EN_PROGRESO → EN_ESPERA
router.patch('/:id/espera', soloTecnicoOAdmin, validate(motivoTicketSchema), TicketController.ponerEnEspera);

// EN_ESPERA → EN_PROGRESO
router.patch('/:id/reanudar', soloTecnicoOAdmin, TicketController.reanudar);

// EN_PROGRESO → RESUELTO
router.patch('/:id/resolver', soloTecnicoOAdmin, validate(resolverTicketSchema), TicketController.resolverTicket);

// RESUELTO → CERRADO (el servicio exige que sea el solicitante del ticket)
router.patch('/:id/cerrar', validate(cerrarTicketSchema), TicketController.cerrarTicket);

// PENDIENTE | ASIGNADO | EN_PROGRESO | EN_ESPERA → CANCELADO (reglas por rol en el servicio)
router.patch('/:id/cancelar', soloAdminOSolicitante, validate(motivoTicketSchema), TicketController.cancelarTicket);

// ── Complementos ──────────────────────────────────────────────────────────────
// Adjuntos: la política del ticket decide en cada petición
router.post('/:id/adjuntos', recibirAdjunto, AdjuntoController.subir);
router.get('/:id/adjuntos/:adjuntoId', AdjuntoController.descargar);
router.delete('/:id/adjuntos/:adjuntoId', AdjuntoController.retirar);

// Abierto a todos los roles: la política del ticket decide quién participa
router.post(
    '/:id/comentarios',
    validate(agregarComentarioSchema),
    TicketController.agregarComentario
);

router.patch('/:id/clasificacion', soloTecnicoOAdmin, validate(clasificarTicketSchema), TicketController.clasificarTicket);
router.patch('/:id/activo', soloTecnicoOAdmin, validate(vincularActivoSchema), TicketController.vincularActivo);

export default router;
