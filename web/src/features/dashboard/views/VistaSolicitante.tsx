// web/src/features/dashboard/views/VistaSolicitante.tsx
import { AlertTriangle, Clock, CheckCircle2, Ticket, Star, CheckCircle2 as CheckIcon } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { GraficaCard } from '../components/GraficaCard';
import { NotaPeriodo } from '../components/NotaPeriodo';
import { GraficaEstado } from '../components/GraficaEstado';
import { formatearSatisfaccion } from '../../../utils/formato.util';
import type { DashboardSolicitante } from '../../../types';

export const VistaSolicitante = ({ stats }: { stats: DashboardSolicitante }) => (
    <div className="space-y-6">
        <NotaPeriodo texto="Los contadores muestran el total acumulado de todos tus tickets desde que empezaste a usar el sistema." />

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
                <StatCard
                    title="Pendientes" value={stats.misPendientes} subtitle="Sin técnico asignado aún" periodo="Ahora mismo"
                    icon={AlertTriangle} iconColor="text-amber-600 dark:text-amber-400" iconBg="bg-amber-500/10"
                />
            </div>
            <div className="md:col-span-2">
                <StatCard
                    title="En progreso" value={stats.misEnProgreso} subtitle="El técnico está trabajando" periodo="Ahora mismo"
                    icon={Clock} iconColor="text-indigo-600 dark:text-indigo-400" iconBg="bg-indigo-500/10"
                />
            </div>
            <div className="md:col-span-2">
                <StatCard
                    title="Resueltos" value={stats.misResueltos} subtitle="Solución aplicada, pendiente tu confirmación" periodo="Total histórico"
                    icon={CheckCircle2} iconColor="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-500/10"
                />
            </div>
            <div className="md:col-span-3">
                <StatCard
                    title="Mis tickets" value={stats.misTickets} subtitle="Todos los que has registrado" periodo="Total histórico"
                    icon={Ticket} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10"
                />
            </div>
            <div className="md:col-span-3">
                <StatCard
                    title="Satisfacción" value={formatearSatisfaccion(stats.satisfaccionDada)} subtitle="Promedio de tus evaluaciones enviadas" periodo="Total histórico"
                    icon={Star} iconColor="text-yellow-600 dark:text-yellow-400" iconBg="bg-yellow-500/10"
                />
            </div>
        </div>

        {stats.porEstado.length > 0 && (
            <GraficaCard titulo="Distribución de mis tickets por estado" descripcion="Muestra cuántos de tus tickets están en cada estado del ciclo de vida" periodo="Total acumulado">
                <GraficaEstado data={stats.porEstado} altura={220} />
            </GraficaCard>
        )}

        {stats.misTickets === 0 && (
            <div className="bg-blue-500/5 rounded-xl border border-blue-500/20 p-8 text-center">
                <CheckIcon className="h-12 w-12 text-blue-400 mx-auto mb-3" />
                <p className="text-blue-700 dark:text-blue-400 font-medium">No tienes tickets registrados</p>
                <p className="text-sm text-blue-500 mt-1">Si necesitas soporte técnico, crea un nuevo ticket desde el menú lateral</p>
            </div>
        )}
    </div>
);