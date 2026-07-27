// web/src/features/usuarios/api/usuarios.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse, PaginatedResponse, RolUsuario } from '../../../types';

export interface UsuarioAdmin {
    id: string;
    nombre: string;
    email: string;
    rol: RolUsuario;
    activo: boolean;
    area: { id: string; nombre: string } | null;
}

export interface FiltrosUsuario {
    rol?: RolUsuario;
    activo?: boolean;
    busqueda?: string;
    page?: number;
    limit?: number;
}

export interface CrearUsuarioDTO {
    nombre: string;
    email: string;
    password: string;
    rol: RolUsuario;
    area_id?: string;
}

export type ActualizarUsuarioDTO = Partial<CrearUsuarioDTO>; //Agregado xq faltaba definir ActualizarUsuarioDTO
export interface ActualizarUsuarioResponse {
    usuario: UsuarioAdmin;
    advertencia: string | null;
    activosAfectados: {
        id: string;
        codigo_patrimonial: string;
        descripcion: string;
    }[];
}

export const UsuariosAPI = {
    getAll: async (filtros: FiltrosUsuario = {}): Promise<PaginatedResponse<UsuarioAdmin>> => {
        const params = new URLSearchParams();
        Object.entries(filtros).forEach(([k, v]) => {
            if (v !== undefined && v !== '') params.append(k, String(v));
        });
        const response = await api.get<PaginatedResponse<UsuarioAdmin>>(
            `/usuarios?${params.toString()}`
        );
        return response.data;
    },

    create: async (data: CrearUsuarioDTO): Promise<UsuarioAdmin> => {
        const response = await api.post<ApiResponse<UsuarioAdmin>>('/usuarios', data);
        if (!response.data.data) throw new Error('Error al crear el usuario');
        return response.data.data;
    },

    cambiarEstado: async (id: string, activo: boolean): Promise<UsuarioAdmin> => {
        const response = await api.patch<ApiResponse<UsuarioAdmin>>(
            `/usuarios/${id}/estado`,
            { activo }
        );
        if (!response.data.data) throw new Error('Error al cambiar el estado');
        return response.data.data;
    },

    actualizar: async (
        id: string,
        data: Partial<CrearUsuarioDTO>
    ): Promise<ActualizarUsuarioResponse> => {
        const r = await api.patch<ApiResponse<ActualizarUsuarioResponse>>(
            `/usuarios/${id}`,
            data
        );
        if (!r.data.data) throw new Error('Error al actualizar el usuario');
        return r.data.data;
    },
};