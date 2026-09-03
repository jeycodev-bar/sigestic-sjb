// // web/src/features/dashboard/DashboardPage.tsx
// import {
//     Ticket, Clock, CheckCircle2, Star, Monitor,
//     Wrench, AlertTriangle, Loader2, AlertCircle,
//     Users, Bell, Calendar, XCircle,
//     Info, TrendingUp, RefreshCw, Wifi,
// } from 'lucide-react';
// import {
//     BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
//     ResponsiveContainer, PieChart, Pie, Cell, Legend,
//     LineChart, Line,
// } from 'recharts';
// import { useDashboardStats } from './hooks/useDashboard';
// import { StatCard } from './components/StatCard';
// import { useAuth } from '../../hooks/useAuth';
// import type {
//     DashboardSolicitante,
//     DashboardTecnico,
//     DashboardAdmin,
//     AlertaOperativa,
//     MantenimientoProximo,
//     TicketsPorEstado,
//     TicketsPorMes,
// } from '../../types';

// import { formatearDuracion, formatearFechaCorta, formatearHora } from '../../utils/formato.util';

// // ── Paletas ───────────────────────────────────────────────────────────────────
// const COLORES_ESTADO: Record<string, string> = {
//     PENDIENTE: '#94a3b8',
//     ASIGNADO: '#60a5fa',
//     EN_PROGRESO: '#3b82f6',
//     EN_ESPERA: '#f59e0b',
//     RESUELTO: '#22c55e',
//     CERRADO: '#64748b',
//     CANCELADO: '#ef4444',
// };

// const ETIQUETA_ESTADO: Record<string, string> = {
//     PENDIENTE: 'Pendiente',
//     ASIGNADO: 'Asignado',
//     EN_PROGRESO: 'En progreso',
//     EN_ESPERA: 'En espera',
//     RESUELTO: 'Resuelto',
//     CERRADO: 'Cerrado',
//     CANCELADO: 'Cancelado',
// };

// const COLORES_PRIORIDAD: Record<string, string> = {
//     BAJA: '#22c55e',
//     MEDIA: '#f59e0b',
//     ALTA: '#f97316',
//     CRITICA: '#ef4444',
// };

// const COLORES_ACTIVO: Record<string, string> = {
//     OPERATIVO: '#22c55e',
//     EN_MANTENIMIENTO: '#f59e0b',
//     EN_ALMACEN: '#94a3b8',
//     DE_BAJA: '#ef4444',
// };

// const ETIQUETA_ACTIVO: Record<string, string> = {
//     OPERATIVO: 'Operativo',
//     EN_MANTENIMIENTO: 'En mantenimiento',
//     EN_ALMACEN: 'En almacén',
//     DE_BAJA: 'De baja',
// };

// const PALETA_GENERICA = [
//     '#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b',
//     '#10b981', '#f97316', '#6366f1',
// ];

// // ── Helpers ───────────────────────────────────────────────────────────────────
// // const formatearMinutos = (min: number | null | undefined): string => {
// //     if (min === null || min === undefined) return '—';
// //     if (min < 60) return `${min} min`;
// //     const h = Math.floor(min / 60);
// //     const m = min % 60;
// //     return m > 0 ? `${h}h ${m}m` : `${h}h`;
// // };

// const formatearSatisfaccion = (val: number | null): string =>
//     val === null ? '—' : `${val.toFixed(1)} / 5`;

// // const formatearFechaCorta = (iso: string): string =>
// //     new Date(iso).toLocaleDateString('es-PE', {
// //         day: '2-digit', month: 'short', year: 'numeric',
// //     });

// // const formatearHora = (fecha: Date): string =>
// //     fecha.toLocaleTimeString('es-PE', {
// //         hour: '2-digit', minute: '2-digit', second: '2-digit',
// //     });

// // ── Componente principal ──────────────────────────────────────────────────────
// export const DashboardPage = () => {
//     const { user } = useAuth();
//     const {
//         data: stats,
//         isLoading,
//         isError,
//         isFetching,
//         dataUpdatedAt,
//         refetchManual,
//     } = useDashboardStats();

//     if (isLoading) {
//         return (
//             <div className="flex justify-center items-center h-96">
//                 <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
//             </div>
//         );
//     }

//     if (isError || !stats) {
//         return (
//             <div className="flex flex-col items-center justify-center h-96 gap-3 text-red-500">
//                 <AlertCircle className="h-12 w-12" />
//                 <p className="font-medium">No se pudo cargar el dashboard</p>
//                 <p className="text-sm text-gray-400">Verifica tu conexión e intenta de nuevo</p>
//                 <button
//                     onClick={refetchManual}
//                     className="mt-2 flex items-center gap-2 px-4 py-2 text-sm text-blue-600 border border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
//                 >
//                     <RefreshCw className="h-4 w-4" />
//                     Reintentar
//                 </button>
//             </div>
//         );
//     }

