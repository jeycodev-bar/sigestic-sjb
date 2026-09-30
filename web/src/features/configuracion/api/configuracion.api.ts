// web/src/features/configuracion/api/configuracion.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import type { Prioridad } from '../../tickets/api/tickets.api';

// ── Tipos ─────────────────────────────────────────────────────────────────────

// Configuración es el dueño de estas 3 entidades — cualquier otro feature
// que las necesite (catalogos, tickets) las importa desde aquí, nunca
// las redefine.
export interface Area {
    id: string;
    nombre: string;
    codigo: string | null;
    descripcion: string | null;
    ubicacion: string | null;
    activo: boolean;
    area_padre: { id: string; nombre: string } | null;
    sub_areas: { id: string; nombre: string; activo: boolean }[];
    responsable: { id: string; nombre: string } | null;
    _count: { usuarios: number; activos: number; tickets: number };
}

export interface CategoriaActivo {
    id: string;
    nombre: string;
    descripcion: string | null;
    activo: boolean;
    _count: { activos: number };
}

export interface CategoriaProblema {
    id: string;
    nombre: string;
    descripcion: string | null;
    prioridad_sugerida: Prioridad | null;
    activo: boolean;
    _count: { tickets: number };
}

export interface CrearAreaDTO {
    nombre: string;
    codigo?: string;
    descripcion?: string;
    ubicacion?: string;
    area_padre_id?: string;
}

export interface CrearCategoriaActivoDTO {
    nombre: string;
    descripcion?: string;
}

export interface CrearCategoriaProblemaDTO {
    nombre: string;
    descripcion?: string;
    prioridad_sugerida?: Prioridad;
}

// ── API ───────────────────────────────────────────────────────────────────────

export const ConfiguracionAPI = {
    // Áreas
    getAreas: async (): Promise<Area[]> => {
        const r = await api.get<ApiResponse<Area[]>>('/configuracion/areas');
        return r.data.data ?? [];
    },

    crearArea: async (data: CrearAreaDTO): Promise<Area> => {
        const r = await api.post<ApiResponse<Area>>('/configuracion/areas', data);
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al crear el área');
        return r.data.data;
    },

    actualizarArea: async (id: string, data: Partial<CrearAreaDTO>): Promise<Area> => {
        const r = await api.patch<ApiResponse<Area>>(`/configuracion/areas/${id}`, data);
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al actualizar el área');
        return r.data.data;
    },

    cambiarEstadoArea: async (id: string, activo: boolean): Promise<Area> => {
        const r = await api.patch<ApiResponse<Area>>(
            `/configuracion/areas/${id}/estado`, { activo }
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al cambiar estado');
        return r.data.data;
    },

    // Categorías de activos
    getCategoriasActivo: async (): Promise<CategoriaActivo[]> => {
        const r = await api.get<ApiResponse<CategoriaActivo[]>>(
            '/configuracion/categorias-activo'
        );
        return r.data.data ?? [];
    },
    crearCategoriaActivo: async (data: CrearCategoriaActivoDTO): Promise<CategoriaActivo> => {
        const r = await api.post<ApiResponse<CategoriaActivo>>(
            '/configuracion/categorias-activo', data
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al crear la categoría');
        return r.data.data;
    },
    actualizarCategoriaActivo: async (
        id: string, data: Partial<CrearCategoriaActivoDTO>
    ): Promise<CategoriaActivo> => {
        const r = await api.patch<ApiResponse<CategoriaActivo>>(
            `/configuracion/categorias-activo/${id}`, data
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al actualizar');
        return r.data.data;
    },
    cambiarEstadoCategoriaActivo: async (
        id: string, activo: boolean
    ): Promise<CategoriaActivo> => {
        const r = await api.patch<ApiResponse<CategoriaActivo>>(
            `/configuracion/categorias-activo/${id}/estado`, { activo }
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al cambiar estado');
        return r.data.data;
    },

    // Categorías de problemas
    getCategoriasProblema: async (): Promise<CategoriaProblema[]> => {
        const r = await api.get<ApiResponse<CategoriaProblema[]>>(
            '/configuracion/categorias-problema'
        );
        return r.data.data ?? [];
    },
    crearCategoriaProblema: async (
        data: CrearCategoriaProblemaDTO
    ): Promise<CategoriaProblema> => {
        const r = await api.post<ApiResponse<CategoriaProblema>>(
            '/configuracion/categorias-problema', data
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al crear la categoría');
        return r.data.data;
    },
    actualizarCategoriaProblema: async (
        id: string, data: Partial<CrearCategoriaProblemaDTO>
    ): Promise<CategoriaProblema> => {
        const r = await api.patch<ApiResponse<CategoriaProblema>>(
            `/configuracion/categorias-problema/${id}`, data
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al actualizar');
        return r.data.data;
    },
    cambiarEstadoCategoriaProblema: async (
        id: string, activo: boolean
    ): Promise<CategoriaProblema> => {
        const r = await api.patch<ApiResponse<CategoriaProblema>>(
            `/configuracion/categorias-problema/${id}/estado`, { activo }
        );
        if (!r.data.data) throw new Error(r.data.error ?? 'Error al cambiar estado');
        return r.data.data;
    },
};