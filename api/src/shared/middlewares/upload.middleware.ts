// api/src/shared/middlewares/upload.middleware.ts
import multer from 'multer';
import fs from 'fs';
import crypto from 'crypto';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { ValidationError } from '#shared/errors/index.js';

const DIRECTORIO = 'uploads/activos';
fs.mkdirSync(DIRECTORIO, { recursive: true });

// El tipo se deduce de los primeros bytes: el nombre y el Content-Type
// los decide el cliente y no son confiables.
function detectarExtension(b: Buffer): 'jpg' | 'png' | 'webp' | null {
    if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    return null;
}

const recibir = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5, parts: 6 },
});

async function guardar(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.file) {
            next();
            return;
        }
        const extension = detectarExtension(req.file.buffer);
        if (!extension) {
            next(new ValidationError('Tipo de archivo no permitido. Use JPG, PNG o WebP.'));
            return;
        }
        const ruta = `${DIRECTORIO}/${crypto.randomUUID()}.${extension}`;
        await fs.promises.writeFile(ruta, req.file.buffer, { flag: 'wx' });
        req.file.path = ruta;
        next();
    } catch (error) {
        next(error);
    }
}

export const subirImagenUnica = (campo: string): RequestHandler[] => [recibir.single(campo), guardar];
