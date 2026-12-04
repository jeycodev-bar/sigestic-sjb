// api/src/server.ts
import 'dotenv/config';
import { createServer } from 'http';
import app from './app.js';
import prisma from '#shared/config/prisma.js';
import { env } from '#shared/config/env.js';
import { inicializarSocketServer } from '#shared/sockets/socketServer.js';
import { socketAuthMiddleware } from '#shared/sockets/socketAuth.middleware.js';
import { registrarHandlers } from '#shared/sockets/socketHandlers.js';
import { crearLogger } from '#shared/utils/logger.util.js';

import '#shared/workers/email.worker.js'; // Esto inicializa el consumidor de BullMQ

const log = crearLogger('Server');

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

        const shutdownAsync = async () => {
            log.info('Cerrando servidor de forma segura...');

            // Socket.io Server#close() devuelve Promise<void> (con o sin
            // callback) en esta versión — sin await quedaba como floating
            // promise: un fallo al cerrar los sockets podía no propagarse
            // antes de continuar con el resto del apagado.
            await io.close();
            log.info('WebSockets cerrados.');

            await prisma.$disconnect();

            httpServer.close(() => {
                log.info('Conexiones HTTP cerradas. Adiós.');
                process.exit(0);
            });
        };

        // process.on espera un listener síncrono ((...) => void). Pasarle
        // shutdownAsync directamente dispara no-misused-promises: si esa
        // promesa rechaza (ej. prisma.$disconnect() falla), Node nunca se
        // entera — justo en el camino de apagado, el peor lugar para
        // perder un error silenciosamente.
        const shutdown = () => {
            shutdownAsync().catch((error: unknown) => {
                log.error('Error durante el apagado del servidor:', error);
                process.exit(1);
            });
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);

        httpServer.listen(env.PORT, () => {
            log.info(`Servidor SIGESTIC corriendo en http://localhost:${env.PORT}`);
            log.info(`WebSocket disponible en ws://localhost:${env.PORT}`);
            log.info(`Healthcheck: http://localhost:${env.PORT}/api/v1/health`);
        });

    } catch (error) {
        log.error('Error crítico al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();