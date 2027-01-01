// web/src/features/usuarios/api/usuarios.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type { ApiResponse, RolUsuario } from '../../../types';

// Entidad raíz — usuarios es el dueño. AuthContext y cualquier otro
// consumidor transversal importan Usuario desde aquí, no desde types/.
export interface Usuario {
    debe_cambiar_password?: boolean;
    id: string;
    nombre: string;
    email: string;
    rol: RolUsuario;
    activo: boolean;
    area: { id: string; nombre: string } | null;
    area_id?: string | null; // presente en el payload de /auth/me (ver AuthController.getMe)
}

// UsuarioAdmin es la misma forma — se mantiene como alias por claridad
// semántica en el contexto de administración, sin duplicar campos.
export type UsuarioAdmin = Usuario;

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

export type ActualizarUsuarioDTO = Partial<CrearUsuarioDTO>;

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
    obtenerTodos: async (filtros: FiltrosUsuario = {}): Promise<PaginatedResult<UsuarioAdmin>> => {
        const query = buildQueryParams(filtros);
        return fetchPaginated<UsuarioAdmin>(api, `/usuarios?${query}`, 'usuarios');
    },

    crear: async (data: CrearUsuarioDTO): Promise<UsuarioAdmin> => {
        const response = await api.post<ApiResponse<UsuarioAdmin>>('/usuarios', data);
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al crear el usuario');
        return response.data.data;
    },

    cambiarEstado: async (id: string, activo: boolean): Promise<UsuarioAdmin> => {
        const response = await api.patch<ApiResponse<UsuarioAdmin>>(
            `/usuarios/${id}/estado`,
            { activo }
        );
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al cambiar el estado');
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
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al actualizar el usuario');
        return r.data.data;
    },
};