//     const nombre = user?.nombre?.split(' ')[0] ?? 'Usuario';

//     return (
//         <div className="space-y-8">

//             {/* Encabezado con contexto temporal y refresh */}
//             <div className="flex items-start justify-between gap-4 flex-wrap">
//                 <div>
//                     <h1 className="text-2xl font-bold text-gray-900">
//                         Bienvenido, {nombre}
//                     </h1>
//                     <p className="text-sm text-gray-500 mt-0.5">
//                         {stats.rol === 'SOLICITANTE' && 'Resumen de todas tus incidencias registradas'}
//                         {stats.rol === 'TECNICO' && 'Tu estado de trabajo en tiempo real'}
//                         {stats.rol === 'ADMINISTRADOR' && 'Panel de control — estado actual del sistema'}
//                     </p>
//                 </div>

//                 {/* Indicador de sincronización */}
//                 <div className="flex items-center gap-3">
//                     <div className="flex items-center gap-1.5 text-xs text-gray-400">
//                         {isFetching ? (
//                             <>
//                                 <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-500" />
//                                 <span className="text-blue-500">Actualizando...</span>
//                             </>
//                         ) : (
//                             <>
//                                 <Wifi className="h-3.5 w-3.5 text-green-500" />
//                                 <span>
//                                     Actualizado a las{' '}
//                                     {dataUpdatedAt
//                                         ? formatearHora(new Date(dataUpdatedAt))
//                                         : '—'}
//                                 </span>
//                             </>
//                         )}
//                     </div>
//                     <button
//                         onClick={refetchManual}
//                         disabled={isFetching}
//                         title="Actualizar ahora"
//                         className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
//                     >
//                         <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
//                         Actualizar
//                     </button>
//                 </div>
//             </div>

//             {/* Vista según rol */}
//             {stats.rol === 'SOLICITANTE' && <VistaSolicitante stats={stats} />}
//             {stats.rol === 'TECNICO' && <VistaTecnico stats={stats} />}
//             {stats.rol === 'ADMINISTRADOR' && <VistaAdministrador stats={stats} />}
//         </div>
//     );
// };

// // ── Vista: Solicitante ────────────────────────────────────────────────────────
// const VistaSolicitante = ({ stats }: { stats: DashboardSolicitante }) => (
//     <div className="space-y-6">

//         {/* Explicación del período */}
//         <NotaPeriodo
//             texto="Los contadores muestran el total acumulado de todos tus tickets desde que empezaste a usar el sistema."
//         />

//         <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
//             {/* Fila 1: 3 cards (ocupan 2 columnas cada uno de las 6) */}
//             <div className="md:col-span-2">
//                 <StatCard
//                     title="Pendientes"
//                     value={stats.misPendientes}
//                     subtitle="Sin técnico asignado aún"
//                     periodo="Ahora mismo"
//                     icon={AlertTriangle}
//                     iconColor="text-amber-600"
//                     iconBg="bg-amber-100"
//                 />
//             </div>
//             <div className="md:col-span-2">
//                 <StatCard
//                     title="En progreso"
//                     value={stats.misEnProgreso}
//                     subtitle="El técnico está trabajando"
//                     periodo="Ahora mismo"
//                     icon={Clock}
//                     iconColor="text-indigo-600"
//                     iconBg="bg-indigo-100"
//                 />
//             </div>
//             <div className="md:col-span-2">
//                 <StatCard
//                     title="Resueltos"
//                     value={stats.misResueltos}
//                     subtitle="Solución aplicada, pendiente tu confirmación"
//                     periodo="Total histórico"
//                     icon={CheckCircle2}
//                     iconColor="text-green-600"
//                     iconBg="bg-green-100"
//                 />
//             </div>

//             {/* Fila 2: 2 cards (ocupan 3 columnas cada uno de las 6) */}
//             <div className="md:col-span-3">
//                 <StatCard
//                     title="Mis tickets"
//                     value={stats.misTickets}
//                     subtitle="Todos los que has registrado"
//                     periodo="Total histórico"
//                     icon={Ticket}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//             </div>
//             <div className="md:col-span-3">
//                 <StatCard
//                     title="Satisfacción"
//                     value={formatearSatisfaccion(stats.satisfaccionDada)}
//                     subtitle="Promedio de tus evaluaciones enviadas"
//                     periodo="Total histórico"
//                     icon={Star}
//                     iconColor="text-yellow-600"
//                     iconBg="bg-yellow-100"
//                 />
//             </div>
//         </div>

