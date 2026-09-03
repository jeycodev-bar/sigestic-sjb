// web/src/types/index.ts

//-----------TIPOS PARA LA PAGINACIÓN
/**
 * Espejo exacto de la utilidad de paginación del backend.
 */
export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

/**
 * Contrato para respuestas paginadas (Listados).
 * Usamos 'type' en lugar de 'interface' para evitar choques de nombres globales (Interface Merging).
 */
export type PaginatedApiResponse<T> = {
    success: boolean;
    data: T[];
    meta: {
        pagination: PaginationMeta;
    };
    error?: string;
};

/**
 * Contrato para respuestas únicas (Detalles, Creación, Edición).
 * Patrón Avanzado: Unión Discriminada.
 * - Si success es true: 'data' es obligatorio, 'error' no existe.
 * - Si success es false: 'data' es opcional/nulo, 'error' es obligatorio.
 */
/**
 * CONTRATO DE RESPUESTA GLOBAL (Unificado)
 * Patrón: Unión Discriminada + Genérico por defecto.
 * 
 * - Éxito: success es true, data existe (aunque puede ser undefined si es un DELETE, ej: T = void).
 * - Error: success es false, error es un string obligatorio.
 * - Mensaje: opcional en ambos casos.
 */
export type ApiResponse<T = unknown> = 
    | { success: true; data?: T; error?: never; mensaje?: string }
    | { success: false; data?: never; error: string; mensaje?: string };



//|---------------------------------------------------------------------|

// 1. ENUMS (Reflejo exacto del Backend)
export type RolUsuario = 'ADMINISTRADOR' | 'TECNICO' | 'SOLICITANTE';
export type EstadoActivo = 'OPERATIVO' | 'EN_MANTENIMIENTO' | 'DE_BAJA' | 'EN_ALMACEN';
export type EstadoTicket = 'PENDIENTE' | 'ASIGNADO' | 'EN_PROGRESO' | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO';
export type Prioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
export type TipoAccion = 'CREACION' | 'ASIGNACION' | 'CAMBIO_ESTADO' | 'COMENTARIO' | 'RESOLUCION' | 'EVALUACION';

// 2. CONTRATO DE RESPUESTA GLOBAL
// Nuestro backend siempre responde con este formato: { success, data?, error?, mensaje? }
// export interface ApiResponse<T = unknown> {
//     success: boolean;
//     data?: T;
//     error?: string;
//     mensaje?: string;
// }

// 3. CATÁLOGOS (Tablas maestras)
export interface Area {
    id: string;
    codigo: string;
    nombre: string;
    activo: boolean;
}

export interface CategoriaActivo {
    id: string;
    nombre: string;
    activo: boolean;
}

export interface CategoriaProblema {
    id: string;
    nombre: string;
    prioridad_sugerida: Prioridad | null;
    activo: boolean;
}

// 4. ENTIDADES PRINCIPALES
export interface Usuario {
    id: string;
    nombre: string;
    email: string;
    rol: RolUsuario;
    area_id?: string | null;
    area?: Area;
}

export interface Activo {
    id: string;
    codigo_patrimonial: string;
    nombre: string | null;
    marca: string;
    modelo: string;
    numero_serie?: string | null;
    estado: EstadoActivo;
    fecha_adquisicion?: string | null;
    valor_compra: number | null;
    observaciones: string | null;

    // Relaciones
    categoria_id: string;
    categoria?: { id: string; nombre: string };
    area_id: string;
    area?: { id: string; nombre: string };
    usuario_asignado_id: string | null;
    usuario_asignado?: { id: string; nombre: string; email: string } | null;
}

export interface Ticket {
    id: string;
    numero_ticket: string;
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    estado: EstadoTicket;
    fecha_creacion: string;
    fecha_asignacion?: string | null;
    fecha_resolucion?: string | null;
    solucion_aplicada?: string | null;
    tiempo_atencion_min?: number | null;

    // Relaciones
    solicitante_id: string;
    solicitante?: Usuario;
    tecnico_id?: string | null;
    tecnico?: Usuario;
    categoria_id: string;
    categoria?: CategoriaProblema;
    area_id: string;
    area?: Area;
    activo_id?: string | null;
    activo?: Activo;
}







// Añade al archivo types/index.ts existente

// export type EstadoMantenimiento = 'PROGRAMADO' | 'EN_EJECUCION' | 'FINALIZADO' | 'CANCELADO';
// export type TipoMantenimiento = 'PREVENTIVO' | 'CORRECTIVO';

export interface CategoriaActivo {
    id: string;
    nombre: string;
}

export interface Traslado {
    id: string;
    fecha_traslado: string;
    motivo: string;
    origen_area: { nombre: string };
    destino_area: { nombre: string };
    usuario_autoriza: { nombre: string };
}

