// api/src/schemas/usuario.schema.ts
import { z } from 'zod';
import { RolUsuario } from '../generated/prisma/index.js';

export const filtrosUsuarioSchema = z.object({
    rol: z.nativeEnum(RolUsuario).optional(),
    // activo: z.coerce.boolean().optional(),
    activo: z.preprocess((val) => { //SOLUCIÓN: Mapeo explícito de strings booleanos de URL
        if (val === 'true') return true;
        if (val === 'false') return false;
        if (val === '') return undefined;
        return val;
    }, z.boolean().optional()),
    area_id: z.string().uuid().optional(),
    busqueda: z.string().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(50),
});

export const crearUsuarioSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    email: z.string().email('Correo inválido'),
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    rol: z.nativeEnum(RolUsuario),
    area_id: z.string().uuid('ID de área inválido').optional(),
});

export const actualizarUsuarioSchema = z.object({
    nombre: z.string().min(2).max(100).optional(),
    rol: z.nativeEnum(RolUsuario).optional(),
    area_id: z.string().uuid().nullable().optional(),
});

export type FiltrosUsuarioDTO = z.infer<typeof filtrosUsuarioSchema>;
export type CrearUsuarioDTO = z.infer<typeof crearUsuarioSchema>;
export type ActualizarUsuarioDTO = z.infer<typeof actualizarUsuarioSchema>;