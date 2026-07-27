// api/src/schemas/reporte.schema.ts
import { z } from 'zod';

export const MAX_REGISTROS = 5_000;
export const MAX_DIAS_RANGO = 366;

const MENSAJE_RANGO =
    `El rango máximo es de ${MAX_DIAS_RANGO} días (~12 meses). ` +
    `Para períodos más largos, genera reportes por año.`;

// ── Función de validación de rango ────────────────────────────────────────────
// Pura, sin efectos, reutilizable en los cuatro schemas temporales
function rangoEsValido(data: {
    fecha_desde: string;
    fecha_hasta: string;
}): boolean {
    const desde = new Date(data.fecha_desde);
    const hasta = new Date(data.fecha_hasta);
    if (hasta < desde) return false;
    const dias = (hasta.getTime() - desde.getTime()) / (1000 * 60 * 60 * 24);
    return dias <= MAX_DIAS_RANGO;
}

// ── Schemas ───────────────────────────────────────────────────────────────────

export const filtrosReporteTicketsSchema = z
    .object({
        fecha_desde: z.string().datetime({ offset: true, message: 'Fecha desde inválida' }),
        fecha_hasta: z.string().datetime({ offset: true, message: 'Fecha hasta inválida' }),
        area_id: z.string().uuid().optional(),
        tecnico_id: z.string().uuid().optional(),
        categoria_id: z.string().uuid().optional(),
        estado: z
            .enum(['PENDIENTE', 'ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO'])
            .optional(),
        prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
    })
    .refine(rangoEsValido, {
        message: MENSAJE_RANGO,
        path: ['fecha_hasta'],
    });

export const filtrosReporteInventarioSchema = z.object({
    area_id: z.string().uuid().optional(),
    categoria_id: z.string().uuid().optional(),
    estado: z
        .enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN'])
        .optional(),
});

export const filtrosReporteMantenimientosSchema = z
    .object({
        fecha_desde: z.string().datetime({ offset: true }),
        fecha_hasta: z.string().datetime({ offset: true }),
        tecnico_id: z.string().uuid().optional(),
        activo_id: z.string().uuid().optional(),
        tipo: z.enum(['PREVENTIVO', 'CORRECTIVO']).optional(),
        estado: z
            .enum(['PROGRAMADO', 'EN_EJECUCION', 'FINALIZADO', 'CANCELADO'])
            .optional(),
    })
    .refine(rangoEsValido, {
        message: MENSAJE_RANGO,
        path: ['fecha_hasta'],
    });

export const filtrosReporteTecnicosSchema = z
    .object({
        fecha_desde: z.string().datetime({ offset: true }),
        fecha_hasta: z.string().datetime({ offset: true }),
        tecnico_id: z.string().uuid().optional(),
    })
    .refine(rangoEsValido, {
        message: MENSAJE_RANGO,
        path: ['fecha_hasta'],
    });

// ── Tipos inferidos ───────────────────────────────────────────────────────────
export type FiltrosReporteTickets = z.infer<typeof filtrosReporteTicketsSchema>;
export type FiltrosReporteInventario = z.infer<typeof filtrosReporteInventarioSchema>;
export type FiltrosReporteMantenimientos = z.infer<typeof filtrosReporteMantenimientosSchema>;
export type FiltrosReporteTecnicos = z.infer<typeof filtrosReporteTecnicosSchema>;