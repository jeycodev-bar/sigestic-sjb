// web/src/features/reportes/api/reportes.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import type {
    ResultadoReporteTickets,
    ResultadoReporteInventario,
    ResultadoReporteMantenimientos,
    ResultadoReporteTecnicos,
    FiltrosReporteTickets,
    FiltrosReporteInventario,
    FiltrosReporteMantenimientos,
    FiltrosReporteTecnicos,
} from '../types/reporte.types';

// Serializa un objeto de filtros a query string omitiendo valores vacíos
// Acepta unknown para evitar casts en los call sites
function construirParams(filtros: unknown): string {
    const params = new URLSearchParams();
    if (typeof filtros !== 'object' || filtros === null) return '';

    Object.entries(filtros as Record<string, unknown>).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
            params.append(k, String(v));
        }
    });
    return params.toString();
}

export const ReportesAPI = {
    getTickets: async (
        filtros: FiltrosReporteTickets
    ): Promise<ResultadoReporteTickets> => {
        const r = await api.get<ApiResponse<ResultadoReporteTickets>>(
            `/reportes/tickets?${construirParams(filtros)}`
        );
        if (!r.data.data) throw new Error('No se recibieron datos del reporte');
        return r.data.data;
    },

    getInventario: async (
        filtros: FiltrosReporteInventario
    ): Promise<ResultadoReporteInventario> => {
        const r = await api.get<ApiResponse<ResultadoReporteInventario>>(
            `/reportes/inventario?${construirParams(filtros)}`
        );
        if (!r.data.data) throw new Error('No se recibieron datos del reporte');
        return r.data.data;
    },

    getMantenimientos: async (
        filtros: FiltrosReporteMantenimientos
    ): Promise<ResultadoReporteMantenimientos> => {
        const r = await api.get<ApiResponse<ResultadoReporteMantenimientos>>(
            `/reportes/mantenimientos?${construirParams(filtros)}`
        );
        if (!r.data.data) throw new Error('No se recibieron datos del reporte');
        return r.data.data;
    },

    getTecnicos: async (
        filtros: FiltrosReporteTecnicos
    ): Promise<ResultadoReporteTecnicos> => {
        const r = await api.get<ApiResponse<ResultadoReporteTecnicos>>(
            `/reportes/tecnicos?${construirParams(filtros)}`
        );
        if (!r.data.data) throw new Error('No se recibieron datos del reporte');
        return r.data.data;
    },
};