//         {stats.porEstado.length > 0 && (
//             <GraficaCard
//                 titulo="Distribución de mis tickets por estado"
//                 descripcion="Muestra cuántos de tus tickets están en cada estado del ciclo de vida"
//                 periodo="Total acumulado"
//             >
//                 <GraficaEstado data={stats.porEstado} altura={220} />
//             </GraficaCard>
//         )}

//         {stats.misTickets === 0 && (
//             <div className="bg-blue-50 rounded-xl border border-blue-100 p-8 text-center">
//                 <CheckCircle2 className="h-12 w-12 text-blue-400 mx-auto mb-3" />
//                 <p className="text-blue-700 font-medium">No tienes tickets registrados</p>
//                 <p className="text-sm text-blue-500 mt-1">
//                     Si necesitas soporte técnico, crea un nuevo ticket desde el menú lateral
//                 </p>
//             </div>
//         )}
//     </div>
// );

// // ── Vista: Técnico ────────────────────────────────────────────────────────────
// const VistaTecnico = ({ stats }: { stats: DashboardTecnico }) => (
//     <div className="space-y-6">

//         {/* Alertas */}
//         {stats.alertas.length > 0 && <PanelAlertas alertas={stats.alertas} />}

//         {/* KPIs de carga personal */}
//         <section>
//             <SectionHeader
//                 titulo="Mi carga de trabajo"
//                 descripcion="Tickets asignados a ti en este momento — se actualiza cada 2 minutos"
//             />
//             <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4">
//                 <StatCard
//                     title="Activos míos"
//                     value={stats.misTicketsActivos}
//                     subtitle="Tickets en cualquier estado activo asignados a ti"
//                     periodo="Ahora mismo"
//                     icon={Ticket}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//                 <StatCard
//                     title="Asignados"
//                     value={stats.ticketsAsignados}
//                     subtitle="Asignados a ti pero aún no iniciados"
//                     periodo="Ahora mismo"
//                     icon={Users}
//                     iconColor="text-indigo-600"
//                     iconBg="bg-indigo-100"
//                 />
//                 <StatCard
//                     title="En progreso"
//                     value={stats.ticketsEnProgreso}
//                     subtitle="Estás trabajando activamente en ellos"
//                     periodo="Ahora mismo"
//                     icon={Clock}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//                 <StatCard
//                     title="Bloqueados"
//                     value={stats.ticketsEnEspera}
//                     subtitle="Esperando insumos o respuesta del solicitante"
//                     periodo="Ahora mismo"
//                     icon={AlertTriangle}
//                     iconColor="text-amber-600"
//                     iconBg="bg-amber-100"
//                     alerta={stats.ticketsEnEspera > 0}
//                 />
//                 <StatCard
//                     title="Cerrados hoy"
//                     value={stats.ticketsCerradosHoy}
//                     subtitle="Tickets que cerraste desde las 00:00 de hoy"
//                     periodo="Hoy"
//                     icon={CheckCircle2}
//                     iconColor="text-green-600"
//                     iconBg="bg-green-100"
//                 />
//                 <StatCard
//                     title="Mi t. promedio"
//                     value={formatearDuracion(stats.miTiempoPromedio)}
//                     subtitle="Tiempo neto de trabajo, descontando períodos en espera"
//                     periodo="Total histórico"
//                     icon={TrendingUp}
//                     iconColor="text-slate-600"
//                     iconBg="bg-slate-100"
//                 />
//             </div>
//         </section>

//         {/* Pool disponible */}
//         {stats.ticketsPendientesPool > 0 && (
//             <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
//                 <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
//                     <Bell className="h-5 w-5 text-blue-600" />
//                 </div>
//                 <div>
//                     <p className="text-sm font-semibold text-blue-900">
//                         {stats.ticketsPendientesPool} ticket(s) disponibles para tomar
//                     </p>
//                     <p className="text-xs text-blue-600 mt-0.5">
//                         Tickets en estado PENDIENTE sin técnico asignado — puedes
//                         atenderlos desde la sección de Gestión de Tickets
//                     </p>
//                 </div>
//             </div>
//         )}

//         {/* Gráficas */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             <GraficaCard
//                 titulo="Tendencia del sistema"
//                 descripcion="Número de tickets creados por mes en los últimos 6 meses — útil para anticipar carga de trabajo"
//                 periodo="Últimos 6 meses"
//             >
//                 {stats.tendenciaMeses.length === 0
//                     ? <EmptyChart mensaje="Sin datos aún" />
//                     : <GraficaTendencia data={stats.tendenciaMeses} />
//                 }
//             </GraficaCard>

