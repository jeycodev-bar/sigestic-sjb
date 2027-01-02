// Contrato entre la API y la web: lo que viaja por HTTP y WebSocket.
// Solo tipos (usar siempre `import type`). Las fechas viajan como texto ISO.
// La API comprueba que cumple este contrato en api/src/shared/contratos.verificacion.ts

// ── Enumeraciones ────────────────────────────────────────────────────────────
export type RolUsuario = 'ADMINISTRADOR' | 'TECNICO' | 'SOLICITANTE';
export type EstadoTicket =
    | 'PENDIENTE' | 'ASIGNADO' | 'EN_PROGRESO'
    | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO';
export type Prioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
export type TipoAccion =
    | 'CREACION' | 'ASIGNACION' | 'CAMBIO_ESTADO'
    | 'COMENTARIO' | 'RESOLUCION' | 'EVALUACION' | 'CAMBIO_PRIORIDAD' | 'ADJUNTO';
export type TipoTicket = 'INCIDENTE' | 'SOLICITUD';
export type Impacto = 'ALTO' | 'MEDIO' | 'BAJO';
export type Urgencia = 'ALTA' | 'MEDIA' | 'BAJA';
export type CanalTicket = 'WEB' | 'TELEFONO' | 'PRESENCIAL';
export type EstadoActivo = 'OPERATIVO' | 'EN_MANTENIMIENTO' | 'DE_BAJA' | 'EN_ALMACEN';
export type TipoMantenimiento = 'PREVENTIVO' | 'CORRECTIVO';
export type EstadoMantenimiento = 'PROGRAMADO' | 'EN_EJECUCION' | 'FINALIZADO' | 'CANCELADO';
export type TipoNotificacion =
    | 'CREACION_TICKET' | 'ASIGNACION_TICKET' | 'CAMBIO_ESTADO' | 'COMENTARIO_PUBLICO'
    | 'RESOLUCION_TICKET' | 'CIERRE_TICKET' | 'MANTENIMIENTO_PROXIMO'
    | 'MANTENIMIENTO_ASIGNADO' | 'MANTENIMIENTO_COMPLETADO';

// ── Tickets ──────────────────────────────────────────────────────────────────
/** Respuesta de POST /tickets: sin relaciones. */
export interface TicketBase {
    id: string;
    numero_ticket: string;
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    tipo: TipoTicket;
    impacto: Impacto | null;
    urgencia: Urgencia | null;
    canal: CanalTicket;
    registrado_por_id: string | null;
    estado: EstadoTicket;
    fecha_creacion: string;
    fecha_asignacion: string | null;
    fecha_resolucion: string | null;
    solucion_aplicada: string | null;
    tiempo_atencion_min: number | null;
    solicitante_id: string;
    tecnico_id: string | null;
    categoria_id: string;
    servicio_id: string | null;
    area_id: string;
    activo_id: string | null;
}

export interface ActivoEnTicket {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    estado: EstadoActivo;
    imagen_url: string | null;
    area: { nombre: string } | null;
}

/** Listado, detalle y transiciones. */
export interface Ticket extends TicketBase {
    solicitante: { id: string; nombre: string; email: string } | null;
    tecnico: { id: string; nombre: string } | null;
    categoria: { id: string; nombre: string } | null;
    servicio: { id: string; nombre: string } | null;
    area: { id: string; nombre: string } | null;
    activo: ActivoEnTicket | null;
}

export interface SeguimientoTicket {
    id: string;
    tipo_accion: TipoAccion;
    comentario: string | null;
    estado_anterior: EstadoTicket | null;
    estado_nuevo: EstadoTicket | null;
    es_publico: boolean;
    fecha: string;
    usuario: { id: string; nombre: string; rol: RolUsuario };
}

export interface AdjuntoTicket {
    id: string;
    nombre_archivo: string;
    tipo_mime: string;
    tamanio_bytes: number;
    fecha_subida: string;
    es_publico: boolean;
    subido_por: { id: string; nombre: string } | null;
}

