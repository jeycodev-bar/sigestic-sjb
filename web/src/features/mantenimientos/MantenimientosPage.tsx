// web/src/features/mantenimientos/MantenimientosPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Wrench, Plus, Filter, Loader2,
    AlertCircle, Inbox, PlayCircle, CheckCircle2,
    XCircle, Calendar, User, FilterX, FolderCheck,
    CircleCheckBig,
} from 'lucide-react';
import { useMantenimientos, useCambiarEstadoMantenimiento } from './hooks/useMantenimientos';
import { MantenimientoFormModal } from './components/MantenimientoFormModal';
import { FinalizarMantenimientoModal } from './components/FinalizarMantenimientoModal';
import { Paginador } from '../../components/ui/Paginador';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';
import type { Mantenimiento, EstadoMantenimiento, TipoMantenimiento } from '../../types';
import type { FiltrosMantenimiento } from './api/mantenimiento.api';
import { InputBusqueda } from '../../components/ui/InputBusqueda';
import { formatearFechaHora } from '../../utils/formato.util';
import { toast } from 'sonner';

const ESTADO_CONFIG: Record<EstadoMantenimiento, { label: string; className: string }> = {
    PROGRAMADO: { label: 'Programado', className: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20' },
    EN_EJECUCION: { label: 'En ejecución', className: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' },
    FINALIZADO: { label: 'Finalizado', className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' },
    CANCELADO: { label: 'Cancelado', className: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20' },
};

const TIPO_CONFIG: Record<TipoMantenimiento, { label: string; className: string }> = {
    PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20' },
    CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20' },
};

const COLUMNAS = [
    { label: 'Equipo', minWidth: 'min-w-[220px]' },
    { label: 'Tipo', minWidth: 'min-w-[120px]' },
    { label: 'Técnico', minWidth: 'min-w-[150px]' },
    { label: 'Fecha', minWidth: 'min-w-[150px]' },
    { label: 'Estado', minWidth: 'min-w-[130px]' },
    { label: 'Acciones', minWidth: 'min-w-[180px]' },
] as const;

type FiltrosPropiosMantenimiento = Omit<FiltrosMantenimiento, 'page' | 'limit'>;

export const MantenimientosPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
        useFiltrosPaginados<FiltrosPropiosMantenimiento>({}, { initialLimit: 20 });

    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [mantenimientoAFinalizar, setMantenimientoAFinalizar] = useState<Mantenimiento | null>(null);

    const { data: resultado, isLoading, isError, isFetching } = useMantenimientos(filtros);
    const cambiarEstado = useCambiarEstadoMantenimiento();

    const mantenimientos = resultado?.data ?? [];
    const paginationMeta = resultado?.pagination ?? null;

    const handleBuscar = () => actualizarFiltros({ busqueda: busquedaInput.trim() || undefined });
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };
    const handleFiltroEstado = (estado: EstadoMantenimiento | '') => actualizarFiltros({ estado: estado || undefined });
    const handleFiltroTipo = (tipo: TipoMantenimiento | '') => actualizarFiltros({ tipo: tipo || undefined });
    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    const handleIniciar = (id: string) =>
        cambiarEstado.mutate(
            { id, data: { estado: 'EN_EJECUCION' } },
            { onSuccess: () => toast.success('Mantenimiento iniciado') }
        );
    const handleCancelar = (id: string) =>
        cambiarEstado.mutate(
            { id, data: { estado: 'CANCELADO' } },
            { onSuccess: () => toast.success('Mantenimiento cancelado') }
        );

    const puedeCrear = user?.rol === 'ADMINISTRADOR';
    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.tipo);

    return (
        <div className="space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm">
                        <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-text-main">Mantenimientos</h1>
                        <p className="text-sm text-text-muted">Gestión de mantenimientos preventivos y correctivos</p>
                    </div>
                </div>

                {puedeCrear && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        // className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:shadow-glow hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                        className="btn flex items-center justify-center gap-2 px-5 py-2.5 font-medium 
                        hover:scale-105 text-sm w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" aria-hidden />
                        Programar mantenimiento
                    </button>
                )}
            </header>

            <section aria-label="Filtros de búsqueda" className="flex flex-wrap items-center gap-3 rounded-2xl border border-ui-border bg-surface-main p-4 shadow-sm">
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda}
                    placeholder="Equipo, código patrimonial, técnico..."
                    ariaLabel="Buscar mantenimientos"
                    className="w-full sm:w-64"
                />

                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) => handleFiltroEstado(e.target.value as EstadoMantenimiento | '')}
                        className="rounded-xl border border-ui-border bg-surface-main py-2.5 pl-3.5 pr-8 text-sm text-text-main outline-none transition-colors focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/20"
                        aria-label="Filtrar por estado"
                    >
                        <option value="">Todos los estados</option>
                        <option value="PROGRAMADO">Programado</option>
                        <option value="EN_EJECUCION">En ejecución</option>
                        <option value="FINALIZADO">Finalizado</option>
                        <option value="CANCELADO">Cancelado</option>
                    </select>
                </div>

                <select
                    value={filtros.tipo ?? ''}
                    onChange={(e) => handleFiltroTipo(e.target.value as TipoMantenimiento | '')}
                    className="rounded-xl border border-ui-border bg-surface-main py-2.5 pl-3.5 pr-8 text-sm text-text-main outline-none transition-colors focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/20"
                    aria-label="Filtrar por tipo"
                >
                    <option value="">Todos los tipos</option>
                    <option value="PREVENTIVO">Preventivo</option>
                    <option value="CORRECTIVO">Correctivo</option>
                </select>

                <button
                    onClick={handleBuscar}
                    className="rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:shadow-glow hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                    Buscar
                </button>

                {hayFiltrosActivos && (
                    <button
                        onClick={handleLimpiarFiltros}
                        className="flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-700 transition-colors"
                        title="Limpiar filtros"
                    >
                        <FilterX className="h-4 w-4" />
                        Limpiar
                    </button>
                )}

                {isFetching && !isLoading && (
                    <span className="ml-auto text-xs text-brand-primary flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Actualizando...
                    </span>
                )}
            </section>

            {isLoading && (
                <div role="status" aria-label="Cargando mantenimientos" className="flex h-64 items-center justify-center rounded-2xl border border-ui-border bg-surface-main shadow-sm">
                    <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
                </div>
            )}

            {isError && (
                <div role="alert" className="flex h-48 items-center justify-center gap-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-400">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="text-sm font-medium">Error al cargar los mantenimientos. Verifica tu conexión.</p>
                </div>
            )}

            {!isLoading && !isError && (
                <section className="overflow-hidden rounded-2xl border border-ui-border bg-surface-main shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="border-b border-ui-border">
                                    {COLUMNAS.map((col) => (
                                        <th key={col.label} scope="col" className={`${col.minWidth} px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-text-muted`}>
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ui-divider">
                                {mantenimientos.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-5 py-16">
                                            <div className="flex flex-col items-center justify-center gap-3 text-center">
                                                <div className="h-12 w-12 rounded-full bg-surface-muted flex items-center justify-center">
                                                    <Inbox className="h-6 w-6 text-text-placeholder" />
                                                </div>
                                                <p className="text-sm font-medium text-text-main">No se encontraron mantenimientos</p>
                                                <p className="text-xs text-text-muted">
                                                    {hayFiltrosActivos ? 'Intenta con otros filtros o limpia la búsqueda.' : 'No hay mantenimientos registrados aún.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    mantenimientos.map((m) => (
                                        <FilaMantenimiento
                                            key={m.id}
                                            mantenimiento={m}
                                            usuarioId={user?.id ?? ''}
                                            usuarioRol={user?.rol ?? 'SOLICITANTE'}
                                            onVerDetalle={() => navigate(`/mantenimientos/${m.id}`)}
                                            onIniciar={() => handleIniciar(m.id)}
                                            onFinalizar={() => setMantenimientoAFinalizar(m)}
                                            onCancelar={() => handleCancelar(m.id)}
                                            isMutating={cambiarEstado.isPending}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {paginationMeta && mantenimientos.length > 0 && (
                        <div className="border-t border-ui-border bg-surface-muted px-5 py-3">
                            <Paginador
                                meta={paginationMeta}
                                onCambiarPagina={(p) => pagination.goToPage(p, paginationMeta?.totalPages)}
                                isLoading={isLoading || isFetching}
                            />
                        </div>
                    )}
                </section>
            )}

            <MantenimientoFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
            <FinalizarMantenimientoModal
                isOpen={!!mantenimientoAFinalizar}
                onClose={() => setMantenimientoAFinalizar(null)}
                mantenimiento={mantenimientoAFinalizar}
            />
        </div>
    );
};

interface FilaMantenimientoProps {
    mantenimiento: Mantenimiento;
    usuarioId: string;
    usuarioRol: string;
    onVerDetalle: () => void;
    onIniciar: () => void;
    onFinalizar: () => void;
    onCancelar: () => void;
    isMutating: boolean;
}

const FilaMantenimiento = ({
    mantenimiento: m,
    usuarioId,
    usuarioRol,
    onVerDetalle,
    onIniciar,
    onFinalizar,
    onCancelar,
    isMutating,
}: FilaMantenimientoProps) => {
    const estadoConf = ESTADO_CONFIG[m.estado];
    const tipoConf = TIPO_CONFIG[m.tipo];
    const esTecnicoAsignado = m.tecnico.id === usuarioId;
    const esAdmin = usuarioRol === 'ADMINISTRADOR';

    return (
        <tr
            onClick={onVerDetalle}
            className="group cursor-pointer transition-colors hover:bg-surface-rowHover"
        >
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold text-text-main leading-snug">{m.activo.marca} {m.activo.modelo}</p>
                <p className="mt-0.5 text-xs font-mono text-text-muted">{m.activo.codigo_patrimonial}</p>
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${tipoConf.className}`}>{tipoConf.label}</span>
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-surface-muted border border-ui-border flex items-center justify-center flex-shrink-0">
                        <User className="h-3.5 w-3.5 text-text-muted" />
                    </div>
                    <span className="text-sm text-text-main">{m.tecnico.nombre}</span>
                </div>
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-1.5 text-sm text-text-main">
                    <Calendar className="h-3.5 w-3.5 text-text-placeholder flex-shrink-0" />
                    {formatearFechaHora(m.fecha_programada)}
                </div>
                {m.fecha_realizada && (
                    <p className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <FolderCheck className="h-3.5 w-3.5" />
                        {formatearFechaHora(m.fecha_realizada)}
                    </p>
                )}
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${estadoConf.className}`}>{estadoConf.label}</span>
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                    {m.estado === 'PROGRAMADO' && esTecnicoAsignado && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onIniciar(); }}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Iniciar
                        </button>
                    )}

                    {m.estado === 'EN_EJECUCION' && (esTecnicoAsignado || esAdmin) && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onFinalizar(); }}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Finalizar
                        </button>
                    )}

                    {(m.estado === 'PROGRAMADO' || m.estado === 'EN_EJECUCION') && esAdmin && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onCancelar(); }}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 border border-rose-500/30 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancelar
                        </button>
                    )}

                    {m.estado !== 'PROGRAMADO' && m.estado !== 'EN_EJECUCION' && (
                        <CircleCheckBig className="h-5 w-5 text-emerald-500" />
                    )}
                </div>
            </td>
        </tr>
    );
};