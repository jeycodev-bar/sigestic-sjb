// web/src/features/mantenimientos/api/mantenimiento.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type {
    Mantenimiento,
    TipoMantenimiento,
    EstadoMantenimiento,
    ApiResponse,
} from '../../../types';

export interface FiltrosMantenimiento {
    activo_id?: string;
    tecnico_id?: string;
    tipo?: TipoMantenimiento;
    estado?: EstadoMantenimiento;
    fecha_desde?: string;
    fecha_hasta?: string;
    page?: number;
    limit?: number;
    busqueda?: string;
}

export interface CrearMantenimientoDTO {
    activo_id: string;
    tecnico_id: string;
    tipo: TipoMantenimiento;
    descripcion: string;
    fecha_programada: string;
    observaciones?: string;
}

export interface CambiarEstadoDTO {
    estado: EstadoMantenimiento;
    observaciones?: string | null;
    fecha_realizada?: string;
}

export const MantenimientoAPI = {
    getAll: async (filtros: FiltrosMantenimiento = {}): Promise<PaginatedResult<Mantenimiento>> => {
        const query = buildQueryParams(filtros);
        return fetchPaginated<Mantenimiento>(api, `/mantenimientos?${query}`, 'mantenimientos');
    },

    getById: async (id: string): Promise<Mantenimiento> => {
        const response = await api.get<ApiResponse<Mantenimiento>>(`/mantenimientos/${id}`);
        if (!response.data.data) throw new Error('Mantenimiento no encontrado');
        return response.data.data;
    },

    getProximos: async (dias: number = 7): Promise<Mantenimiento[]> => {
        const response = await api.get<ApiResponse<Mantenimiento[]>>(
            `/mantenimientos/proximos?dias=${dias}`
        );
        return response.data.data ?? [];
    },

    create: async (data: CrearMantenimientoDTO): Promise<Mantenimiento> => {
        const response = await api.post<ApiResponse<Mantenimiento>>('/mantenimientos', data);
        if (!response.data.data) throw new Error('Error al crear el mantenimiento');
        return response.data.data;
    },

    cambiarEstado: async (id: string, data: CambiarEstadoDTO): Promise<Mantenimiento> => {
        const response = await api.patch<ApiResponse<Mantenimiento>>(
            `/mantenimientos/${id}/estado`,
            data
        );
        if (!response.data.data) throw new Error('Error al actualizar el estado');
        return response.data.data;
    },
};