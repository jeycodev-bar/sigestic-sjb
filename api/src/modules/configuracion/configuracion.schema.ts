// api/src/modules/configuracion/configuracion.schema.ts
import { z } from 'zod';

export const crearAreaSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    codigo: z.string().max(20).optional(),
    descripcion: z.string().max(500).optional(),
    ubicacion: z.string().max(200).optional(),
    area_padre_id: z.uuid('ID de área padre inválido').optional(),
});

export const actualizarAreaSchema = crearAreaSchema.partial();

export const crearCategoriaActivoSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    descripcion: z.string().max(500).optional(),
});

export const actualizarCategoriaActivoSchema = crearCategoriaActivoSchema.partial();

export const crearCategoriaProblemaSchema = z.object({
    nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
    descripcion: z.string().max(500).optional(),
    prioridad_sugerida: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
});

export const actualizarCategoriaProblemaSchema = crearCategoriaProblemaSchema.partial();

export type CrearAreaDTO = z.infer<typeof crearAreaSchema>;
export type ActualizarAreaDTO = z.infer<typeof actualizarAreaSchema>;
export type CrearCategoriaActivoDTO = z.infer<typeof crearCategoriaActivoSchema>;
export type ActualizarCategoriaActivoDTO = z.infer<typeof actualizarCategoriaActivoSchema>;
export type CrearCategoriaProblemaDTO = z.infer<typeof crearCategoriaProblemaSchema>;
export type ActualizarCategoriaProblemaDTO = z.infer<typeof actualizarCategoriaProblemaSchema>;

export const crearServicioSchema = z.object({
    nombre: z.string().trim().min(5, 'Mínimo 5 caracteres').max(120),
    descripcion: z.string().trim().max(500).optional(),
    categoria_id: z.uuid('ID de categoría inválido'),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']),
});
export const actualizarServicioSchema = crearServicioSchema.partial();
export type CrearServicioDTO = z.infer<typeof crearServicioSchema>;
export type ActualizarServicioDTO = z.infer<typeof actualizarServicioSchema>;
export const estadoServicioSchema = z.object({ activo: z.boolean() });