//             <GraficaCard
//                 titulo="Estado actual del sistema"
//                 descripcion="Distribución de todos los tickets del sistema por estado — no solo los tuyos"
//                 periodo="Ahora mismo"
//             >
//                 {stats.porEstado.length === 0
//                     ? <EmptyChart mensaje="Sin datos" />
//                     : <GraficaEstado data={stats.porEstado} altura={220} />
//                 }
//             </GraficaCard>
//         </div>

//         {/* Próximos mantenimientos */}
//         {stats.proximosMantenimientos.length > 0 && (
//             <PanelMantenimientos
//                 mantenimientos={stats.proximosMantenimientos}
//                 soloMios={true}
//             />
//         )}
//     </div>
// );

// // ── Vista: Administrador ──────────────────────────────────────────────────────
// const VistaAdministrador = ({ stats }: { stats: DashboardAdmin }) => (
//     <div className="space-y-8">

//         {/* Alertas siempre primero */}
//         {stats.alertas.length > 0 && <PanelAlertas alertas={stats.alertas} />}

//         {/* KPIs del sistema — estado actual */}
//         <section>
//             <SectionHeader
//                 titulo="Estado actual del sistema"
//                 descripcion="Contadores en tiempo real — reflejan el estado exacto en este momento"
//             />
//             <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
//                 <StatCard
//                     title="Total tickets"
//                     value={stats.totalTickets}
//                     subtitle="Todos los tickets registrados en el sistema"
//                     periodo="Total histórico"
//                     icon={Ticket}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//                 <StatCard
//                     title="Pendientes"
//                     value={stats.ticketsPendientes}
//                     subtitle="Sin técnico asignado — requieren atención"
//                     periodo="Ahora mismo"
//                     icon={AlertTriangle}
//                     iconColor="text-amber-600"
//                     iconBg="bg-amber-100"
//                     alerta={stats.ticketsPendientes > 5}
//                 />
//                 <StatCard
//                     title="Asignados"
//                     value={stats.ticketsAsignados}
//                     subtitle="Técnico designado pero aún no inició la atención"
//                     periodo="Ahora mismo"
//                     icon={Users}
//                     iconColor="text-indigo-600"
//                     iconBg="bg-indigo-100"
//                 />
//                 <StatCard
//                     title="En progreso"
//                     value={stats.ticketsEnProgreso}
//                     subtitle="Técnico trabajando activamente en este momento"
//                     periodo="Ahora mismo"
//                     icon={Clock}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//             </div>
//         </section>

//         <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
//             <StatCard
//                 title="Bloqueados"
//                 value={stats.ticketsEnEspera}
//                 subtitle="En espera de insumos o respuesta del solicitante"
//                 periodo="Ahora mismo"
//                 icon={AlertTriangle}
//                 iconColor="text-orange-600"
//                 iconBg="bg-orange-100"
//                 alerta={stats.ticketsEnEspera > 3}
//             />
//             <StatCard
//                 title="Resueltos hoy"
//                 value={stats.ticketsResueltosHoy}
//                 subtitle="Marcados como resueltos desde las 00:00 de hoy"
//                 periodo="Hoy"
//                 icon={CheckCircle2}
//                 iconColor="text-green-600"
//                 iconBg="bg-green-100"
//             />
//             <StatCard
//                 title="Críticos activos"
//                 value={stats.ticketsCriticosActivos}
//                 subtitle="Prioridad CRÍTICA en cualquier estado activo"
//                 periodo="Ahora mismo"
//                 icon={XCircle}
//                 iconColor={stats.ticketsCriticosActivos > 0 ? 'text-red-600' : 'text-gray-400'}
//                 iconBg={stats.ticketsCriticosActivos > 0 ? 'bg-red-100' : 'bg-gray-100'}
//                 alerta={stats.ticketsCriticosActivos > 0}
//             />
//             <StatCard
//                 title="+24h sin atender"
//                 value={stats.ticketsSinAtender24h}
//                 subtitle="Pendientes sin técnico asignado por más de 24 horas"
//                 periodo="Ahora mismo"
//                 icon={Clock}
//                 iconColor={stats.ticketsSinAtender24h > 0 ? 'text-red-600' : 'text-gray-400'}
//                 iconBg={stats.ticketsSinAtender24h > 0 ? 'bg-red-100' : 'bg-gray-100'}
//                 alerta={stats.ticketsSinAtender24h > 0}
//             />
//         </div>

