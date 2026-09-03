// web/src/features/dashboard/views/VistaTecnico.tsx
import { Ticket, Users, Clock, AlertTriangle, CheckCircle2, TrendingUp, Bell } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { SectionHeader } from '../components/SectionHeader';
import { GraficaCard } from '../components/GraficaCard';
import { EmptyChart } from '../components/EmptyChart';
import { GraficaTendencia } from '../components/GraficaTendencia';
import { GraficaEstado } from '../components/GraficaEstado';
import { PanelAlertas } from '../components/PanelAlertas';
import { PanelMantenimientos } from '../components/PanelMantenimientos';
import { formatearDuracion } from '../../../utils/formato.util';
import type { DashboardTecnico } from '../../../types';

export const VistaTecnico = ({ stats }: { stats: DashboardTecnico }) => (
    <div className="space-y-6">
        {stats.alertas.length > 0 && <PanelAlertas alertas={stats.alertas} />}

        <section>
            <SectionHeader titulo="Mi carga de trabajo" descripcion="Tickets asignados a ti en este momento — se actualiza cada 2 minutos" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4">
                <StatCard title="Activos míos" value={stats.misTicketsActivos} subtitle="Tickets en cualquier estado activo asignados a ti" periodo="Ahora mismo" icon={Ticket} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10" />
                <StatCard title="Asignados" value={stats.ticketsAsignados} subtitle="Asignados a ti pero aún no iniciados" periodo="Ahora mismo" icon={Users} iconColor="text-indigo-600 dark:text-indigo-400" iconBg="bg-indigo-500/10" />
                <StatCard title="En progreso" value={stats.ticketsEnProgreso} subtitle="Estás trabajando activamente en ellos" periodo="Ahora mismo" icon={Clock} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10" />
                <StatCard title="Bloqueados" value={stats.ticketsEnEspera} subtitle="Esperando insumos o respuesta del solicitante" periodo="Ahora mismo" icon={AlertTriangle} iconColor="text-amber-600 dark:text-amber-400" iconBg="bg-amber-500/10" alerta={stats.ticketsEnEspera > 0} />
                <StatCard title="Cerrados hoy" value={stats.ticketsCerradosHoy} subtitle="Tickets que cerraste desde las 00:00 de hoy" periodo="Hoy" icon={CheckCircle2} iconColor="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-500/10" />
                <StatCard title="Mi t. promedio" value={formatearDuracion(stats.miTiempoPromedio)} subtitle="Tiempo neto de trabajo, descontando períodos en espera" periodo="Total histórico" icon={TrendingUp} iconColor="text-text-muted" iconBg="bg-surface-muted" />
            </div>
        </section>

        {stats.ticketsPendientesPool > 0 && (
            <div className="flex items-center gap-4 p-4 bg-blue-500/5 rounded-xl border border-blue-500/20">
                <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <Bell className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <p className="text-sm font-semibold text-blue-900 dark:text-blue-300">
                        {stats.ticketsPendientesPool} ticket(s) disponibles para tomar
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                        Tickets en estado PENDIENTE sin técnico asignado — puedes atenderlos desde la sección de Gestión de Tickets
                    </p>
                </div>
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GraficaCard titulo="Tendencia del sistema" descripcion="Número de tickets creados por mes en los últimos 6 meses — útil para anticipar carga de trabajo" periodo="Últimos 6 meses">
                {stats.tendenciaMeses.length === 0 ? <EmptyChart mensaje="Sin datos aún" /> : <GraficaTendencia data={stats.tendenciaMeses} />}
            </GraficaCard>
            <GraficaCard titulo="Estado actual del sistema" descripcion="Distribución de todos los tickets del sistema por estado — no solo los tuyos" periodo="Ahora mismo">
                {stats.porEstado.length === 0 ? <EmptyChart mensaje="Sin datos" /> : <GraficaEstado data={stats.porEstado} altura={220} />}
            </GraficaCard>
        </div>

        {stats.proximosMantenimientos.length > 0 && (
            <PanelMantenimientos mantenimientos={stats.proximosMantenimientos} soloMios={true} />
        )}
    </div>
);