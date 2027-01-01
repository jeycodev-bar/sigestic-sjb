// api/src/modules/auth/auth.token.ts
// El token lleva la versión de sesión: al cambiar la contraseña, los anteriores dejan de valer.
import jwt from 'jsonwebtoken';
import { env } from '#shared/config/env.js';
import type { RolUsuario } from '#generated/prisma/index.js';

export function emitirToken(u: { id: string; nombre: string; rol: RolUsuario; area_id: string | null; version_sesion: number }): string {
    return jwt.sign(
        { id: u.id, nombre: u.nombre, rol: u.rol, area_id: u.area_id, v: u.version_sesion },
        env.JWT_SECRET,
        { expiresIn: '8h' }
    );
}

/** Los tokens sin versión (emitidos antes) equivalen a la versión 0. */
export function sesionVigente(payload: unknown, versionActual: number | undefined): boolean {
    const v = typeof payload === 'object' && payload !== null && 'v' in payload ? payload.v : 0;
    return v === (versionActual ?? 0);
}
