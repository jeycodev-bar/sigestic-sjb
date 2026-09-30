// web/src/features/dashboard/views/VistaSolicitante.tsx
import { AlertTriangle, Clock, CheckCircle2, Ticket, Star } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { EmptyState } from '../../../components/ui';
import { GraficaCard } from '../components/GraficaCard';
import { NotaPeriodo } from '../components/NotaPeriodo';
import { GraficaEstado } from '../components/GraficaEstado';
import { formatearSatisfaccion } from '../../../utils/formato.util';
import type { DashboardSolicitante } from '../api/dashboard.api';

export const VistaSolicitante = ({ stats }: { stats: DashboardSolicitante }) => (
    <div className="space-y-6">
        <NotaPeriodo texto="Los contadores muestran el total acumulado de todos tus tickets desde que empezaste a usar el sistema." />

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
                <StatCard title="Pendientes" value={stats.misPendientes} subtitle="Sin técnico asignado aún" periodo="Ahora mismo" icon={AlertTriangle} tone="amber" />
            </div>
            <div className="md:col-span-2">
                <StatCard title="En progreso" value={stats.misEnProgreso} subtitle="El técnico está trabajando" periodo="Ahora mismo" icon={Clock} tone="indigo" />
            </div>
            <div className="md:col-span-2">
                <StatCard title="Resueltos" value={stats.misResueltos} subtitle="Solución aplicada, pendiente tu confirmación" periodo="Total histórico" icon={CheckCircle2} tone="emerald" />
            </div>
            <div className="md:col-span-3">
                <StatCard title="Mis tickets" value={stats.misTickets} subtitle="Todos los que has registrado" periodo="Total histórico" icon={Ticket} tone="blue" />
            </div>
            <div className="md:col-span-3">
                <StatCard title="Satisfacción" value={formatearSatisfaccion(stats.satisfaccionDada)} subtitle="Promedio de tus evaluaciones enviadas" periodo="Total histórico" icon={Star} tone="yellow" />
            </div>
        </div>

        {stats.porEstado.length > 0 && (
            <GraficaCard titulo="Distribución de mis tickets por estado" descripcion="Muestra cuántos de tus tickets están en cada estado del ciclo de vida" periodo="Total acumulado">
                <GraficaEstado data={stats.porEstado} altura={220} />
            </GraficaCard>
        )}

        {stats.misTickets === 0 && (
            <EmptyState
                icon={CheckCircle2}
                title="No tienes tickets registrados"
                description="Si necesitas soporte técnico, crea un nuevo ticket desde el menú lateral"
            />
        )}
    </div>
);