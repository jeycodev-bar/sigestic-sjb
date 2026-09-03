// web/src/features/dashboard/views/VistaAdministrador.tsx
import {
    Ticket, AlertTriangle, Users, Clock, CheckCircle2, XCircle,
    TrendingUp, Star, Monitor, Wrench,
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { SectionHeader } from '../components/SectionHeader';
import { GraficaCard } from '../components/GraficaCard';
import { EmptyChart } from '../components/EmptyChart';
import { GraficaTendencia } from '../components/GraficaTendencia';
import { GraficaEstado } from '../components/GraficaEstado';
import { GraficaPrioridad } from '../components/GraficaPrioridad';
import { GraficaCategorias } from '../components/GraficaCategorias';
import { GraficaActivosPorEstado } from '../components/GraficaActivosPorEstado';
import { PanelAlertas } from '../components/PanelAlertas';
import { PanelMantenimientos } from '../components/PanelMantenimientos';
import { formatearDuracion } from '../../../utils/formato.util';
import { formatearSatisfaccion } from '../../../utils/formato.util';
import type { DashboardAdmin } from '../../../types';

export const VistaAdministrador = ({ stats }: { stats: DashboardAdmin }) => (
    <div className="space-y-8">
        {stats.alertas.length > 0 && <PanelAlertas alertas={stats.alertas} />}

        <section>
            <SectionHeader titulo="Estado actual del sistema" descripcion="Contadores en tiempo real — reflejan el estado exacto en este momento" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total tickets" value={stats.totalTickets} subtitle="Todos los tickets registrados en el sistema" periodo="Total histórico" icon={Ticket} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10" />
                <StatCard title="Pendientes" value={stats.ticketsPendientes} subtitle="Sin técnico asignado — requieren atención" periodo="Ahora mismo" icon={AlertTriangle} iconColor="text-amber-600 dark:text-amber-400" iconBg="bg-amber-500/10" alerta={stats.ticketsPendientes > 5} />
                <StatCard title="Asignados" value={stats.ticketsAsignados} subtitle="Técnico designado pero aún no inició la atención" periodo="Ahora mismo" icon={Users} iconColor="text-indigo-600 dark:text-indigo-400" iconBg="bg-indigo-500/10" />
                <StatCard title="En progreso" value={stats.ticketsEnProgreso} subtitle="Técnico trabajando activamente en este momento" periodo="Ahora mismo" icon={Clock} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10" />
            </div>
        </section>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Bloqueados" value={stats.ticketsEnEspera} subtitle="En espera de insumos o respuesta del solicitante" periodo="Ahora mismo" icon={AlertTriangle} iconColor="text-orange-600 dark:text-orange-400" iconBg="bg-orange-500/10" alerta={stats.ticketsEnEspera > 3} />
            <StatCard title="Resueltos hoy" value={stats.ticketsResueltosHoy} subtitle="Marcados como resueltos desde las 00:00 de hoy" periodo="Hoy" icon={CheckCircle2} iconColor="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-500/10" />
            <StatCard
                title="Críticos activos" value={stats.ticketsCriticosActivos} subtitle="Prioridad CRÍTICA en cualquier estado activo" periodo="Ahora mismo" icon={XCircle}
                iconColor={stats.ticketsCriticosActivos > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-text-placeholder'}
                iconBg={stats.ticketsCriticosActivos > 0 ? 'bg-rose-500/10' : 'bg-surface-muted'}
                alerta={stats.ticketsCriticosActivos > 0}
            />
            <StatCard
                title="+24h sin atender" value={stats.ticketsSinAtender24h} subtitle="Pendientes sin técnico asignado por más de 24 horas" periodo="Ahora mismo" icon={Clock}
                iconColor={stats.ticketsSinAtender24h > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-text-placeholder'}
                iconBg={stats.ticketsSinAtender24h > 0 ? 'bg-rose-500/10' : 'bg-surface-muted'}
                alerta={stats.ticketsSinAtender24h > 0}
            />
        </div>

        <section>
            <SectionHeader titulo="Calidad del servicio e inventario" descripcion="Métricas de satisfacción calculadas sobre todos los tickets cerrados con evaluación" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Tiempo promedio neto" value={formatearDuracion(stats.tiempoPromedioAtencion)} subtitle="Tiempo real de trabajo — descontando períodos en espera" periodo="Total histórico" icon={TrendingUp} iconColor="text-text-muted" iconBg="bg-surface-muted" />
                <StatCard title="Satisfacción" value={formatearSatisfaccion(stats.satisfaccionPromedio)} subtitle="Promedio de calificaciones (1–5) de todos los tickets evaluados" periodo="Total histórico" icon={Star} iconColor="text-yellow-600 dark:text-yellow-400" iconBg="bg-yellow-500/10" />
                <StatCard title="Total activos" value={stats.totalActivos} subtitle="Equipos TIC registrados en el inventario" periodo="Ahora mismo" icon={Monitor} iconColor="text-blue-600 dark:text-blue-400" iconBg="bg-blue-500/10" />
                <StatCard title="En mantenimiento" value={stats.activosEnMantenimiento} subtitle={`${stats.activosOperativos} operativos — ${stats.activosEnMantenimiento} fuera de servicio`} periodo="Ahora mismo" icon={Wrench} iconColor="text-orange-600 dark:text-orange-400" iconBg="bg-orange-500/10" />
            </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GraficaCard titulo="Tendencia de tickets" descripcion="Tickets creados por mes — identifica meses con mayor carga de soporte" periodo="Últimos 6 meses" colSpan={2}>
                {stats.tendenciaMeses.length === 0 ? <EmptyChart mensaje="No hay datos de los últimos 6 meses" /> : <GraficaTendencia data={stats.tendenciaMeses} />}
            </GraficaCard>
            <GraficaCard titulo="Distribución por estado" descripcion="Proporción de tickets en cada estado del ciclo de vida — snapshot actual" periodo="Ahora mismo">
                {stats.porEstado.length === 0 ? <EmptyChart mensaje="Sin datos" /> : <GraficaEstado data={stats.porEstado} altura={220} />}
            </GraficaCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GraficaCard titulo="Tickets por prioridad" descripcion="Distribución de todos los tickets según nivel de urgencia registrado" periodo="Total histórico">
                <GraficaPrioridad data={stats.porPrioridad} />
            </GraficaCard>
            <GraficaCard titulo="Top categorías de problemas" descripcion="Las 6 categorías con más tickets — indica qué tipo de incidencias son más frecuentes" periodo="Total histórico">
                <GraficaCategorias data={stats.porCategoria} />
            </GraficaCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GraficaCard titulo="Rendimiento de técnicos" descripcion="Top 5 técnicos por tickets cerrados — incluye tiempo promedio neto de atención" periodo="Total histórico">
                {stats.rendimientoTecnicos.length === 0 ? (
                    <EmptyChart mensaje="Aún no hay tickets cerrados" />
                ) : (
                    <div className="space-y-4">
                        {stats.rendimientoTecnicos.map((t, i) => (
                            <div key={t.nombre} className="flex items-center gap-3">
                                <span className="text-xs font-bold text-text-placeholder w-4 text-right flex-shrink-0">{i + 1}</span>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm font-medium text-text-main truncate">{t.nombre}</span>
                                        <span className="text-xs text-text-muted flex-shrink-0 ml-2">{t.ticketsResueltos} cerrados</span>
                                    </div>
                                    <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-brand-primary rounded-full transition-all duration-500"
                                            style={{ width: `${(t.ticketsResueltos / (stats.rendimientoTecnicos[0]?.ticketsResueltos ?? 1)) * 100}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-text-muted mt-0.5">T. promedio neto: {formatearDuracion(t.tiempoPromedioMin)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </GraficaCard>

            <GraficaCard titulo="Equipos con más incidencias" descripcion="Top 5 equipos que han generado más tickets — candidatos a mantenimiento preventivo" periodo="Total histórico">
                {stats.equiposConMasIncidencias.length === 0 ? (
                    <EmptyChart mensaje="Ningún ticket vinculado a un equipo aún" />
                ) : (
                    <div className="space-y-3">
                        {stats.equiposConMasIncidencias.map((e, i) => (
                            <div key={e.codigoPatrimonial} className="flex items-center gap-3">
                                <span className="text-xs font-bold text-text-placeholder w-4 text-right flex-shrink-0">{i + 1}</span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-text-main truncate">{e.descripcion}</p>
                                    <p className="text-xs font-mono text-text-muted">{e.codigoPatrimonial}</p>
                                </div>
                                <span className="flex-shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400 text-xs font-bold">
                                    {e.totalTickets}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </GraficaCard>
        </div>

        <section>
            <SectionHeader titulo="Inventario TIC" descripcion="Estado actual del parque tecnológico de la municipalidad" />
            <GraficaCard titulo="Distribución del parque tecnológico" descripcion="Cantidad de equipos por estado — DE_BAJA incluye equipos formalmente dados de baja" periodo="Ahora mismo">
                <GraficaActivosPorEstado data={stats.activosPorEstado} />
            </GraficaCard>
        </section>

        {stats.proximosMantenimientos.length > 0 && (
            <PanelMantenimientos mantenimientos={stats.proximosMantenimientos} soloMios={false} />
        )}
    </div>
);