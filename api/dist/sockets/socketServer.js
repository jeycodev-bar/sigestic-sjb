// // api/src/sockets/socketServer.ts
// // Singleton del servidor Socket.io.
// // Se inicializa UNA SOLA VEZ en server.ts y se accede desde cualquier
// // servicio a través de getSocketServer().
// // Este patrón evita pasar la instancia por props a través de capas.
// import { Server }     from 'socket.io';
// import type { Server as HttpServer } from 'http';
// let io: Server | null = null;
// export function inicializarSocketServer(httpServer: HttpServer): Server {
//     if (io) return io;
//     io = new Server(httpServer, {
//         cors: {
//             origin:      process.env['FRONTEND_URL'] ?? 'http://localhost:5173',
//             methods:     ['GET', 'POST'],
//             credentials: true,
//         },
//         // Ping cada 25s, timeout a los 60s — valores enterprise estándar
//         pingInterval: 25_000,
//         pingTimeout:  60_000,
//         // Permite reconexión automática del cliente
//         transports: ['websocket', 'polling'],
//     });
//     return io;
// }
// export function getSocketServer(): Server {
//     if (!io) {
//         throw new Error(
//             'Socket.io no inicializado. Llama a inicializarSocketServer() primero.'
//         );
//     }
//     return io;
// }
// api/src/sockets/socketServer.ts
import { Server } from 'socket.io';
import { env } from '../config/env.js';
let io = null;
export function inicializarSocketServer(httpServer) {
    if (io)
        return io;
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
export function getSocketServer() {
    if (!io) {
        throw new Error('Socket.io no inicializado. Llama a inicializarSocketServer() primero en server.ts.');
    }
    return io;
}
