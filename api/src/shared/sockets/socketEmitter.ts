// api/src/shared/sockets/socketEmitter.ts
import { getSocketServer } from './socketServer.js';
import {
    EVENTOS_SERVIDOR,
    sala,
    type PayloadTicketActualizado,
    type PayloadMantenimientoActualizado,
    type PayloadNotificacion,
} from './eventos.js';

// ── Emisiones de tickets ──────────────────────────────────────────────────────

export function emitirTicketActualizado(payload: PayloadTicketActualizado): void {
    try {
        const io = getSocketServer();
        io.to(sala.poolStaff()).emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
        io.to(sala.usuario(payload.solicitanteId)).emit(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, payload);
    } catch (error) {
        console.error('Error emitiendo ticket:actualizado:', error);
    }
}

export function emitirTicketNuevo(payload: PayloadTicketActualizado): void {
    try {
        const io = getSocketServer();
        io.to(sala.poolStaff()).emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
        io.to(sala.usuario(payload.solicitanteId)).emit(EVENTOS_SERVIDOR.TICKET_NUEVO, payload);
    } catch (error) {
        console.error('Error emitiendo ticket:nuevo:', error);
    }
}

// Emisiones de mantenimientos ────────────────────────────────────────────────

export function emitirMantenimientoNuevo(mantenimientoId: string): void {
    try {
        getSocketServer().to(sala.poolStaff())
            .emit(EVENTOS_SERVIDOR.MANTENIMIENTO_NUEVO, { mantenimientoId });
    } catch (error) {
        console.error('Error emitiendo mantenimiento:nuevo:', error);
    }
}

export function emitirMantenimientoActualizado(
    payload: PayloadMantenimientoActualizado
): void {
    try {
        getSocketServer().to(sala.poolStaff())
            .emit(EVENTOS_SERVIDOR.MANTENIMIENTO_ACTUALIZADO, payload);
    } catch (error) {
        console.error('Error emitiendo mantenimiento:actualizado:', error);
    }
}

// Emisiones de notificaciones personales ────────────────────────────────────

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