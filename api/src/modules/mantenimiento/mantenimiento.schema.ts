// api/src/modules/mantenimiento/mantenimiento.schema.ts
import { z } from 'zod';
import { TipoMantenimiento, EstadoMantenimiento } from '#generated/prisma/index.js';

export const crearMantenimientoSchema = z.object({
    activo_id: z.uuid('ID de activo inválido'),
    tecnico_id: z.uuid('ID de técnico inválido'),
    tipo: z.enum(TipoMantenimiento),
    descripcion: z.string().min(10, 'Mínimo 10 caracteres').max(2000),
    fecha_programada: z.iso.datetime({ offset: true, message: 'Fecha inválida' }),
    observaciones: z.string().max(1000).optional(),
});

export const actualizarMantenimientoSchema = z.object({
    tecnico_id: z.uuid().optional(),
    tipo: z.enum(TipoMantenimiento).optional(),
    descripcion: z.string().min(10).max(2000).optional(),
    fecha_programada: z.iso.datetime({ offset: true }).optional(),
    observaciones: z.string().max(1000).nullable().optional(),
});

export const cambiarEstadoSchema = z.object({
    estado: z.enum(EstadoMantenimiento),
    observaciones: z.string().max(1000).nullable().optional(),
    fecha_realizada: z.iso.datetime({ offset: true }).optional(),
})
    .refine(
        (data) => {
            if (data.estado === EstadoMantenimiento.FINALIZADO) {
                return data.fecha_realizada !== undefined;
            }
            return true;
        },
        {
            message: 'La fecha de realización es obligatoria al finalizar un mantenimiento',
            path: ['fecha_realizada'],
        }
    )
    .refine(
        (data) => {
            // No se puede cancelar sin dejar constancia del motivo — mismo
            // criterio que ya aplica CambiarEstadoModal en el módulo de tickets.
            if (data.estado === EstadoMantenimiento.CANCELADO) {
                return !!data.observaciones && data.observaciones.trim().length >= 10;
            }
            return true;
        },
        {
            message: 'Debes indicar el motivo de la cancelación (mínimo 10 caracteres)',
            path: ['observaciones'],
        }
    );

export const filtrosMantenimientoSchema = z.object({
    activo_id: z.uuid().optional(),
    tecnico_id: z.uuid().optional(),
    tipo: z.enum(TipoMantenimiento).optional(),
    estado: z.enum(EstadoMantenimiento).optional(),
    // Rango de fechas para reportes
    fecha_desde: z.iso.datetime({ offset: true }).optional(),
    fecha_hasta: z.iso.datetime({ offset: true }).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    busqueda: z.string().max(200).optional(),
});

export type CrearMantenimientoDTO = z.infer<typeof crearMantenimientoSchema>;
export type ActualizarMantenimientoDTO = z.infer<typeof actualizarMantenimientoSchema>;
export type CambiarEstadoDTO = z.infer<typeof cambiarEstadoSchema>;
export type FiltrosMantenimientoDTO = z.infer<typeof filtrosMantenimientoSchema>;