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
};
export const EVENTOS_CLIENTE = {
    // Cliente → Servidor: eventos que el cliente emite
    UNIRSE_SALA: 'sala:unirse',
    SALIR_SALA: 'sala:salir',
    MARCAR_LEIDA: 'notificacion:leida',
};
// Salas de Socket.io — nomenclatura estricta para evitar colisiones
export const sala = {
    usuario: (id) => `usuario:${id}`,
    area: (id) => `area:${id}`,
    tecnicos: () => 'rol:TECNICO',
    administradores: () => 'rol:ADMINISTRADOR',
    global: () => 'global',
};
