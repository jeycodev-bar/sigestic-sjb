// web/src/features/inventario/api/inventario.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type {
    Activo,
    ActivoDetalle,
    CategoriaActivo,
    EstadisticasInventario,
    EstadoActivo,
    ApiResponse,
} from '../../../types';

export interface FiltrosActivo {
    categoria_id?: string;
    area_id?: string;
    estado?: EstadoActivo;
    busqueda?: string;
    page?: number;
    limit?: number;
}

export interface CrearActivoDTO {
    codigo_patrimonial: string;
    nombre?: string;
    marca: string;
    modelo: string;
    numero_serie?: string;
    estado: EstadoActivo;
    fecha_adquisicion?: string;
    valor_compra?: number;
    observaciones?: string;
    categoria_id: string;
    area_id: string;
    usuario_asignado_id?: string;
}

export interface RegistrarTrasladoDTO {
    destino_area_id: string;
    motivo: string;
}

export interface UsuarioDelArea {
    id: string;
    nombre: string;
    email: string;
    rol: string;
}

//NUEVO
export interface RespuestaAsignacion {
    activo: Activo;
    advertencia: string | null;
}

export const InventarioAPI = {
    obtenerTodos: async (filtros: FiltrosActivo = {}): Promise<PaginatedResult<Activo>> => {
        const query = buildQueryParams(filtros);
        return fetchPaginated<Activo>(api, `/activos?${query}`, 'activos');
    },

    obtenerPorId: async (id: string): Promise<ActivoDetalle> => {
        const response = await api.get<{ success: boolean; data: ActivoDetalle }>(`/activos/${id}`);
        return response.data.data;
    },

    create: async (data: CrearActivoDTO): Promise<Activo> => {
        const response = await api.post<{ success: boolean; data: Activo }>('/activos', data);
        return response.data.data;
    },

    update: async (id: string, data: Partial<CrearActivoDTO>): Promise<Activo> => {
        const response = await api.patch<{ success: boolean; data: Activo }>(`/activos/${id}`, data);
        return response.data.data;
    },

    registrarTraslado: async (activoId: string, data: RegistrarTrasladoDTO) => {
        const response = await api.post(`/activos/${activoId}/traslado`, data);
        return response.data.data;
    },

    getEstadisticas: async (): Promise<EstadisticasInventario> => {
        const response = await api.get<{ success: boolean; data: EstadisticasInventario }>(
            '/activos/estadisticas'
        );
        return response.data.data;
    },

    getCategorias: async (): Promise<CategoriaActivo[]> => {
        const response = await api.get<{ success: boolean; data: CategoriaActivo[] }>(
            '/activos/categorias'
        );
        return response.data.data;
    },

    getUsuariosPorArea: async (activoId: string): Promise<UsuarioDelArea[]> => {
        const response = await api.get<ApiResponse<UsuarioDelArea[]>>(
            `/activos/${activoId}/usuarios-area`
        );
        return response.data.data ?? [];
    },

    asignarUsuario: async (
        activoId: string,
        usuarioId: string | null
        // ): Promise<Activo> => {
        //     const response = await api.patch<ApiResponse<Activo>>(
    ): Promise<RespuestaAsignacion> => {
        const response = await api.patch<ApiResponse<RespuestaAsignacion>>(
            `/activos/${activoId}/asignar`,
            { usuario_id: usuarioId }
        );
        if (!response.data.data) throw new Error('Error al asignar el usuario');
        return response.data.data;
    },

    cambiarEstado: async (
        activoId: string,
        estado: EstadoActivo,
        observaciones?: string
    ): Promise<Activo> => {
        const response = await api.patch<ApiResponse<Activo>>(
            `/activos/${activoId}/estado`,
            { estado, observaciones }
        );
        if (!response.data.data) throw new Error('Error al cambiar el estado');
        return response.data.data;
    },
};