// api/src/modules/usuario/usuario.schema.ts
import { passwordNueva } from '#shared/utils/password.util.js';
import { z } from 'zod';
import { RolUsuario } from '#generated/prisma/index.js';

export const filtrosUsuarioSchema = z.object({
    rol: z.enum(RolUsuario).optional(),
    // Mapeo explícito de strings booleanos de URL — los query params
    // siempre llegan como string, nunca como boolean nativo.
    activo: z.preprocess((val) => {
        if (val === 'true') return true;
        if (val === 'false') return false;
        if (val === '') return undefined;
        return val;
    }, z.boolean().optional()),
    area_id: z.uuid().optional(),
    busqueda: z.string().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(50),
});

export const crearUsuarioSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    email: z.email('Correo inválido'),
    password: passwordNueva, // temporal: se cambia en el primer acceso
    rol: z.enum(RolUsuario),
    area_id: z.uuid('ID de área inválido').optional(),
});

export const actualizarUsuarioSchema = z.object({
    nombre: z.string().min(2).max(100).optional(),
    rol: z.enum(RolUsuario).optional(),
    area_id: z.uuid().nullable().optional(),
});

export type FiltrosUsuarioDTO = z.infer<typeof filtrosUsuarioSchema>;
export type CrearUsuarioDTO = z.infer<typeof crearUsuarioSchema>;
export type ActualizarUsuarioDTO = z.infer<typeof actualizarUsuarioSchema>;

export const restablecerPasswordSchema = z.object({ password: passwordNueva });
