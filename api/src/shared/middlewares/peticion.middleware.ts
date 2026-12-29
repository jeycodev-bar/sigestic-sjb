import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { contextoPeticion } from '#shared/utils/contexto.util.js';
import { crearLogger } from '#shared/utils/logger.util.js';

const log = crearLogger('HTTP');

export function registrarPeticion(req: Request, res: Response, next: NextFunction): void {
    // Solo se acepta un id entrante con formato seguro (evita inyectar en los registros)
    const entrante = req.get('x-request-id');
    const peticionId = entrante && /^[\w-]{8,64}$/.test(entrante) ? entrante : randomUUID();
    const inicio = Date.now();
    const ruta = req.path; // sin query: las firmas de archivos no deben registrarse
    res.setHeader('X-Request-Id', peticionId);

    contextoPeticion.run({ peticionId }, () => {
        res.on('finish', () => {
            if (ruta.startsWith('/api/v1/health')) return;
            log.info('Petición atendida', {
                peticionId,
                metodo: req.method,
                ruta,
                estado: res.statusCode,
                ms: Date.now() - inicio,
            });
        });
        next();
    });
}
