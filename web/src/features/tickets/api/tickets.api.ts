// web/src/features/tickets/api/tickets.api.ts
import type { EstadoTicket, Prioridad, TipoAccion, ActivoEnTicket, Ticket, TicketBase, CrearTicketDTO as CreateTicketDTO, SeguimientoTicket, AdjuntoTicket, EvaluacionTicket, TicketDetalle, CierreTicket, ClasificarTicketDTO } from '@sigetic/contratos';
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type { ApiResponse } from '../../../types';

export type { EstadoTicket, Prioridad, TipoAccion, ActivoEnTicket, Ticket, TicketBase, CreateTicketDTO, SeguimientoTicket, AdjuntoTicket, EvaluacionTicket, TicketDetalle, CierreTicket };

// ── Enums propios del dominio — tickets es el dueño ───────────────────────────

// ── Proyecciones ligeras de relaciones — reflejan EXACTAMENTE lo que el
// backend selecciona (INCLUDE_TICKET_LISTA), no la entidad completa del
// dueño real. Usar Usuario/Area/CategoriaProblema/Activo completos aquí
// sería un "type lie": TypeScript prometería campos (rol, email, prioridad
// sugerida, etc.) que el payload real nunca envía en este endpoint.

// ── Entidad raíz — tickets es el dueño. Cualquier otro feature que
// necesite referenciar un Ticket importa desde aquí.

// ── DTOs y tipos de detalle ────────────────────────────────────────────────

// TicketDetalle ya no necesita Omit — el Ticket base ya usa ActivoEnTicket
// correctamente, así que TicketDetalle simplemente extiende sin overrides.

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

    clasificar: async ({ id, ...datos }: ClasificarTicketDTO & { id: string }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/clasificacion`, datos);
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },

    create: async (dataDto: CreateTicketDTO): Promise<TicketBase> => {
        const { data: response } = await api.post<ApiResponse<TicketBase>>('/tickets', dataDto);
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

    cerrarYEvaluar: async (params: { id: string; calificacion: number; comentario?: string }): Promise<CierreTicket> => {
        const { data: response } = await api.patch<ApiResponse<CierreTicket>>(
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

    vincularActivo: async (params: { ticketId: string; activoId: string | null }): Promise<Ticket> => {
        const { data: response } = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.ticketId}/activo`,
            { activo_id: params.activoId }
        );
        if (!response.success || !response.data) throw new Error(response.error ?? 'Violación de contrato: Sin data');
        return response.data;
    },
};