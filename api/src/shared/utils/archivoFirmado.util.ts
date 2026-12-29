// api/src/shared/utils/archivoFirmado.util.ts
// URLs temporales para /uploads: una etiqueta <img> no puede enviar el token,
// así que la API (ya autenticada) entrega la ruta firmada con HMAC.
import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { env } from '#shared/config/env.js';
import { ForbiddenError } from '#shared/errors/index.js';

const clave = crypto.createHmac('sha256', env.JWT_SECRET).update('archivos').digest();
const VENTANA = 3600; // la URL no cambia durante una hora (permite caché)
const VENTANAS_VIGENTES = 9; // vigencia de 8 a 9 horas, como la sesión

const firmar = (ruta: string, expira: number) =>
    crypto.createHmac('sha256', clave).update(`${ruta}:${expira}`).digest('base64url');

export function firmarRuta(ruta: string): string {
    const expira = (Math.floor(Date.now() / 1000 / VENTANA) + VENTANAS_VIGENTES) * VENTANA;
    return `${ruta}?expira=${expira}&firma=${firmar(ruta, expira)}`;
}

export function exigirFirma(req: Request, _res: Response, next: NextFunction): void {
    const expira = Number(req.query.expira);
    const recibida = Buffer.from(typeof req.query.firma === 'string' ? req.query.firma : '');
    const esperada = Buffer.from(firmar(req.baseUrl + req.path, expira));
    const valida =
        expira > Date.now() / 1000 &&
        recibida.length === esperada.length &&
        crypto.timingSafeEqual(recibida, esperada);
    next(valida ? undefined : new ForbiddenError('Enlace de archivo inválido o vencido'));
}
