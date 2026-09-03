// api/src/sockets/socketEmitter.ts
// Capa de emisión: los servicios de negocio (ticket.service.ts, etc.)
// llaman a estas funciones para emitir eventos WebSocket.
// Esta capa aísla a los servicios de la API de Socket.io —
// si mañana cambias de Socket.io a otro sistema, solo cambias este archivo.
import { randomUUID } from 'crypto';
import { getSocketServer } from './socketServer.js';
import { EVENTOS_SERVIDOR, sala, } from './eventos.js';
// ── Emisiones de tickets ──────────────────────────────────────────────────────
export function emitirTicketActualizado(payload) {
    try {
        const io = getSocketServer();
        // Emite a todas las salas relevantes simultáneamente:
        // 1. Técnico asignado — si existe
        if (payload.tecnicoId) {
            io.to(sala.usuario(payload.tecnicoId))
                .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
        }
        // 2. Solicitante — siempre
        io.to(sala.usuario(payload.solicitanteId))
            .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
        // 3. Sala de administradores — siempre ven todos los cambios
        io.to(sala.administradores())
            .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
    }
    catch (error) {
        // Los errores de WebSocket nunca deben romper la operación de negocio
        console.error('Error emitiendo ticket:actualizado:', error);
    }
}
export function emitirTicketNuevo(payload) {
    try {
        const io = getSocketServer();
        // Ticket nuevo: técnicos y admins deben saberlo para tomarlo
        io.to(sala.tecnicos())
            .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
        // Confirmación al solicitante
        io.to(sala.usuario(payload.solicitanteId))
            .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
    }
    catch (error) {
        console.error('Error emitiendo ticket:nuevo:', error);
    }
}
// ── Emisiones de notificaciones personales ────────────────────────────────────
export function emitirNotificacion(destinatarioId, datos) {
    try {
        const io = getSocketServer();
        const payload = {
            ...datos,
            id: randomUUID(),
            timestamp: new Date().toISOString(),
            leida: false,
        };
        io.to(sala.usuario(destinatarioId))
            .emit(EVENTOS_SERVIDOR.NOTIFICACION, payload);
    }
    catch (error) {
        console.error('Error emitiendo notificacion:', error);
    }
}
