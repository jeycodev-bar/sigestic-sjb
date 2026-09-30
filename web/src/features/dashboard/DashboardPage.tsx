// web/src/features/dashboard/DashboardPage.tsx
import { useDashboardStats } from './hooks/useDashboard';
import { useAuth } from '../../hooks/useAuth';
import { DashboardHeader } from './components/DashboardHeader';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { ErrorState } from '../../components/ui';
import { VistaSolicitante } from './views/VistaSolicitante';
import { VistaTecnico } from './views/VistaTecnico';
import { VistaAdministrador } from './views/VistaAdministrador';

export const DashboardPage = () => {
    const { user } = useAuth();
    const { data: stats, isLoading, isError, isFetching, dataUpdatedAt, refetchManual } = useDashboardStats();

    if (isLoading) return <DashboardSkeleton />;

    if (isError || !stats) {
        return (
            <ErrorState
                title="No se pudo cargar el dashboard"
                message="Verifica tu conexión e intenta de nuevo."
                onRetry={refetchManual}
                heightClassName="h-96"
            />
        );
    }

    // const nombre = user?.nombre?.split(' ')[0] ?? 'Usuario';
    const nombre = user?.nombre.split(' ')[0] ?? 'Usuario';

    return (
        <div className="space-y-8">
            <DashboardHeader
                nombre={nombre}
                rol={stats.rol}
                isFetching={isFetching}
                dataUpdatedAt={dataUpdatedAt}
                onRefetch={refetchManual}
            />

            {stats.rol === 'SOLICITANTE' && <VistaSolicitante stats={stats} />}
            {stats.rol === 'TECNICO' && <VistaTecnico stats={stats} />}
            {stats.rol === 'ADMINISTRADOR' && <VistaAdministrador stats={stats} />}
        </div>
    );
};