export interface MantenimientoResumen {
    id: string;
    tipo: TipoMantenimiento;
    estado: EstadoMantenimiento;
    fecha_programada: string;
    fecha_realizada: string | null;
    tecnico: { nombre: string };
}

export interface TicketResumen {
    id: string;
    numero_ticket: string;
    titulo: string;
    estado: EstadoTicket;
    prioridad: Prioridad;
    fecha_creacion: string;
    solicitante: { nombre: string };
    tecnico: { nombre: string } | null;
}

// Versión detallada de Activo (para la ficha /activos/:id)
export interface ActivoDetalle extends Activo {
    tickets: TicketResumen[];
    mantenimientos: MantenimientoResumen[];
    traslados: Traslado[];
    imagen_url?: string | null  //Agregado para la imagen del activo
    _count: {
        tickets: number;
        mantenimientos: number;
    };
}

export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    pagination: PaginationMeta;
}

export interface EstadisticasInventario {
    totalActivos: number;
    porEstado: { estado: EstadoActivo; cantidad: number }[];
    porCategoria: { categoria: string; cantidad: number }[];
}

// Reemplaza las interfaces DashboardStats existentes por estas:

export interface AlertaOperativa {
    tipo: 'critico' | 'advertencia' | 'info';
    titulo: string;
    detalle: string;
    cantidad: number;
}

export interface MantenimientoProximo {
    id: string;
    descripcion: string;
    equipo: string;
    tecnico: string;
    fechaProgramada: string;
    diasRestantes: number;
}

export interface TicketsPorEstado { estado: string; cantidad: number }
export interface TicketsPorPrioridad { prioridad: string; cantidad: number }
export interface TicketsPorCategoria { categoria: string; cantidad: number }
export interface TicketsPorMes { mes: string; anio: number; cantidad: number }
export interface TecnicoRendimiento {
    nombre: string;
    ticketsResueltos: number;
    tiempoPromedioMin: number;
}
export interface ActivosPorEstado { estado: string; cantidad: number }
export interface EquipoConMasIncidencias {
    codigoPatrimonial: string;
    descripcion: string;
    totalTickets: number;
}

export interface DashboardSolicitante {
    rol: 'SOLICITANTE';
    misTickets: number;
    misPendientes: number;
    misEnProgreso: number;
    misResueltos: number;
    misCerrados: number;
    satisfaccionDada: number | null;
    porEstado: TicketsPorEstado[];
}

export interface DashboardTecnico {
    rol: 'TECNICO';
    misTicketsActivos: number;
    ticketsPendientesPool: number;
    ticketsAsignados: number;
    ticketsEnProgreso: number;
    ticketsEnEspera: number;
    ticketsCerradosHoy: number;
    miTiempoPromedio: number | null;
    totalTicketsSistema: number;
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
    porEstado: TicketsPorEstado[];
    tendenciaMeses: TicketsPorMes[];
}

export interface DashboardAdmin {
    rol: 'ADMINISTRADOR';
    totalTickets: number;
    ticketsPendientes: number;
    ticketsAsignados: number;
    ticketsEnProgreso: number;
    ticketsEnEspera: number;
    ticketsResueltosHoy: number;
    ticketsCriticosActivos: number;
    ticketsSinAtender24h: number;
    tiempoPromedioAtencion: number | null;
    satisfaccionPromedio: number | null;
    totalActivos: number;
    activosOperativos: number;
    activosEnMantenimiento: number;
    porEstado: TicketsPorEstado[];
    porPrioridad: TicketsPorPrioridad[];
    porCategoria: TicketsPorCategoria[];
    tendenciaMeses: TicketsPorMes[];
    rendimientoTecnicos: TecnicoRendimiento[];
    activosPorEstado: ActivosPorEstado[];
    equiposConMasIncidencias: EquipoConMasIncidencias[];
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
}

export type DashboardStats = DashboardSolicitante | DashboardTecnico | DashboardAdmin;

//--------------------------TIPOS DE MANTENIMIENTO----------------------------
// Añade al final de types/index.ts

export type EstadoMantenimiento = 'PROGRAMADO' | 'EN_EJECUCION' | 'FINALIZADO' | 'CANCELADO';
export type TipoMantenimiento = 'PREVENTIVO' | 'CORRECTIVO';

export interface Mantenimiento {
    id: string;
    tipo: TipoMantenimiento;
    descripcion: string;
    fecha_programada: string;
    fecha_realizada: string | null;
    estado: EstadoMantenimiento;
    observaciones: string | null;
    activo: {
        id: string;
        codigo_patrimonial: string;
        marca: string;
        modelo: string;
        estado: EstadoActivo;
    };
    tecnico: {
        id: string;
        nombre: string;
        email: string;
    };
}