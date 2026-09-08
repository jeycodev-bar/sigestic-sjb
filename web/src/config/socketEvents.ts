// web/src/config/socketEvents.ts
/**
 * Constantes de runtime compartidas con el backend.
 * Sirven para invocaciones directas como: socket.on(EVENTOS_SERVIDOR.NOTIFICACION, ...)
 */
export const EVENTOS_SERVIDOR = {
    TICKET_ACTUALIZADO: 'ticket:actualizado',
    TICKET_NUEVO: 'ticket:nuevo',
    MANTENIMIENTO_NUEVO: 'mantenimiento:nuevo',
    MANTENIMIENTO_ACTUALIZADO: 'mantenimiento:actualizado',
    NOTIFICACION: 'notificacion',
    CONECTADO: 'conectado',
    ERROR_AUTH: 'error:auth',
} as const;

export const EVENTOS_CLIENTE = {
    UNIRSE_SALA: 'sala:unirse',
    SALIR_SALA: 'sala:salir',
    MARCAR_LEIDA: 'notificacion:leida',
} as const;

// ── Tipos de Dominio ──────────────────────────────────────────────────────────

// export type TipoNotificacion = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' | string;

// Debe reflejar EXACTAMENTE el enum TipoNotificacion de api/prisma/schema.prisma.
// Sin fallback a `string` — así TypeScript fuerza a actualizar esto si el
// enum de Prisma cambia, en vez de fallar en silencio en runtime.
export type TipoNotificacion =
    | 'CREACION_TICKET'
    | 'ASIGNACION_TICKET'
    | 'CAMBIO_ESTADO'
    | 'COMENTARIO_PUBLICO'
    | 'RESOLUCION_TICKET'
    | 'CIERRE_TICKET'
    | 'MANTENIMIENTO_PROXIMO'
    | 'MANTENIMIENTO_ASIGNADO'      // ← NUEVO
    | 'MANTENIMIENTO_COMPLETADO';   // ← NUEVO

export interface PayloadNotificacion {
    id: string;
    tipo: TipoNotificacion;
    titulo: string;
    mensaje: string;
    ticketId: string | null;         // ← ahora nullable
    mantenimientoId: string | null;  // ← NUEVO
    timestamp: string;
    leida: boolean;
}

export interface PayloadTicketActualizado {
    ticketId: string;
    numeroTicket: string;
    titulo: string;
    estado: string;
    prioridad: string;
    tecnicoId: string | null;
    solicitanteId: string;
    areaId: string;
    timestamp: string;
}

export interface PayloadMantenimientoActualizado {
    mantenimientoId: string;
    activoId: string;
    tecnicoId: string;
    estado: string;
    fechaRealizada: string | null;
    timestamp: string;
}

// ── Contratos de Eventos Socket.IO ────────────────────────────────────────────

export interface ServerToClientEvents {
    [EVENTOS_SERVIDOR.NOTIFICACION]: (payload: PayloadNotificacion) => void;
    [EVENTOS_SERVIDOR.TICKET_ACTUALIZADO]: (payload: PayloadTicketActualizado) => void;
    [EVENTOS_SERVIDOR.TICKET_NUEVO]: (payload: PayloadTicketActualizado) => void;
    [EVENTOS_SERVIDOR.MANTENIMIENTO_NUEVO]: (payload: { mantenimientoId: string }) => void; // ← NUEVO
    [EVENTOS_SERVIDOR.MANTENIMIENTO_ACTUALIZADO]: (payload: PayloadMantenimientoActualizado) => void; // ← NUEVO
    [EVENTOS_SERVIDOR.CONECTADO]: (payload: { usuarioId: string; mensaje: string }) => void;
    [EVENTOS_SERVIDOR.ERROR_AUTH]: (payload: { mensaje: string }) => void;
}

export interface ClientToServerEvents {
    [EVENTOS_CLIENTE.UNIRSE_SALA]: (sala: string) => void;
    [EVENTOS_CLIENTE.SALIR_SALA]: (sala: string) => void;
    [EVENTOS_CLIENTE.MARCAR_LEIDA]: (id: string) => void;
}