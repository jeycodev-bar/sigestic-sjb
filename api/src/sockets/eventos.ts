// api/src/sockets/eventos.ts
// Contrato de tipos de todos los eventos WebSocket del sistema.
// Este archivo es la fuente única de verdad — backend y frontend
// deben usar exactamente los mismos nombres de evento.
// No se importa socket.io aquí — es solo definición de tipos.

export const EVENTOS_SERVIDOR = {
    // Servidor → Cliente: eventos que el servidor emite
    TICKET_ACTUALIZADO: 'ticket:actualizado',
    TICKET_NUEVO: 'ticket:nuevo',
    NOTIFICACION: 'notificacion',
    CONECTADO: 'conectado',
    ERROR_AUTH: 'error:auth',
} as const;

export const EVENTOS_CLIENTE = {
    // Cliente → Servidor: eventos que el cliente emite
    UNIRSE_SALA: 'sala:unirse',
    SALIR_SALA: 'sala:salir',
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
    // Para que el frontend pueda decidir si actualizar su caché
    timestamp: string;
}

export interface PayloadNotificacion {
    id: string; // UUID generado en el servidor para tracking
    tipo: string; // TipoNotificacion
    titulo: string;
    mensaje: string;
    ticketId: string;
    timestamp: string;
    leida: boolean;
}

// Salas de Socket.io — nomenclatura estricta para evitar colisiones
export const sala = {
    usuario: (id: string) => `usuario:${id}`,

    // tecnicos: () => 'rol:TECNICO', //NOMBRE MODIFICADO POR poolAtencionTickets PARA MAYOR COHERENCIA LÉCTICA
    // Antes: tecnicos() — nombre que sugería "solo técnicos", cuando en realidad incluye también a administradores.
    // Renombrado para describir el PROPÓSITO del broadcast (todo el staff que atiende tickets), no la composición
    // literal de roles. La composición exacta de quién entra a esta sala vive en socketHandlers.ts, no en el nombre.
    poolAtencionTickets: () => 'pool:atencion-tickets',

    administradores: () => 'rol:ADMINISTRADOR',

    // area: (id: string) => `area:${id}`, //POR AHORA NO LAS REQUERIMOS, YA QUE CONSUME RECURSOS INNECESARIOS
    // global: () => 'global',

} as const;