//         {/* KPIs de calidad e inventario */}
//         <section>
//             <SectionHeader
//                 titulo="Calidad del servicio e inventario"
//                 descripcion="Métricas de satisfacción calculadas sobre todos los tickets cerrados con evaluación"
//             />
//             <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
//                 <StatCard
//                     title="Tiempo promedio neto"
//                     value={formatearDuracion(stats.tiempoPromedioAtencion)}
//                     subtitle="Tiempo real de trabajo — descontando períodos en espera"
//                     periodo="Total histórico"
//                     icon={TrendingUp}
//                     iconColor="text-slate-600"
//                     iconBg="bg-slate-100"
//                 />
//                 <StatCard
//                     title="Satisfacción"
//                     value={formatearSatisfaccion(stats.satisfaccionPromedio)}
//                     subtitle="Promedio de calificaciones (1–5) de todos los tickets evaluados"
//                     periodo="Total histórico"
//                     icon={Star}
//                     iconColor="text-yellow-600"
//                     iconBg="bg-yellow-100"
//                 />
//                 <StatCard
//                     title="Total activos"
//                     value={stats.totalActivos}
//                     subtitle="Equipos TIC registrados en el inventario"
//                     periodo="Ahora mismo"
//                     icon={Monitor}
//                     iconColor="text-blue-600"
//                     iconBg="bg-blue-100"
//                 />
//                 <StatCard
//                     title="En mantenimiento"
//                     value={stats.activosEnMantenimiento}
//                     subtitle={`${stats.activosOperativos} operativos — ${stats.activosEnMantenimiento} fuera de servicio`}
//                     periodo="Ahora mismo"
//                     icon={Wrench}
//                     iconColor="text-orange-600"
//                     iconBg="bg-orange-100"
//                 />
//             </div>
//         </section>

//         {/* Gráficas fila 1: Tendencia + Estado */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             <GraficaCard
//                 titulo="Tendencia de tickets"
//                 descripcion="Tickets creados por mes — identifica meses con mayor carga de soporte"
//                 periodo="Últimos 6 meses"
//                 colSpan={2}
//             >
//                 {stats.tendenciaMeses.length === 0
//                     ? <EmptyChart mensaje="No hay datos de los últimos 6 meses" />
//                     : <GraficaTendencia data={stats.tendenciaMeses} />
//                 }
//             </GraficaCard>

//             <GraficaCard
//                 titulo="Distribución por estado"
//                 descripcion="Proporción de tickets en cada estado del ciclo de vida — snapshot actual"
//                 periodo="Ahora mismo"
//             >
//                 {stats.porEstado.length === 0
//                     ? <EmptyChart mensaje="Sin datos" />
//                     : <GraficaEstado data={stats.porEstado} altura={220} />
//                 }
//             </GraficaCard>
//         </div>

//         {/* Gráficas fila 2: Prioridad + Categorías */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             <GraficaCard
//                 titulo="Tickets por prioridad"
//                 descripcion="Distribución de todos los tickets según nivel de urgencia registrado"
//                 periodo="Total histórico"
//             >
//                 {stats.porPrioridad.length === 0 ? <EmptyChart mensaje="Sin datos" /> : (
//                     <ResponsiveContainer width="100%" height={200}>
//                         <BarChart data={stats.porPrioridad} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
//                             <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
//                             <XAxis dataKey="prioridad" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
//                             <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
//                             <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 13 }} cursor={{ fill: '#f8fafc' }} formatter={(v) => [v ?? 0, 'tickets']} />
//                             <Bar dataKey="cantidad" radius={[4, 4, 0, 0]}>
//                                 {stats.porPrioridad.map((e) => (
//                                     <Cell key={e.prioridad} fill={COLORES_PRIORIDAD[e.prioridad] ?? '#94a3b8'} />
//                                 ))}
//                             </Bar>
//                         </BarChart>
//                     </ResponsiveContainer>
//                 )}
//             </GraficaCard>

//             <GraficaCard
//                 titulo="Top categorías de problemas"
//                 descripcion="Las 6 categorías con más tickets — indica qué tipo de incidencias son más frecuentes"
//                 periodo="Total histórico"
//             >
//                 {stats.porCategoria.length === 0 ? <EmptyChart mensaje="Sin datos" /> : (
//                     <ResponsiveContainer width="100%" height={200}>
//                         <BarChart data={stats.porCategoria} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
//                             <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
//                             <XAxis type="number" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
//                             <YAxis type="category" dataKey="categoria" width={120} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
//                             <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 13 }} cursor={{ fill: '#f8fafc' }} formatter={(v) => [v ?? 0, 'tickets']} />
//                             <Bar dataKey="cantidad" radius={[0, 4, 4, 0]}>
//                                 {stats.porCategoria.map((_, i) => (
//                                     <Cell key={i} fill={PALETA_GENERICA[i % PALETA_GENERICA.length] ?? '#3b82f6'} />
//                                 ))}
//                             </Bar>
//                         </BarChart>
//                     </ResponsiveContainer>
//                 )}
//             </GraficaCard>
//         </div>

