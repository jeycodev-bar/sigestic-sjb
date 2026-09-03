// api/src/schemas/configuracion.schema.ts
import { z } from 'zod';
export const crearAreaSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    codigo: z.string().max(20).optional(),
    descripcion: z.string().max(500).optional(),
    ubicacion: z.string().max(200).optional(),
    area_padre_id: z.string().uuid('ID de área padre inválido').optional(),
});
export const actualizarAreaSchema = crearAreaSchema.partial();
export const crearCategoriaActivoSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    descripcion: z.string().max(500).optional(),
});
export const actualizarCategoriaActivoSchema = crearCategoriaActivoSchema.partial();
export const crearCategoriaProblemaSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    descripcion: z.string().max(500).optional(),
    prioridad_sugerida: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
});
export const actualizarCategoriaProblemaSchema = crearCategoriaProblemaSchema.partial();
