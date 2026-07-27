// web/src/features/catalogos/api/catalogos.api.ts
import { api } from '../../../config/axios';
// import type { ApiResponse, Area, CategoriaProblema, Activo } from '../../../types';
import type { ApiResponse, Area, CategoriaProblema } from '../../../types';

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

// Agrega esta interfaz junto a las otras:
export interface ActivoMio {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    usuario_asignado_id: string | null; // para smart default en TicketForm
}

export const CatalogosAPI = {
    getAreas: async (): Promise<Area[]> => {
        const response = await api.get<ApiResponse<Area[]>>('/catalogos/areas');
        return response.data.data || [];
    },

    getCategoriasProblema: async (): Promise<CategoriaProblema[]> => {
        const response = await api.get<ApiResponse<CategoriaProblema[]>>('/catalogos/categorias-problema');
        return response.data.data || [];
    },

    // Retornamos un Partial<Activo> porque el backend (select) no envía todos los campos
    // getMisActivos: async (): Promise<Partial<Activo>[]> => {
    //     const response = await api.get<ApiResponse<Partial<Activo>[]>>('/catalogos/mis-activos');
    //     return response.data.data || [];
    // },
    // Reemplaza getMisActivos en el objeto CatalogosAPI:
    getMisActivos: async (): Promise<ActivoMio[]> => {
        const response = await api.get<ApiResponse<ActivoMio[]>>(
            '/catalogos/mis-activos'
        );
        return response.data.data ?? [];
    },


    getTecnicos: async (): Promise<TecnicoSimple[]> => {
        const response = await api.get<ApiResponse<TecnicoSimple[]>>('/usuarios/tecnicos');
        return response.data.data ?? [];
    },



    // getActivosOperativos: async (): Promise<ActivoSimple[]> => {
    //     const response = await api.get<ApiResponse<ActivoSimple[]>>(
    //         '/activos?estado=OPERATIVO&limit=200'
    //     );
    //     // El endpoint de activos devuelve PaginatedResponse, no ApiResponse
    //     const data = response.data as unknown as { data: ActivoSimple[] };
    //     return data.data ?? [];
    // },

    getActivosSelector: async (): Promise<ActivoSelector[]> => {
        const response = await api.get<ApiResponse<ActivoSelector[]>>(
            '/catalogos/activos-selector'
        );
        return response.data.data ?? [];
    },
};