//         {/* Rendimiento técnicos + Equipos */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             <GraficaCard
//                 titulo="Rendimiento de técnicos"
//                 descripcion="Top 5 técnicos por tickets cerrados — incluye tiempo promedio neto de atención"
//                 periodo="Total histórico"
//             >
//                 {stats.rendimientoTecnicos.length === 0 ? (
//                     <EmptyChart mensaje="Aún no hay tickets cerrados" />
//                 ) : (
//                     <div className="space-y-4">
//                         {stats.rendimientoTecnicos.map((t, i) => (
//                             <div key={t.nombre} className="flex items-center gap-3">
//                                 <span className="text-xs font-bold text-gray-400 w-4 text-right flex-shrink-0">
//                                     {i + 1}
//                                 </span>
//                                 <div className="flex-1 min-w-0">
//                                     <div className="flex justify-between items-center mb-1">
//                                         <span className="text-sm font-medium text-gray-900 truncate">
//                                             {t.nombre}
//                                         </span>
//                                         <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
//                                             {t.ticketsResueltos} cerrados
//                                         </span>
//                                     </div>
//                                     <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
//                                         <div
//                                             className="h-full bg-indigo-500 rounded-full transition-all duration-500"
//                                             style={{
//                                                 width: `${(t.ticketsResueltos /
//                                                     (stats.rendimientoTecnicos[0]?.ticketsResueltos ?? 1)) * 100}%`,
//                                             }}
//                                         />
//                                     </div>
//                                     <p className="text-xs text-gray-400 mt-0.5">
//                                         T. promedio neto: {formatearDuracion(t.tiempoPromedioMin)}
//                                     </p>
//                                 </div>
//                             </div>
//                         ))}
//                     </div>
//                 )}
//             </GraficaCard>

//             <GraficaCard
//                 titulo="Equipos con más incidencias"
//                 descripcion="Top 5 equipos que han generado más tickets — candidatos a mantenimiento preventivo"
//                 periodo="Total histórico"
//             >
//                 {stats.equiposConMasIncidencias.length === 0 ? (
//                     <EmptyChart mensaje="Ningún ticket vinculado a un equipo aún" />
//                 ) : (
//                     <div className="space-y-3">
//                         {stats.equiposConMasIncidencias.map((e, i) => (
//                             <div key={e.codigoPatrimonial} className="flex items-center gap-3">
//                                 <span className="text-xs font-bold text-gray-400 w-4 text-right flex-shrink-0">
//                                     {i + 1}
//                                 </span>
//                                 <div className="flex-1 min-w-0">
//                                     <p className="text-sm font-medium text-gray-900 truncate">
//                                         {e.descripcion}
//                                     </p>
//                                     <p className="text-xs font-mono text-gray-400">
//                                         {e.codigoPatrimonial}
//                                     </p>
//                                 </div>
//                                 <span className="flex-shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
//                                     {e.totalTickets}
//                                 </span>
//                             </div>
//                         ))}
//                     </div>
//                 )}
//             </GraficaCard>
//         </div>

//         {/* Inventario */}
//         <section>
//             <SectionHeader
//                 titulo="Inventario TIC"
//                 descripcion="Estado actual del parque tecnológico de la municipalidad"
//             />
//             <GraficaCard
//                 titulo="Distribución del parque tecnológico"
//                 descripcion="Cantidad de equipos por estado — DE_BAJA incluye equipos formalmente dados de baja"
//                 periodo="Ahora mismo"
//             >
//                 {stats.activosPorEstado.length === 0 ? (
//                     <EmptyChart mensaje="No hay activos registrados" />
//                 ) : (
//                     <ResponsiveContainer width="100%" height={200}>
//                         <BarChart data={stats.activosPorEstado.map((e) => ({
//                             ...e,
//                             // Mostramos etiquetas legibles en el eje X
//                             estadoLabel: ETIQUETA_ACTIVO[e.estado] ?? e.estado,
//                         }))} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
//                             <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
//                             <XAxis dataKey="estadoLabel" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
//                             <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
//                             <Tooltip
//                                 contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 13 }}
//                                 cursor={{ fill: '#f8fafc' }}
//                                 formatter={(v) => [v ?? 0, 'equipos']}
//                             />
//                             <Bar dataKey="cantidad" radius={[4, 4, 0, 0]}>
//                                 {stats.activosPorEstado.map((e) => (
//                                     <Cell key={e.estado} fill={COLORES_ACTIVO[e.estado] ?? '#94a3b8'} />
//                                 ))}
//                             </Bar>
//                         </BarChart>
//                     </ResponsiveContainer>
//                 )}
//             </GraficaCard>
//         </section>

//         {/* Próximos mantenimientos */}
//         {stats.proximosMantenimientos.length > 0 && (
//             <PanelMantenimientos mantenimientos={stats.proximosMantenimientos} soloMios={false} />
//         )}
//     </div>
// );

