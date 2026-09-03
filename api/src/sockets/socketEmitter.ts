// api/src/sockets/socketEmitter.ts
// Capa de emisión: los servicios de negocio (ticket.service.ts, etc.)
// llaman a estas funciones para emitir eventos WebSocket.
// Esta capa aísla a los servicios de la API de Socket.io —
// si mañana cambias de Socket.io a otro sistema, solo cambias este archivo.

// import { randomUUID } from 'crypto';
import { getSocketServer } from './socketServer.js';
import {
    EVENTOS_SERVIDOR,
    sala,
    type PayloadTicketActualizado,
    type PayloadNotificacion,
} from './eventos.js';

// ── Emisiones de tickets ──────────────────────────────────────────────────────

// export function emitirTicketActualizado(
//     payload: PayloadTicketActualizado
// ): void {
//     try {
//         const io = getSocketServer();

//         // Emite a todas las salas relevantes simultáneamente:
//         // 1. Técnico asignado — si existe
//         if (payload.tecnicoId) {
//             io.to(sala.usuario(payload.tecnicoId))
//                 .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
//         }
//         // 2. Solicitante — siempre
//         io.to(sala.usuario(payload.solicitanteId))
//             .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);

//         // 3. Sala de administradores — siempre ven todos los cambios
//         io.to(sala.administradores())
//             .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);

//     } catch (error) {
//         // Los errores de WebSocket nunca deben romper la operación de negocio
//         console.error('Error emitiendo ticket:actualizado:', error);
//     }
// }
export function emitirTicketActualizado(
    payload: PayloadTicketActualizado
): void {
    try {
        const io = getSocketServer();
        // Emite a todas las salas relevantes simultáneamente:

        // 1. Técnicos y Administradores
        io.to(sala.poolAtencionTickets())
            .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);

        // 2. Solicitante
        io.to(sala.usuario(payload.solicitanteId))
            .emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);

    } catch (error) {
        // Los errores de WebSocket nunca deben romper la operación de negocio
        console.error('Error emitiendo ticket:actualizado:', error);
    }
}

// export function emitirTicketNuevo(
//     payload: PayloadTicketActualizado
// ): void {
//     try {
//         const io = getSocketServer();
//         // Ticket nuevo: técnicos y admins deben saberlo para tomarlo
//         io.to(sala.tecnicos())
//             .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
//         // Confirmación al solicitante
//         io.to(sala.usuario(payload.solicitanteId))
//             .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
//     } catch (error) {
//         console.error('Error emitiendo ticket:nuevo:', error);
//     }
// }
export function emitirTicketNuevo(
    payload: PayloadTicketActualizado
): void {
    try {
        const io = getSocketServer();
        // Ticket nuevo: técnicos y admins deben saberlo para tomarlo
        io.to(sala.poolAtencionTickets())
            .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
        // Confirmación al solicitante
        io.to(sala.usuario(payload.solicitanteId))
            .emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
    } catch (error) {
        console.error('Error emitiendo ticket:nuevo:', error);
    }
}

// ── Emisiones de notificaciones personales ────────────────────────────────────

// export function emitirNotificacion(
//     destinatarioId: string,
//     datos: Omit<PayloadNotificacion, 'id' | 'timestamp' | 'leida'>
// ): void {
//     try {
//         const io = getSocketServer();

//         const payload: PayloadNotificacion = {
//             ...datos,
//             id: randomUUID(),
//             timestamp: new Date().toISOString(),
//             leida: false,
//         };

//         io.to(sala.usuario(destinatarioId))
//             .emit(EVENTOS_SERVIDOR.NOTIFICACION, payload);

//     } catch (error) {
//         console.error('Error emitiendo notificacion:', error);
//     }
// }

// Recibe el payload ya completo — id y timestamp deben venir de la fuente
// de verdad (el registro persistido en BD), nunca generados aquí. Esta
// función solo tiene una responsabilidad: relayar por el socket correcto.
export function emitirNotificacion(
    destinatarioId: string,
    payload: PayloadNotificacion
): void {
    try {
        const io = getSocketServer();
        io.to(sala.usuario(destinatarioId))
            .emit(EVENTOS_SERVIDOR.NOTIFICACION, payload);
    } catch (error) {
        console.error('Error emitiendo notificacion:', error);
    }
}