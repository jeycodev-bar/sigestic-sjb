// web/src/features/dashboard/api/dashboard.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse, DashboardStats } from '../../../types';

export const DashboardAPI = {
    getStats: async (): Promise<DashboardStats> => {
        const response = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats');
        if (!response.data.data) throw new Error('No se recibieron estadísticas del servidor');
        return response.data.data;
    },
};