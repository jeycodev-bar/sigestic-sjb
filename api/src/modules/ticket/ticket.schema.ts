// api/src/modules/ticket/ticket.schema.ts
import { z } from 'zod';

export const crearTicketSchema = z.object({
    titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100, 'Máximo 100 caracteres'),
    descripcion: z.string().min(10, 'Detalla más el problema (mínimo 10 caracteres)').max(2000, 'Máximo 2000 caracteres'),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']),
    categoria_id: z.uuid('ID de categoría inválido'),
    area_id: z.uuid('ID de área inválido'),
    activo_id: z.uuid('ID de activo inválido').optional(),
});

export type CrearTicketDTO = z.infer<typeof crearTicketSchema>;

// Compartido por /espera y /cancelar — ambos endpoints reciben la misma
// forma de payload ({ motivo }) con la misma regla de longitud.
// min(10) preserva la intención original del controller (`!motivo?.trim()`
// como guardia de "obligatorio"), ahora expresada como regla de esquema en
// vez de un chequeo manual disperso en cada handler.
export const motivoTicketSchema = z.object({
    motivo: z.string().min(10, 'El motivo debe tener al menos 10 caracteres').max(500, 'Máximo 500 caracteres'),
});

export type MotivoTicketInput = z.infer<typeof motivoTicketSchema>;

// Agregar junto a motivoTicketSchema, mismo criterio de longitud mínima
// que ya aplica esa regla — evita comentarios vacíos o triviales de una
// sola palabra en el historial de seguimiento del ticket.
export const agregarComentarioSchema = z.object({
    comentario: z.string().min(3, 'El comentario debe tener al menos 3 caracteres').max(1000, 'Máximo 1000 caracteres'),
    es_publico: z.boolean().optional().default(false),
});

export type AgregarComentarioInput = z.infer<typeof agregarComentarioSchema>;

// El tiempo_atencion_min ya no viene del frontend — se elimina del schema
export const resolverTicketSchema = z.object({
    solucion_aplicada: z
        .string()
        .min(10, 'Detalla la solución (mínimo 10 caracteres)')
        .max(2000, 'La solución no puede exceder los 2000 caracteres'),
});

export type ResolverTicketInput = z.infer<typeof resolverTicketSchema>;

export const filtrosTicketSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    busqueda: z.string().max(100).optional(),
    estado: z.enum([
        'PENDIENTE', 'ASIGNADO', 'EN_PROGRESO',
        'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO',
    ]).optional(),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
    area_id: z.uuid().optional(),
    tecnico_id: z.uuid().optional(),
    fecha_desde: z.iso.datetime({ offset: true }).optional(),
    fecha_hasta: z.iso.datetime({ offset: true }).optional(),
});

export type FiltrosTicket = z.infer<typeof filtrosTicketSchema>;