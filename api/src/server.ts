// api/src/server.ts
import 'dotenv/config';
import app from './app.js';
import prisma from './config/prisma.js';
import { env } from './config/env.js';

// const PORT = process.env.PORT || 3000;

const startServer = () => {
    try {
        const server = app.listen(env.PORT, () => {
            console.log(`🚀 Servidor SIGETIC corriendo en http://localhost:${env.PORT}`);
            console.log(`🩺 Healthcheck: http://localhost:${env.PORT}/api/v1/health`);
        });

        // Graceful Shutdown: Apagado seguro para entornos Enterprise
        const shutdown = async () => {
            console.log('\n🛑 Cerrando servidor de forma segura...');
            await prisma.$disconnect();
            server.close(() => {
                console.log('✅ Conexiones a base de datos cerradas. Adiós.');
                process.exit(0);
            });
        };

        process.on('SIGINT', shutdown);  // Al presionar Ctrl+C
        process.on('SIGTERM', shutdown); // Al ser detenido por Docker/PM2

    } catch (error) {
        console.error('🔥 Error crítico al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();