// api/src/shared/sockets/socketServer.ts
import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import { env } from '../config/env.js';

let io: Server | null = null;

export function inicializarSocketServer(httpServer: HttpServer): Server {
    if (io) return io;

    io = new Server(httpServer, {
        cors: {
            origin: env.FRONTEND_URL,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingInterval: 25_000,
        pingTimeout: 60_000,
        transports: ['websocket', 'polling'],
    });

    return io;
}

export function getSocketServer(): Server {
    if (!io) {
        throw new Error('Socket.io no inicializado. Llama a inicializarSocketServer() primero en server.ts.');
    }
    return io;
}