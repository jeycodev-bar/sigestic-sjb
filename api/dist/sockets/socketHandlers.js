// api/src/sockets/socketHandlers.ts
// Maneja el ciclo de vida de cada conexión WebSocket autenticada.
// Responsabilidades:
//   1. Unir al usuario a sus salas según su rol y área
//   2. Manejar eventos del cliente (marcar leída, unirse a sala)
//   3. Limpiar al desconectar
import prisma from '../config/prisma.js';
import { EVENTOS_SERVIDOR, EVENTOS_CLIENTE, sala, } from './eventos.js';
export function registrarHandlers(io, socket) {
    const datos = socket.data;
    const { usuarioId, rol, area_id } = datos;
    // ── Salas según identidad ─────────────────────────────────────────────────
    void socket.join(sala.usuario(usuarioId));
    if (area_id)
        void socket.join(sala.area(area_id));
    if (rol === 'TECNICO' || rol === 'ADMINISTRADOR') {
        void socket.join(sala.tecnicos());
    }
    if (rol === 'ADMINISTRADOR') {
        void socket.join(sala.administradores());
    }
    void socket.join(sala.global());
    // Confirmar conexión
    socket.emit(EVENTOS_SERVIDOR.CONECTADO, {
        usuarioId,
        mensaje: `Conectado como ${datos.nombre}`,
    });
    console.log(`Socket conectado: ${datos.nombre} (${rol}) — ${socket.id}`);
    // ── Eventos del cliente ───────────────────────────────────────────────────
    socket.on(EVENTOS_CLIENTE.UNIRSE_SALA, (salaId) => {
        void socket.join(salaId);
    });
    socket.on(EVENTOS_CLIENTE.SALIR_SALA, (salaId) => {
        void socket.leave(salaId);
    });
    // Marcar como leída via WebSocket — persiste en BD
    // El cliente puede usar esto como alternativa al endpoint REST
    // para evitar una segunda petición HTTP
    socket.on(EVENTOS_CLIENTE.MARCAR_LEIDA, (notifId) => {
        // Fire-and-forget — no bloqueamos el event loop
        prisma.notificacion.updateMany({
            where: {
                id: notifId,
                destinatario_id: usuarioId,
                leida: false,
            },
            data: {
                leida: true,
                fecha_lectura: new Date(),
            },
        }).catch((err) => {
            console.error(`[Socket] Error marcando notif ${notifId} como leída:`, err);
        });
    });
    socket.on('disconnect', (reason) => {
        console.log(`Socket desconectado: ${datos.nombre} — razón: ${reason}`);
    });
}
