// web/src/features/tickets/api/tickets.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type { ApiResponse } from '../../../types';

// ── Enums propios del dominio — tickets es el dueño ───────────────────────────
export type EstadoTicket =
    | 'PENDIENTE' | 'ASIGNADO' | 'EN_PROGRESO'
    | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO';

export type Prioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type TipoAccion =
    | 'CREACION' | 'ASIGNACION' | 'CAMBIO_ESTADO'
    | 'COMENTARIO' | 'RESOLUCION' | 'EVALUACION';

// ── Proyecciones ligeras de relaciones — reflejan EXACTAMENTE lo que el
// backend selecciona (INCLUDE_TICKET_LISTA), no la entidad completa del
// dueño real. Usar Usuario/Area/CategoriaProblema/Activo completos aquí
// sería un "type lie": TypeScript prometería campos (rol, email, prioridad
// sugerida, etc.) que el payload real nunca envía en este endpoint.
export interface SolicitanteEnTicket {
    id: string;
    nombre: string;
    email: string;
}

export interface TecnicoEnTicket {
    id: string;
    nombre: string;
}

export interface CategoriaEnTicket {
    id: string;
    nombre: string;
}

export interface AreaEnTicket {
    id: string;
    nombre: string;
}

export interface ActivoEnTicket {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    estado: string;
    imagen_url: string | null;
    area: { nombre: string } | null;
}

// ── Entidad raíz — tickets es el dueño. Cualquier otro feature que
// necesite referenciar un Ticket importa desde aquí.
export interface Ticket {
    id: string;
    numero_ticket: string;
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    estado: EstadoTicket;
    fecha_creacion: string;
    fecha_asignacion: string | null;
    fecha_resolucion: string | null;
    solucion_aplicada: string | null;
    tiempo_atencion_min: number | null;

    solicitante_id: string;
    solicitante: SolicitanteEnTicket | null;
    tecnico_id: string | null;
    tecnico: TecnicoEnTicket | null;
    categoria_id: string;
    categoria: CategoriaEnTicket | null;
    area_id: string;
    area: AreaEnTicket | null;
    activo_id: string | null;
    activo: ActivoEnTicket | null;
}

// ── DTOs y tipos de detalle ────────────────────────────────────────────────
export interface CreateTicketDTO {
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    categoria_id: string;
    area_id: string;
    activo_id?: string;
}

export interface SeguimientoTicket {
    id: string;
    tipo_accion: string;
    comentario: string | null;
    estado_anterior: string | null;
    estado_nuevo: string | null;
    es_publico: boolean;
    fecha: string;
    usuario: {
        id: string;
        nombre: string;
        rol: string;
    };
}

export interface AdjuntoTicket {
    id: string;
    nombre_archivo: string;
    ruta: string;
    tipo_mime: string;
    tamanio_bytes: number;
    fecha_subida: string;
}

export interface EvaluacionTicket {
    id: string;
    calificacion: number;
    comentario: string | null;
    fecha: string;
}

// TicketDetalle ya no necesita Omit — el Ticket base ya usa ActivoEnTicket
// correctamente, así que TicketDetalle simplemente extiende sin overrides.
export interface TicketDetalle extends Ticket {
    seguimientos: SeguimientoTicket[];
    adjuntos: AdjuntoTicket[];
    evaluacion: EvaluacionTicket | null;
}

export interface VincularActivoResponse {
    ticket: Ticket;
    advertencia: string | null;
}

export type EstadoTicketStr = EstadoTicket; // alias de compatibilidad

export interface FiltrosTicketFrontend {
    page?: number;
    limit?: number;
    busqueda?: string;
    estado?: EstadoTicketStr | '';
    prioridad?: Prioridad;
    area_id?: string;
    tecnico_id?: string;
}

export type PaginatedTicketsResult = PaginatedResult<Ticket>;

// ── API — sin cambios respecto a lo que ya tenías ─────────────────────────
export const TicketsAPI = {
    obtenerTodos: async (
        filtros: FiltrosTicketFrontend = {}
    ): Promise<PaginatedTicketsResult> => {
        const query = buildQueryParams(filtros);
        return fetchPaginated<Ticket>(api, `/tickets?${query}`, 'tickets');
    },

    getById: async (id: string): Promise<TicketDetalle> => {
        const { data: response } = await api.get<ApiResponse<TicketDetalle>>(`/tickets/${id}`);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    create: async (dataDto: CreateTicketDTO): Promise<Ticket> => {
        const { data: response } = await api.post<ApiResponse<Ticket>>('/tickets', dataDto);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    tomarTicket: async (id: string): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/tomar`);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    asignarTecnico: async (params: { id: string; tecnico_id: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/asignar`,
            { tecnico_id: params.tecnico_id }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    iniciarTrabajo: async (id: string): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/iniciar`);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    ponerEnEspera: async (params: { id: string; motivo: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/espera`,
            { motivo: params.motivo }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    reanudar: async (id: string): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/reanudar`);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    resolverTicket: async (params: { id: string; solucion_aplicada: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/resolver`,
            { solucion_aplicada: params.solucion_aplicada }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    cerrarYEvaluar: async (params: { id: string; calificacion: number; comentario?: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/cerrar`,
            { calificacion: params.calificacion, comentario: params.comentario }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    cancelar: async (params: { id: string; motivo: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/cancelar`,
            { motivo: params.motivo }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    agregarComentario: async (params: { id: string; comentario: string; es_publico: boolean }): Promise<SeguimientoTicket> => {
        const { data: response } = await api.post<ApiResponse<SeguimientoTicket>>(
            `/tickets/${params.id}/comentarios`,
            { comentario: params.comentario, es_publico: params.es_publico }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    vincularActivo: async (params: { ticketId: string; activoId: string | null }): Promise<VincularActivoResponse> => {
        const { data: response } = await api.patch<ApiResponse<VincularActivoResponse>>(
            `/tickets/${params.ticketId}/activo`,
            { activo_id: params.activoId }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },
};