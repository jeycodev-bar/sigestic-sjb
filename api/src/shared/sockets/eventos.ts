// // api/src/shared/sockets/eventos.ts
// // Contrato de tipos de todos los eventos WebSocket del sistema.
// // Este archivo es la fuente única de verdad — backend y frontend
// // deben usar exactamente los mismos nombres de evento.
// // No se importa socket.io aquí — es solo definición de tipos.

// export const EVENTOS_SERVIDOR = {
//     TICKET_ACTUALIZADO: 'ticket:actualizado',
//     TICKET_NUEVO: 'ticket:nuevo',
//     MANTENIMIENTO_NUEVO: 'mantenimiento:nuevo',
//     MANTENIMIENTO_ACTUALIZADO: 'mantenimiento:actualizado',
//     NOTIFICACION: 'notificacion',
//     CONECTADO: 'conectado',
//     ERROR_AUTH: 'error:auth',
// } as const;

// export const EVENTOS_CLIENTE = {
//     // UNIRSE_SALA: 'sala:unirse',
//     // SALIR_SALA: 'sala:salir',
//     MARCAR_LEIDA: 'notificacion:leida',
// } as const;

// // ── Tipos de los payloads ─────────────────────────────────────────────────────

// export type RolUsuarioWS = 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';

// export interface PayloadConectado {
//     usuarioId: string;
//     mensaje: string;
// }

// export interface PayloadTicketActualizado {
//     ticketId: string;
//     numeroTicket: string;
//     titulo: string;
//     estado: string;
//     prioridad: string;
//     tecnicoId: string | null;
//     solicitanteId: string;
//     areaId: string;
//     timestamp: string;
// }

// // Payload liviano — solo lo necesario para parchear una fila existente en
// // caché sin volver a consultar la BD. NO incluye 'activoId' a propósito:
// // el activo de un mantenimiento no cambia en una transición de estado,
// // así que reenviarlo sería desperdicio de ancho de banda.
// export interface PayloadMantenimientoActualizado {
//     mantenimientoId: string;
//     tecnicoId: string;
//     estado: string;
//     fechaRealizada: string | null;
//     timestamp: string;
// }

// export interface PayloadNotificacion {
//     id: string;
//     tipo: string;
//     titulo: string;
//     mensaje: string;
//     ticketId: string | null;
//     mantenimientoId: string | null;
//     timestamp: string;
//     leida: boolean;
// }

// export const sala = {
//     usuario: (id: string) => `usuario:${id}`,
//     poolStaff: () => 'pool:staff-operativo',
//     administradores: () => 'rol:ADMINISTRADOR',
// } as const;



// api/src/shared/sockets/eventos.ts
// Contrato de tipos de todos los eventos WebSocket del sistema.
// Este archivo es la fuente única de verdad — backend y frontend
// deben usar exactamente los mismos nombres de evento.
// No se importa socket.io aquí — es solo definición de tipos.

export const EVENTOS_SERVIDOR = {
    TICKET_ACTUALIZADO: 'ticket:actualizado',
    TICKET_NUEVO: 'ticket:nuevo',
    MANTENIMIENTO_NUEVO: 'mantenimiento:nuevo',
    MANTENIMIENTO_ACTUALIZADO: 'mantenimiento:actualizado',
    NOTIFICACION: 'notificacion',
    CONECTADO: 'conectado',
    ERROR_AUTH: 'error:auth',
    SESION_INVALIDADA: 'sesion:invalidada',
} as const;

export const EVENTOS_CLIENTE = {
    MARCAR_LEIDA: 'notificacion:leida',
} as const;

// ── Tipos de los payloads ─────────────────────────────────────────────────────

export type RolUsuarioWS = 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';

export interface PayloadConectado {
    usuarioId: string;
    mensaje: string;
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

// Payload liviano — solo lo necesario para parchear una fila existente en
// caché sin volver a consultar la BD. NO incluye 'activoId' a propósito:
// el activo de un mantenimiento no cambia en una transición de estado,
// así que reenviarlo sería desperdicio de ancho de banda.
export interface PayloadMantenimientoActualizado {
    mantenimientoId: string;
    tecnicoId: string;
    estado: string;
    fechaRealizada: string | null;
    timestamp: string;
}

export interface PayloadNotificacion {
    id: string;
    tipo: string;
    titulo: string;
    mensaje: string;
    ticketId: string | null;
    mantenimientoId: string | null;
    timestamp: string;
    leida: boolean;
}

export type MotivoSesionInvalidada = 'CUENTA_DESACTIVADA' | 'PERMISOS_MODIFICADOS' | 'TOKEN_EXPIRADO';

/** El servidor cierra la sesión: el cliente debe volver al login. */
export interface PayloadSesionInvalidada {
    motivo: MotivoSesionInvalidada;
}

export const sala = {
    usuario: (id: string) => `usuario:${id}`,
    poolStaff: () => 'pool:staff-operativo',
    administradores: () => 'rol:ADMINISTRADOR',
} as const;
