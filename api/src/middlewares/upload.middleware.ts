// api/src/middlewares/upload.middleware.ts
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import type { Request } from 'express';

// Crear carpetas si no existen
['uploads/', 'uploads/activos/', 'uploads/adjuntos/'].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const storage = multer.diskStorage({
    destination: (_req: Request, file, cb) => {
        const destino = file.mimetype.startsWith('image/')
            ? 'uploads/activos/'
            : 'uploads/adjuntos/';
        cb(null, destino);
    },
    filename: (_req: Request, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        // crypto.randomUUID() es nativo en Node.js >= 14.17 — sin dependencias externas
        const nombre = `${crypto.randomUUID()}${ext}`;
        cb(null, nombre);
    },
});

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback
) => {
    const permitidos = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (permitidos.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Tipo de archivo no permitido. Use JPG, PNG, WebP o PDF.'));
    }
};

export const uploadMiddleware = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});