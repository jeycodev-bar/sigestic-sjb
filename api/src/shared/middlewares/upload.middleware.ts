// api/src/shared/middlewares/upload.middleware.ts
import multer from 'multer';
import fs from 'fs';
import crypto from 'crypto';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { detectarExtension } from '#shared/utils/tipoArchivo.util.js';
import { ValidationError } from '#shared/errors/index.js';

const DIRECTORIO = 'uploads/activos';
fs.mkdirSync(DIRECTORIO, { recursive: true });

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
        if (!extension || extension === 'pdf') {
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

/** Adjuntos de tickets: quedan en memoria hasta que el caso de uso autorice guardarlos. */
export const recibirAdjunto = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, parts: 3 },
    defParamCharset: 'utf8', // nombres con tildes y eñes
}).single('archivo');
