// api/src/schemas/ticket.schema.ts
import { z } from 'zod';


export const crearTicketSchema = z.object({
    titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100, 'Máximo 100 caracteres'),
    descripcion: z.string().min(10, 'Detalla más el problema (mínimo 10 caracteres)').max(2000, 'Máximo 2000 caracteres'),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']),
    categoria_id: z.string().uuid('ID de categoría inválido'),
    area_id: z.string().uuid('ID de área inválido'),
    activo_id: z.string().uuid('ID de activo inválido').optional(),
});

export type CrearTicketInput = z.infer<typeof crearTicketSchema>;

// Compartido por /espera y /cancelar — ambos endpoints reciben la misma
// forma de payload ({ motivo }) con la misma regla de longitud.
export const motivoTicketSchema = z.object({
    motivo: z.string().max(500, 'Máximo 500 caracteres'),
});

export type MotivoTicketInput = z.infer<typeof motivoTicketSchema>;



// El tiempo_atencion_min ya no viene del frontend — se elimina del schema
export const resolverTicketSchema = z.object({
    solucion_aplicada: z
        .string()
        .min(10, 'Detalla la solución (mínimo 10 caracteres)')
        .max(2000, 'La solución no puede exceder los 2000 caracteres'),
});

export type ResolverTicketInput = z.infer<typeof resolverTicketSchema>;

// Agrega al archivo existente:
export const filtrosTicketSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    busqueda: z.string().max(100).optional(),
    estado: z.enum([
        'PENDIENTE', 'ASIGNADO', 'EN_PROGRESO',
        'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO',
    ]).optional(),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
    area_id: z.string().uuid().optional(),
    tecnico_id: z.string().uuid().optional(),
    fecha_desde: z.string().datetime({ offset: true }).optional(),
    fecha_hasta: z.string().datetime({ offset: true }).optional(),
});

export type FiltrosTicket = z.infer<typeof filtrosTicketSchema>;