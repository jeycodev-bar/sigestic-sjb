// // api/src/server.ts
// import 'dotenv/config';
// import app from './app.js';
// import prisma from './config/prisma.js';
// import { env } from './config/env.js';
// // const PORT = process.env.PORT || 3000;
// const startServer = () => {
//     try {
//         const server = app.listen(env.PORT, () => {
//             console.log(`Servidor SIGETIC corriendo en http://localhost:${env.PORT}`);
//             console.log(`Healthcheck: http://localhost:${env.PORT}/api/v1/health`);
//         });
//         // Graceful Shutdown: Apagado seguro para entornos Enterprise
//         const shutdown = async () => {
//             console.log('\nCerrando servidor de forma segura...');
//             await prisma.$disconnect();
//             server.close(() => {
//                 console.log('Conexiones a base de datos cerradas. Adiós.');
//                 process.exit(0);
//             });
//         };
//         process.on('SIGINT', shutdown);  // Al presionar Ctrl+C
//         process.on('SIGTERM', shutdown); // Al ser detenido por Docker/PM2
//     } catch (error) {
//         console.error('Error crítico al iniciar el servidor:', error);
//         process.exit(1);
//     }
// };
// startServer();
// api/src/server.ts — versión actualizada completa
import 'dotenv/config';
import { createServer } from 'http';
import app from './app.js';
import prisma from './config/prisma.js';
import { env } from './config/env.js';
import { inicializarSocketServer } from './sockets/socketServer.js';
import { socketAuthMiddleware } from './sockets/socketAuth.middleware.js';
import { registrarHandlers } from './sockets/socketHandlers.js';
import './workers/email.worker.js'; // Esto inicializa el consumidor de BullMQ
const startServer = () => {
    try {
        // Crear servidor HTTP explícito — Socket.io se adjunta al mismo servidor
        // Express y WebSocket comparten el mismo puerto. No hay puerto separado.
        const httpServer = createServer(app);
        // Inicializar Socket.io sobre el servidor HTTP
        const io = inicializarSocketServer(httpServer);
        // Middleware de autenticación — se ejecuta en el handshake
        io.use(socketAuthMiddleware);
        // Registrar handlers para cada nueva conexión autenticada
        io.on('connection', (socket) => {
            registrarHandlers(io, socket);
        });
        // Graceful Shutdown — cierra WebSockets antes de terminar
        const shutdown = async () => {
            console.log('\nCerrando servidor de forma segura...');
            // Cerrar todas las conexiones WebSocket activas
            io.close(() => {
                console.log('WebSockets cerrados.');
            });
            await prisma.$disconnect();
            httpServer.close(() => {
                console.log('Conexiones HTTP cerradas. Adiós.');
                process.exit(0);
            });
        };
        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
        httpServer.listen(env.PORT, () => {
            console.log(`Servidor SIGETIC corriendo en http://localhost:${env.PORT}`);
            console.log(`WebSocket disponible en ws://localhost:${env.PORT}`);
            console.log(`Healthcheck: http://localhost:${env.PORT}/api/v1/health`);
        });
    }
    catch (error) {
        console.error('Error crítico al iniciar el servidor:', error);
        process.exit(1);
    }
};
startServer();
