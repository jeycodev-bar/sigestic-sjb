// api/src/schemas/ticket.schema.ts
import { z } from 'zod';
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