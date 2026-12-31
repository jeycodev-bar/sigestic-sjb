// web/src/features/catalogos/api/catalogos.api.ts
import type { ServicioCatalogo } from '@sigetic/contratos';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import type { Area, CategoriaProblema } from '../../configuracion/api/configuracion.api';

export interface TecnicoSimple {
    id: string;
    nombre: string;
    email: string;
}

export interface ActivoSimple {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
}

export interface ActivoSelector {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    area_id: string;
    area: { nombre: string };
}

export interface ActivoMio {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    usuario_asignado_id: string | null;
}

export const CatalogosAPI = {
    getAreas: async (): Promise<Area[]> => {
        const response = await api.get<ApiResponse<Area[]>>('/catalogos/areas');
        return response.data.data ?? [];
    },

    getCategoriasProblema: async (): Promise<CategoriaProblema[]> => {
        const response = await api.get<ApiResponse<CategoriaProblema[]>>('/catalogos/categorias-problema');
        return response.data.data ?? [];
    },

    getServicios: async (): Promise<ServicioCatalogo[]> => {
        const response = await api.get<ApiResponse<ServicioCatalogo[]>>('/catalogos/servicios');
        return response.data.data ?? [];
    },

    getMisActivos: async (): Promise<ActivoMio[]> => {
        const response = await api.get<ApiResponse<ActivoMio[]>>('/catalogos/mis-activos');
        return response.data.data ?? [];
    },

    getTecnicos: async (): Promise<TecnicoSimple[]> => {
        const response = await api.get<ApiResponse<TecnicoSimple[]>>('/usuarios/tecnicos');
        return response.data.data ?? [];
    },

    getActivosSelector: async (): Promise<ActivoSelector[]> => {
        const response = await api.get<ApiResponse<ActivoSelector[]>>('/catalogos/activos-selector');
        return response.data.data ?? [];
    },
};