export interface EvaluacionTicket {
    id: string;
    calificacion: number;
    comentario: string | null;
    fecha: string;
}

export interface TicketDetalle extends Ticket {
    seguimientos: SeguimientoTicket[];
    adjuntos: AdjuntoTicket[];
    /** Queda cupo, contando también los archivos que este usuario no ve. */
    admite_adjuntos: boolean;
    /** Vacío para el solicitante y en tickets anteriores a la activación. */
    sla: RelojSla[];
    evaluacion: EvaluacionTicket | null;
}

export interface CierreTicket {
    ticket: Ticket;
    evaluacion: EvaluacionTicket;
}

export interface CrearTicketDTO {
    titulo: string;
    descripcion: string;
    /** Por defecto INCIDENTE, que exige impacto y urgencia. */
    tipo?: TipoTicket | undefined;
    impacto?: Impacto | undefined;
    urgencia?: Urgencia | undefined;
    /** Obligatoria en incidentes; en solicitudes la define el servicio. */
    categoria_id?: string | undefined;
    /** Obligatorio en solicitudes. */
    servicio_id?: string | undefined;
    activo_id?: string | undefined;
    /** Solo personal de TIC. */
    solicitante_id?: string | undefined;
    area_id?: string | undefined;
    canal?: CanalTicket | undefined;
}

export interface ClasificarTicketDTO {
    tipo: TipoTicket;
    impacto?: Impacto | undefined;
    urgencia?: Urgencia | undefined;
    servicio_id?: string | undefined;
    motivo: string;
}

// ── Eventos WebSocket ────────────────────────────────────────────────────────
export interface PayloadNotificacion {
    id: string;
    tipo: TipoNotificacion;
    titulo: string;
    mensaje: string;
    ticketId: string | null;
    mantenimientoId: string | null;
    timestamp: string;
    leida: boolean;
}

export interface PayloadTicketActualizado {
    ticketId: string;
    numeroTicket: string;
    titulo: string;
    estado: string;
    prioridad: string;
    tecnicoId: string | null;
    solicitanteId: string;
    areaId: string;
    timestamp: string;
}

export interface PayloadMantenimientoActualizado {
    mantenimientoId: string;
    tecnicoId: string;
    estado: string;
    fechaRealizada: string | null;
    timestamp: string;
}

// ── Catálogo de servicios ────────────────────────────────────────────────────
export interface ServicioCatalogo {
    id: string;
    nombre: string;
    descripcion: string | null;
    prioridad: Prioridad;
    categoria: { id: string; nombre: string };
}

export interface ServicioAdmin extends ServicioCatalogo {
    categoria_id: string;
    categoria: { id: string; nombre: string; activo: boolean };
    activo: boolean;
    _count: { tickets: number };
}

export interface GuardarServicioDTO {
    nombre: string;
    descripcion?: string | undefined;
    categoria_id: string;
    prioridad: Prioridad;
}

// ── SLA ──────────────────────────────────────────────────────────────────────
export type MetricaSla = 'RESPUESTA' | 'RESOLUCION';
export type EstadoSla = 'EN_CURSO' | 'VENCIDO' | 'PAUSADO' | 'CUMPLIDO' | 'INCUMPLIDO' | 'ANULADO';

export interface RelojSla {
    metrica: MetricaSla;
    estado: EstadoSla;
    objetivo_min: number;
    vence_en: string | null;
    detenido_en: string | null;
}

export interface FranjaLaboral {
    dia_semana: number;
    inicio_min: number;
    fin_min: number;
}

export interface ObjetivoSla {
    tipo: TipoTicket;
    prioridad: Prioridad;
    min_respuesta: number;
    min_resolucion: number;
}

export interface ConfiguracionSla {
    franjas: FranjaLaboral[];
    feriados: { id: string; fecha: string; nombre: string }[];
    objetivos: ObjetivoSla[];
}
