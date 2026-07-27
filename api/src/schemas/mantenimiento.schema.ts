// api/src/schemas/mantenimiento.schema.ts
import { z } from 'zod';
import { TipoMantenimiento, EstadoMantenimiento } from '../generated/prisma/index.js';

export const crearMantenimientoSchema = z.object({
    activo_id: z.string().uuid('ID de activo inválido'),
    tecnico_id: z.string().uuid('ID de técnico inválido'),
    tipo: z.nativeEnum(TipoMantenimiento),
    descripcion: z.string().min(10, 'Mínimo 10 caracteres').max(2000),
    fecha_programada: z.string().datetime({ offset: true, message: 'Fecha inválida' }),
    observaciones: z.string().max(1000).optional(),
});

export const actualizarMantenimientoSchema = z.object({
    tecnico_id: z.string().uuid().optional(),
    tipo: z.nativeEnum(TipoMantenimiento).optional(),
    descripcion: z.string().min(10).max(2000).optional(),
    fecha_programada: z.string().datetime({ offset: true }).optional(),
    observaciones: z.string().max(1000).nullable().optional(),
});

export const cambiarEstadoSchema = z.object({
    estado: z.nativeEnum(EstadoMantenimiento),
    observaciones: z.string().max(1000).nullable().optional(),
    // Solo requerido al pasar a FINALIZADO
    fecha_realizada: z.string().datetime({ offset: true }).optional(),
}).refine(
    (data) => {
        // Si el estado es FINALIZADO, fecha_realizada es obligatoria
        if (data.estado === EstadoMantenimiento.FINALIZADO) {
            return data.fecha_realizada !== undefined;
        }
        return true;
    },
    {
        message: 'La fecha de realización es obligatoria al finalizar un mantenimiento',
        path: ['fecha_realizada'],
    }
);

export const filtrosMantenimientoSchema = z.object({
    activo_id: z.string().uuid().optional(),
    tecnico_id: z.string().uuid().optional(),
    tipo: z.nativeEnum(TipoMantenimiento).optional(),
    estado: z.nativeEnum(EstadoMantenimiento).optional(),
    // Rango de fechas para reportes
    fecha_desde: z.string().datetime({ offset: true }).optional(),
    fecha_hasta: z.string().datetime({ offset: true }).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    busqueda: z.string().max(200).optional(),
});

export type CrearMantenimientoDTO = z.infer<typeof crearMantenimientoSchema>;
export type ActualizarMantenimientoDTO = z.infer<typeof actualizarMantenimientoSchema>;
export type CambiarEstadoDTO = z.infer<typeof cambiarEstadoSchema>;
export type FiltrosMantenimientoDTO = z.infer<typeof filtrosMantenimientoSchema>;