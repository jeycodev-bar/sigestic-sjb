// web/src/features/dashboard/hooks/useDashboard.ts
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardAPI } from '../api/dashboard.api';

export const DASHBOARD_KEY = 'dashboard-stats' as const;

export const useDashboardStats = () => {
    const queryClient = useQueryClient();

    const query = useQuery({
        queryKey: [DASHBOARD_KEY],
        queryFn: DashboardAPI.getStats,
        refetchInterval: 1000 * 60 * 2,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
        staleTime: 1000 * 60 * 2,
        placeholderData: (prev) => prev,
    });

    const refetchManual = () =>
        queryClient.invalidateQueries({ queryKey: [DASHBOARD_KEY] });

    return { ...query, refetchManual };
};