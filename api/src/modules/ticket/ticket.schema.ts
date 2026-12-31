// api/src/modules/ticket/ticket.schema.ts
import { z } from 'zod';

const tipo = z.enum(['INCIDENTE', 'SOLICITUD']);
const impacto = z.enum(['ALTO', 'MEDIO', 'BAJO']);
const urgencia = z.enum(['ALTA', 'MEDIA', 'BAJA']);

function exigirDatosPorTipo(
    datos: { tipo: z.infer<typeof tipo>; impacto?: unknown; urgencia?: unknown; servicio_id?: unknown },
    ctx: z.RefinementCtx
): void {
    const faltan =
        datos.tipo === 'INCIDENTE'
            ? ([['impacto', 'Indica el impacto'], ['urgencia', 'Indica la urgencia']] as const)
            : ([['servicio_id', 'Elige un servicio']] as const);
    for (const [campo, message] of faltan) {
        if (!datos[campo]) ctx.addIssue({ code: 'custom', path: [campo], message });
    }
}

// La prioridad no se recibe: se calcula en el servidor
export const crearTicketSchema = z
    .object({
        titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100, 'Máximo 100 caracteres'),
        descripcion: z.string().min(10, 'Detalla más el problema (mínimo 10 caracteres)').max(2000, 'Máximo 2000 caracteres'),
        tipo: tipo.default('INCIDENTE'),
        impacto: impacto.optional(),
        urgencia: urgencia.optional(),
        // Incidentes: categoría. Solicitudes: servicio (que define la categoría)
        categoria_id: z.uuid('ID de categoría inválido').optional(),
        servicio_id: z.uuid('ID de servicio inválido').optional(),
        activo_id: z.uuid('ID de activo inválido').optional(),
        // Solo personal de TIC (registro por teléfono o presencial)
        solicitante_id: z.uuid('ID de solicitante inválido').optional(),
        area_id: z.uuid('ID de área inválido').optional(),
        canal: z.enum(['WEB', 'TELEFONO', 'PRESENCIAL']).optional(),
    })
    .superRefine((datos, ctx) => {
        exigirDatosPorTipo(datos, ctx);
        if (datos.tipo === 'INCIDENTE' && !datos.categoria_id) {
            ctx.addIssue({ code: 'custom', path: ['categoria_id'], message: 'Elige una categoría' });
        }
    });

export const clasificarTicketSchema = z
    .object({
        tipo,
        impacto: impacto.optional(),
        urgencia: urgencia.optional(),
        servicio_id: z.uuid('ID de servicio inválido').optional(),
        motivo: z.string().trim().min(10, 'El motivo debe tener al menos 10 caracteres').max(500, 'Máximo 500 caracteres'),
    })
    .superRefine(exigirDatosPorTipo);
export type ClasificarTicketDTO = z.infer<typeof clasificarTicketSchema>;

export type CrearTicketDTO = z.infer<typeof crearTicketSchema>;

/** Compartido por /espera y /cancelar: ambos reciben { motivo }. */
export const motivoTicketSchema = z.object({
    motivo: z.string().min(10, 'El motivo debe tener al menos 10 caracteres').max(500, 'Máximo 500 caracteres'),
});

export type MotivoTicketInput = z.infer<typeof motivoTicketSchema>;

export const agregarComentarioSchema = z.object({
    comentario: z.string().min(3, 'El comentario debe tener al menos 3 caracteres').max(1000, 'Máximo 1000 caracteres'),
    es_publico: z.boolean().optional().default(false),
});

export type AgregarComentarioInput = z.infer<typeof agregarComentarioSchema>;

export const resolverTicketSchema = z.object({
    solucion_aplicada: z
        .string()
        .min(10, 'Detalla la solución (mínimo 10 caracteres)')
        .max(2000, 'La solución no puede exceder los 2000 caracteres'),
});

export type ResolverTicketInput = z.infer<typeof resolverTicketSchema>;

export const cerrarTicketSchema = z.object({
    calificacion: z
        .number('La calificación debe ser un número')
        .int('La calificación debe ser un número entero')
        .min(1, 'La calificación mínima es 1')
        .max(5, 'La calificación máxima es 5'),
    comentario: z.string().trim().max(1000, 'Máximo 1000 caracteres').optional(),
});

export type CerrarTicketInput = z.infer<typeof cerrarTicketSchema>;

export const asignarTecnicoSchema = z.object({
    tecnico_id: z.uuid('ID de técnico inválido'),
});

export type AsignarTecnicoInput = z.infer<typeof asignarTecnicoSchema>;

/** activo_id = null desvincula el equipo del ticket. */
export const vincularActivoSchema = z.object({
    activo_id: z.uuid('ID de activo inválido').nullable(),
});

export type VincularActivoInput = z.infer<typeof vincularActivoSchema>;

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