// // ── Subcomponentes de estructura ──────────────────────────────────────────────

// // Encabezado de sección con descripción — elimina la ambigüedad de qué mide cada grupo
// interface SectionHeaderProps {
//     titulo: string;
//     descripcion: string;
// }

// const SectionHeader = ({ titulo, descripcion }: SectionHeaderProps) => (
//     <div className="mb-3">
//         <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
//             {titulo}
//         </h2>
//         <p className="text-xs text-gray-400 mt-0.5">{descripcion}</p>
//     </div>
// );

// // Contenedor de gráfica con título, descripción y etiqueta de período
// interface GraficaCardProps {
//     titulo: string;
//     descripcion: string;
//     periodo: string;
//     children: React.ReactNode;
//     colSpan?: number;
// }

// const GraficaCard = ({
//     titulo,
//     descripcion,
//     periodo,
//     children,
// }: GraficaCardProps) => (
//     <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
//         <div className="flex items-start justify-between gap-2 mb-1">
//             <h3 className="text-sm font-semibold text-gray-900">{titulo}</h3>
//             <span className="flex-shrink-0 text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
//                 {periodo}
//             </span>
//         </div>
//         <p className="text-xs text-gray-400 mb-4">{descripcion}</p>
//         {children}
//     </div>
// );

// // Nota de contexto para el solicitante
// const NotaPeriodo = ({ texto }: { texto: string }) => (
//     <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
//         <Info className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
//         <p className="text-xs text-blue-700">{texto}</p>
//     </div>
// );

// // ── Gráficas reutilizables ────────────────────────────────────────────────────

// const EmptyChart = ({ mensaje }: { mensaje: string }) => (
//     <div className="flex items-center justify-center h-40 text-sm text-gray-400">
//         {mensaje}
//     </div>
// );

// const GraficaTendencia = ({ data }: { data: TicketsPorMes[] }) => (
//     <ResponsiveContainer width="100%" height={220}>
//         <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
//             <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
//             <XAxis
//                 dataKey="mes"
//                 tick={{ fontSize: 12, fill: '#94a3b8' }}
//                 axisLine={false}
//                 tickLine={false}
//             />
//             <YAxis
//                 tick={{ fontSize: 12, fill: '#94a3b8' }}
//                 axisLine={false}
//                 tickLine={false}
//                 allowDecimals={false}
//             />
//             <Tooltip
//                 contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 13 }}
//                 formatter={(v) => [v ?? 0, 'tickets creados']}
//                 labelFormatter={(label) => `Mes: ${label}`}
//             />
//             <Line
//                 type="monotone"
//                 dataKey="cantidad"
//                 stroke="#3b82f6"
//                 strokeWidth={2.5}
//                 dot={{ r: 4, fill: '#3b82f6' }}
//                 activeDot={{ r: 6 }}
//             />
//         </LineChart>
//     </ResponsiveContainer>
// );

// const GraficaEstado = ({
//     data,
//     altura,
// }: { data: TicketsPorEstado[]; altura: number }) => (
//     <ResponsiveContainer width="100%" height={altura}>
//         <PieChart>
//             <Pie
//                 data={data}
//                 dataKey="cantidad"
//                 nameKey="estado"
//                 cx="50%"
//                 cy="50%"
//                 innerRadius={50}
//                 outerRadius={75}
//                 paddingAngle={2}
//             >
//                 {data.map((e) => (
//                     <Cell key={e.estado} fill={COLORES_ESTADO[e.estado] ?? '#94a3b8'} />
//                 ))}
//             </Pie>
//             <Tooltip
//                 contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 13 }}
//                 formatter={(v, name) => [
//                     `${v ?? 0} tickets`,
//                     ETIQUETA_ESTADO[String(name)] ?? String(name),
//                 ]}
//             />
//             <Legend
//                 iconSize={8}
//                 iconType="circle"
//                 formatter={(value) => (
//                     <span style={{ fontSize: 11, color: '#64748b' }}>
//                         {ETIQUETA_ESTADO[value] ?? value}
//                     </span>
//                 )}
//             />
//         </PieChart>
//     </ResponsiveContainer>
// );

// // ── Panel de alertas ──────────────────────────────────────────────────────────

// const ALERTA_CONFIG = {
//     critico: { icon: XCircle, className: 'bg-red-50   border-red-200   text-red-700' },
//     advertencia: { icon: AlertTriangle, className: 'bg-amber-50 border-amber-200 text-amber-700' },
//     info: { icon: Info, className: 'bg-blue-50  border-blue-200  text-blue-700' },
// } as const;

