// api/src/shared/utils/password.util.ts
// Política de contraseñas: longitud, sin reglas de composición (OWASP ASVS 5.0, NIST 800-63B)
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

export const PASSWORD_MINIMO = 12;
const RONDAS = 12;

export const passwordNueva = z
    .string()
    .min(PASSWORD_MINIMO, `Mínimo ${PASSWORD_MINIMO} caracteres`)
    // bcrypt ignora en silencio lo que pase de 72 bytes
    .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'La contraseña es demasiado larga (máximo 72 bytes)');

export const hashearPassword = (password: string) => bcrypt.hash(password, RONDAS);

export const passwordTemporal = () => randomBytes(15).toString('base64url');

export function contieneCorreo(password: string, email: string): boolean {
    const usuario = email.split('@')[0]?.toLowerCase() ?? '';
    return usuario.length >= 4 && password.toLowerCase().includes(usuario);
}
