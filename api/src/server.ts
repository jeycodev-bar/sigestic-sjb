// api/src/server.ts
import 'dotenv/config';
import { createServer } from 'http';
import app from './app.js';
import { reencolarPendientes } from '#shared/workers/email.reconciliador.js';
import prisma from '#shared/config/prisma.js';
import { env } from '#shared/config/env.js';
import { inicializarSocketServer } from '#shared/sockets/socketServer.js';
import { socketAuthMiddleware } from '#shared/sockets/socketAuth.middleware.js';
import { registrarHandlers } from '#shared/sockets/socketHandlers.js';
import { crearLogger } from '#shared/utils/logger.util.js';

import { emailWorker } from '#shared/workers/email.worker.js';
import { emailQueue, redisConnection } from '#shared/config/queue.config.js';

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

        // Solo con SMTP configurado: sin él no hay nada que enviar
        const reconciliar = () => {
            if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return;
            reencolarPendientes().catch((error: unknown) => {
                log.error('No se pudieron reencolar los correos pendientes', error);
            });
        };
        const reconciliador = setInterval(reconciliar, 5 * 60_000);
        reconciliar();

        const shutdownAsync = async () => {
            clearInterval(reconciliador);
            log.info('Cerrando servidor de forma segura...');
            // Plazo máximo: ante una dependencia colgada se sale igualmente
            setTimeout(() => { process.exit(1); }, 10_000).unref();

            await io.close(); // cierra WebSockets y deja de aceptar HTTP
            await emailWorker.close(); // espera el correo en curso
            await emailQueue.close();
            await redisConnection.quit();
            await prisma.$disconnect();

            log.info('Servidor detenido.');
            process.exit(0);
        };

        const shutdown = () => {
            shutdownAsync().catch((error: unknown) => {
                log.error('Error durante el apagado del servidor:', error);
                process.exit(1);
            });
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);

        httpServer.listen(env.PORT, () => {
            log.info(`Servidor SIGETIC corriendo en http://localhost:${env.PORT}`);
            log.info(`WebSocket disponible en ws://localhost:${env.PORT}`);
            log.info(`Healthcheck: http://localhost:${env.PORT}/api/v1/health`);
        });

    } catch (error) {
        log.error('Error crítico al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();