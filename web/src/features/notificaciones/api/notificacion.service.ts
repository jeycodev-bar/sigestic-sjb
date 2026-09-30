// web/src/features/notificaciones/api/notificacion.service.ts
import { api } from '../../../config/axios';
import type { PayloadNotificacion } from '../../../config/socketEvents';
import type { PaginationMeta } from '../../../types/index';

interface RespuestaHistorial {
    success: boolean;
    data: PayloadNotificacion[];
    meta: {
        pagination: PaginationMeta;
        noLeidas: number;
    };
}

export const notificacionService = {
    // Ahora devolvemos también la paginación para el hook que creamos antes
    obtenerHistorial: async (): Promise<{
        notificaciones: PayloadNotificacion[];
        noLeidas: number;
        pagination: PaginationMeta;
    }> => {
        const response = await api.get<RespuestaHistorial>('/notificaciones');

        return {
            // Confiamos 100% en el contrato del backend
            // notificaciones: response.data.data ?? [],
            // noLeidas: response.data.meta?.noLeidas ?? 0,
            // pagination: response.data.meta?.pagination,
            notificaciones: response.data.data,
            noLeidas: response.data.meta.noLeidas,
            pagination: response.data.meta.pagination,
        };
    },

    marcarLeida: async (id: string): Promise<void> => {
        await api.patch(`/notificaciones/${id}/leida`);
    },

    marcarTodasLeidas: async (): Promise<void> => {
        await api.patch('/notificaciones/marcar-todas');
    },
};