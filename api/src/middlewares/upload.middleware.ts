// api/src/middlewares/upload.middleware.ts
// import multer from 'multer';
// import path from 'path';
// import crypto from 'crypto';
// import fs from 'fs';
// import type { Request } from 'express';

// // Validamos y creamos el directorio de subidas si no existe al arrancar
// const uploadDir = 'uploads/';
// if (!fs.existsSync(uploadDir)) {
//     fs.mkdirSync(uploadDir, { recursive: true });
// }

// const storage = multer.diskStorage({
//     destination: (req: Request, file: Express.Multer.File, cb) => {
//         cb(null, uploadDir);
//     },
//     filename: (req: Request, file: Express.Multer.File, cb) => {
//         const sufijoUnico = crypto.randomBytes(8).toString('hex');
//         const extension = path.extname(file.originalname).toLowerCase();
//         cb(null, `${Date.now()}-${sufijoUnico}${extension}`);
//     }
// });

// const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
//     const mimetypesPermitidos = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

//     if (mimetypesPermitidos.includes(file.mimetype)) {
//         cb(null, true);
//     } else {
//         cb(new Error('Formato no soportado. Solo JPG, PNG, WEBP y PDF.'));
//     }
// };

// export const uploadMiddleware = multer({
//     storage,
//     fileFilter,
//     limits: {
//         fileSize: 5 * 1024 * 1024, // 5 MB
//     }
// });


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