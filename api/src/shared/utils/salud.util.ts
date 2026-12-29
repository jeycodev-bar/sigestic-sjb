import prisma from '#shared/config/prisma.js';
import { redisConnection } from '#shared/config/queue.config.js';

function conPlazo(tarea: PromiseLike<unknown>, ms = 2000): Promise<boolean> {
    return new Promise((resolve) => {
        const temporizador = setTimeout(() => { resolve(false); }, ms);
        tarea.then(
            () => { clearTimeout(temporizador); resolve(true); },
            () => { clearTimeout(temporizador); resolve(false); }
        );
    });
}

export async function verificarDependencias() {
    const [baseDatos, redis] = await Promise.all([
        conPlazo(prisma.$queryRaw`SELECT 1`),
        conPlazo(redisConnection.ping()),
    ]);
    return { listo: baseDatos && redis, baseDatos, redis };
}
