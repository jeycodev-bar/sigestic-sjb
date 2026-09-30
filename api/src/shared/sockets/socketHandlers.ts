// api/src/shared/sockets/socketHandlers.ts
// Maneja el ciclo de vida de cada conexión WebSocket autenticada.
// Responsabilidades:
//   1. Unir al usuario a sus salas según su rol
//   2. Manejar eventos del cliente (marcar leída, unirse a sala)
//   3. Limpiar al desconectar

import type { Server, Socket } from 'socket.io';
import prisma from '#shared/config/prisma.js';
import {
    EVENTOS_SERVIDOR,
    EVENTOS_CLIENTE,
    sala,
} from './eventos.js';
import type { SocketData } from './socketAuth.middleware.js';
import { crearLogger } from '#shared/utils/logger.util.js';

const log = crearLogger('Socket');

export function registrarHandlers(io: Server, socket: Socket): void {
    const datos = socket.data as SocketData;
    const { usuarioId, rol } = datos;

    // ── Salas según identidad ─────────────────────────────────────────────────
    void socket.join(sala.usuario(usuarioId));

    if (rol === 'TECNICO' || rol === 'ADMINISTRADOR') {
        void socket.join(sala.poolStaff());
    }
    if (rol === 'ADMINISTRADOR') {
        void socket.join(sala.administradores());
    }

    // Confirmar conexión
    socket.emit(EVENTOS_SERVIDOR.CONECTADO, {
        usuarioId,
        mensaje: `Conectado como ${datos.nombre}`,
    });

    log.info('Socket conectado', { usuarioId, rol, socketId: socket.id });

    // ── Eventos del cliente ───────────────────────────────────────────────────
    // socket.on(EVENTOS_CLIENTE.UNIRSE_SALA, (salaId: string) => {
    //     void socket.join(salaId);
    // });

    // socket.on(EVENTOS_CLIENTE.SALIR_SALA, (salaId: string) => {
    //     void socket.leave(salaId);
    // });


    // Marcar como leída vía WebSocket — persiste en BD.
    // El cliente puede usar esto como alternativa al endpoint REST
    // para evitar una segunda petición HTTP.
    socket.on(EVENTOS_CLIENTE.MARCAR_LEIDA, (notifId: string) => {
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
        }).catch((err: unknown) => {
            log.error(`Error marcando notif ${notifId} como leída`, err);
        });
    });

    socket.on('disconnect', (reason) => {
        log.info('Socket desconectado', { usuarioId, socketId: socket.id, razon: reason });
    });
}