// const PanelAlertas = ({ alertas }: { alertas: AlertaOperativa[] }) => (
//     <div className="space-y-2">
//         <div className="flex items-center gap-1.5 mb-2">
//             <Bell className="h-3.5 w-3.5 text-gray-500" />
//             <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
//                 Alertas operativas — requieren atención
//             </h2>
//         </div>
//         {alertas.map((alerta, i) => {
//             const conf = ALERTA_CONFIG[alerta.tipo];
//             const Icon = conf.icon;
//             return (
//                 <div
//                     key={i}
//                     className={`flex items-start gap-3 p-3.5 rounded-xl border ${conf.className}`}
//                 >
//                     <Icon className="h-4 w-4 flex-shrink-0 mt-0.5" />
//                     <div className="flex-1 min-w-0">
//                         <p className="text-sm font-semibold">{alerta.titulo}</p>
//                         <p className="text-xs mt-0.5 opacity-80">{alerta.detalle}</p>
//                     </div>
//                     <span className="flex-shrink-0 text-xl font-bold tabular-nums">
//                         {alerta.cantidad}
//                     </span>
//                 </div>
//             );
//         })}
//     </div>
// );

// // ── Panel de próximos mantenimientos ─────────────────────────────────────────

// const PanelMantenimientos = ({
//     mantenimientos,
//     soloMios,
// }: {
//     mantenimientos: MantenimientoProximo[];
//     soloMios: boolean;
// }) => (
//     <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
//         <div className="flex items-start justify-between gap-2 px-5 py-4 border-b border-gray-100">
//             <div className="flex items-center gap-2">
//                 <Calendar className="h-5 w-5 text-blue-600" />
//                 <div>
//                     <h3 className="text-sm font-semibold text-gray-900">
//                         Mantenimientos próximos
//                     </h3>
//                     <p className="text-xs text-gray-400 mt-0.5">
//                         {soloMios
//                             ? 'Mantenimientos asignados a ti en los próximos 7 días'
//                             : 'Todos los mantenimientos programados en los próximos 7 días'
//                         }
//                     </p>
//                 </div>
//             </div>
//             <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full flex-shrink-0">
//                 Próximos 7 días
//             </span>
//         </div>
//         <div className="divide-y divide-gray-50">
//             {mantenimientos.map((m) => (
//                 <div key={m.id} className="flex items-center gap-4 px-5 py-3.5">
//                     {/* Indicador de urgencia por días restantes */}
//                     <div className={`
//                         h-10 w-10 rounded-full flex items-center justify-center
//                         flex-shrink-0 text-xs font-bold
//                         ${m.diasRestantes === 0
//                             ? 'bg-red-100 text-red-700'
//                             : m.diasRestantes <= 2
//                                 ? 'bg-amber-100 text-amber-700'
//                                 : 'bg-blue-100 text-blue-700'
//                         }
//                     `}>
//                         {m.diasRestantes === 0 ? 'Hoy' : `${m.diasRestantes}d`}
//                     </div>
//                     <div className="flex-1 min-w-0">
//                         <p className="text-sm font-medium text-gray-900 truncate">
//                             {m.equipo}
//                         </p>
//                         <p className="text-xs text-gray-500 truncate">
//                             {m.descripcion}
//                         </p>
//                         <p className="text-xs text-gray-400 mt-0.5">
//                             Técnico: {m.tecnico}
//                         </p>
//                     </div>
//                     <div className="text-right flex-shrink-0">
//                         <p className="text-xs font-medium text-gray-600">
//                             {formatearFechaCorta(m.fechaProgramada)}
//                         </p>
//                         {m.diasRestantes === 0 && (
//                             <p className="text-xs text-red-600 font-medium mt-0.5">
//                                 ¡Programado para hoy!
//                             </p>
//                         )}
//                     </div>
//                 </div>
//             ))}
//         </div>
//     </div>
// );


// web/src/features/dashboard/DashboardPage.tsx
import { useDashboardStats } from './hooks/useDashboard';
import { useAuth } from '../../hooks/useAuth';
import { DashboardHeader } from './components/DashboardHeader';
import { DashboardLoadingState } from './components/DashboardLoadingState';
import { DashboardErrorState } from './components/DashboardErrorState';
import { VistaSolicitante } from './views/VistaSolicitante';
import { VistaTecnico } from './views/VistaTecnico';
import { VistaAdministrador } from './views/VistaAdministrador';

export const DashboardPage = () => {
    const { user } = useAuth();
    const { data: stats, isLoading, isError, isFetching, dataUpdatedAt, refetchManual } = useDashboardStats();

    if (isLoading) return <DashboardLoadingState />;
    if (isError || !stats) return <DashboardErrorState onRetry={refetchManual} />;

    const nombre = user?.nombre?.split(' ')[0] ?? 'Usuario';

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