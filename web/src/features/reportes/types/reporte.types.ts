// web/src/features/reportes/types/reporte.types.ts
export type EstadoTicketStr = 'PENDIENTE' | 'ASIGNADO' | 'EN_PROGRESO' | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO';
export type PrioridadStr = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
export type EstadoActivoStr = 'OPERATIVO' | 'EN_MANTENIMIENTO' | 'DE_BAJA' | 'EN_ALMACEN';
export type TipoMantenimientoStr = 'PREVENTIVO' | 'CORRECTIVO';
export type EstadoMantenimientoStr = 'PROGRAMADO' | 'EN_EJECUCION' | 'FINALIZADO' | 'CANCELADO';

// Tipo base para todas las filas de reporte
// La firma de índice permite usar estas interfaces como Record<string, ValorCelda>
// sin perder el intellisense de los campos tipados
export type ValorCelda = string | number | null;
export type FilaPlana = Record<string, ValorCelda>;

export interface MetadatosReporte {
    titulo: string;
    generado_en: string;
    generado_por: string;
    filtros_aplicados: string;
    total_registros: number;
}

// La intersección con FilaPlana da la firma de índice sin romper el tipado
export interface FilaReporteTicket extends FilaPlana {
    numero_ticket: string;
    titulo: string;
    estado: EstadoTicketStr;
    prioridad: PrioridadStr;
    categoria: string;
    area: string;
    solicitante: string;
    tecnico: string;
    fecha_creacion: string;
    fecha_resolucion: string;
    tiempo_atencion_min: number | null;
    solucion_aplicada: string;
    calificacion: number | null;
}

export interface FilaReporteActivo extends FilaPlana {
    codigo_patrimonial: string;
    nombre: string;
    marca: string;
    modelo: string;
    numero_serie: string;
    categoria: string;
    area: string;
    estado: EstadoActivoStr;
    responsable: string;
    fecha_adquisicion: string;
    valor_compra: string;
    total_tickets: number;
    total_mantenimientos: number;
    observaciones: string;
}

export interface FilaReporteMantenimiento extends FilaPlana {
    tipo: TipoMantenimientoStr;
    estado: EstadoMantenimientoStr;
    equipo: string;
    codigo_patrimonial: string;
    area: string;
    tecnico: string;
    descripcion: string;
    fecha_programada: string;
    fecha_realizada: string;
    observaciones: string;
}

export interface FilaReporteTecnico extends FilaPlana {
    nombre: string;
    email: string;
    tickets_asignados: number;
    tickets_resueltos: number;
    tickets_cancelados: number;
    tiempo_promedio_min: number | null;
    satisfaccion_promedio: number | null;
}

export interface ResultadoReporteTickets {
    metadatos: MetadatosReporte;
    datos: FilaReporteTicket[];
}

export interface ResultadoReporteInventario {
    metadatos: MetadatosReporte;
    datos: FilaReporteActivo[];
}

export interface ResultadoReporteMantenimientos {
    metadatos: MetadatosReporte;
    datos: FilaReporteMantenimiento[];
}

export interface ResultadoReporteTecnicos {
    metadatos: MetadatosReporte;
    datos: FilaReporteTecnico[];
}

// Tipo unión para el resultado de cualquier reporte — usado en ReportesPage
export type ResultadoReporte =
    | ResultadoReporteTickets
    | ResultadoReporteInventario
    | ResultadoReporteMantenimientos
    | ResultadoReporteTecnicos;

// ── Tipos de filtros del frontend ─────────────────────────────────────────────

export interface FiltrosReporteTickets {
    fecha_desde: string;
    fecha_hasta: string;
    area_id?: string;
    tecnico_id?: string;
    categoria_id?: string;
    estado?: EstadoTicketStr;
    prioridad?: PrioridadStr;
}

export interface FiltrosReporteInventario {
    area_id?: string;
    categoria_id?: string;
    estado?: EstadoActivoStr;
}

export interface FiltrosReporteMantenimientos {
    fecha_desde: string;
    fecha_hasta: string;
    tecnico_id?: string;
    activo_id?: string;
    tipo?: TipoMantenimientoStr;
    estado?: EstadoMantenimientoStr;
}

export interface FiltrosReporteTecnicos {
    fecha_desde: string;
    fecha_hasta: string;
    tecnico_id?: string;
}