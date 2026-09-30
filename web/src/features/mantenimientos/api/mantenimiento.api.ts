// web/src/features/mantenimientos/api/mantenimiento.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type { ApiResponse } from '../../../types';
// import type { EstadoActivo } from '../../inventario/api/inventario.api';

// mantenimientos es el dueño de estas entidades. Cualquier otro feature
// (inventario, dashboard) las importa desde aquí.
export type TipoMantenimiento = 'PREVENTIVO' | 'CORRECTIVO';
export type EstadoMantenimiento = 'PROGRAMADO' | 'EN_EJECUCION' | 'FINALIZADO' | 'CANCELADO';

export interface Mantenimiento {
    id: string;
    tipo: TipoMantenimiento;
    descripcion: string;
    fecha_programada: string;
    fecha_realizada: string | null;
    estado: EstadoMantenimiento;
    observaciones: string | null;

    // activo: {
    //     id: string;
    //     codigo_patrimonial: string;
    //     marca: string;
    //     modelo: string;
    //     estado: EstadoActivo;
    //     imagen_url: string | null;
    // };
    activo: {
        id: string;
        codigo_patrimonial: string;
        marca: string;
        modelo: string;
        estado: string; // proyección liviana — evita dependencia circular con inventario
        imagen_url: string | null;
    };

    tecnico: {
        id: string;
        nombre: string;
        email: string;
    };
    programado_por: {
        id: string;
        nombre: string;
        email: string;
    };
}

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
        if (!response.data.data) throw new Error(response.data.error ?? 'Mantenimiento no encontrado');
        return response.data.data;
    },

    getProximos: async (dias = 7): Promise<Mantenimiento[]> => {
        const response = await api.get<ApiResponse<Mantenimiento[]>>(
            `/mantenimientos/proximos?dias=${dias}`
        );
        return response.data.data ?? [];
    },

    create: async (data: CrearMantenimientoDTO): Promise<Mantenimiento> => {
        const response = await api.post<ApiResponse<Mantenimiento>>('/mantenimientos', data);
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al crear el mantenimiento');
        return response.data.data;
    },

    cambiarEstado: async (id: string, data: CambiarEstadoDTO): Promise<Mantenimiento> => {
        const response = await api.patch<ApiResponse<Mantenimiento>>(
            `/mantenimientos/${id}/estado`,
            data
        );
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al actualizar el estado');
        return response.data.data;
    },
};