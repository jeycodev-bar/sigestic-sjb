// web/src/features/inventario/InventarioPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Monitor, Plus, SlidersHorizontal, Loader2, AlertCircle,
    ArrowRightLeft, Eye, Package, FileBadge,
    Warehouse, BanknoteX, FolderCog
} from 'lucide-react';

import { Paginador } from '../../components/ui/Paginador';
import { InputBusqueda } from '../../components/ui/InputBusqueda';

import { useActivos, useEstadisticasInventario } from './hooks/useInventario';
import { ActivoFormModal } from './components/ActivoFormModal';
import { TrasladoModal } from './components/TrasladoModal';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';

import type { Activo, EstadoActivo } from '../../types';
import type { FiltrosActivo } from './api/inventario.api';

type ActivoEnLista = Activo & {
    _count: { tickets: number; mantenimientos: number };
};

type FiltrosPropiosInventario = Omit<FiltrosActivo, 'page' | 'limit'>;

interface EstadoConf {
    label: string;
    badgeClass: string;
    cardClass: string;
    Icon: React.ElementType;
}

const ESTADO_CONFIG: Record<EstadoActivo, EstadoConf> = {
    OPERATIVO: {
        label: 'Operativo',
        badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20',
        cardClass: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-500/10',
        Icon: FileBadge,
    },
    EN_MANTENIMIENTO: {
        label: 'En mantenimiento',
        badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-inset ring-amber-500/20',
        cardClass: 'border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-400 hover:bg-amber-500/10',
        Icon: FolderCog,
    },
    EN_ALMACEN: {
        label: 'En almacén',
        badgeClass: 'bg-surface-muted text-text-muted ring-1 ring-inset ring-ui-border',
        cardClass: 'border-ui-border bg-surface-muted text-text-muted hover:bg-surface-hover',
        Icon: Warehouse,
    },
    DE_BAJA: {
        label: 'De baja',
        badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-1 ring-inset ring-rose-500/20',
        cardClass: 'border-rose-500/30 bg-rose-500/5 text-rose-800 dark:text-rose-400 hover:bg-rose-500/10',
        Icon: BanknoteX,
    },
};

const COLUMNAS = [
    { label: 'Código', minWidth: 'min-w-[140px]' },
    { label: 'Equipo', minWidth: 'min-w-[260px]' },
    { label: 'Categoría', minWidth: 'min-w-[130px]' },
    { label: 'Área', minWidth: 'min-w-[160px]' },
    { label: 'Estado', minWidth: 'min-w-[170px]' },
    { label: 'Tickets', minWidth: 'min-w-[90px]' },
    { label: 'Mttos.', minWidth: 'min-w-[90px]' },
    { label: 'Acciones', minWidth: 'min-w-[110px]' },
] as const;

export const InventarioPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
        useFiltrosPaginados<FiltrosPropiosInventario>({}, { initialLimit: 20 });

    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [activoTraslado, setActivoTraslado] = useState<Activo | null>(null);

    const { data: resultado, isLoading, isError, isFetching } = useActivos(filtros);
    const { data: stats } = useEstadisticasInventario();

    const activos = (resultado?.data ?? []) as ActivoEnLista[];
    const paginationMeta = resultado?.pagination ?? null;

    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado);

    const handleBuscar = () => actualizarFiltros({ busqueda: busquedaInput.trim() || undefined });

    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };

    const handleFiltroEstado = (estado: EstadoActivo | '') => actualizarFiltros({ estado: estado || undefined });

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        limpiarFiltros();
    };

    return (
        <div className="space-y-6">

            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm">
                        <Monitor className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-text-main">Inventario TIC</h1>
                        <p className="text-sm text-text-muted">Gestión del parque tecnológico municipal</p>
                    </div>
                </div>

                {user?.rol === 'ADMINISTRADOR' && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        // className="
                        //     inline-flex shrink-0 items-center gap-2
                        //     rounded-xl bg-brand-primary px-5 py-2.5
                        //     text-sm font-semibold text-white shadow-sm
                        //     transition-all duration-300 hover:shadow-glow hover:brightness-105
                        //     focus-visible:outline focus-visible:outline-2
                        //     focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                        className="btn flex items-center justify-center gap-2 px-5 py-2.5 font-medium 
                        hover:scale-105 text-sm w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" aria-hidden />
                        Registrar activo
                    </button>
                )}
            </header>

            {stats && (
                <section aria-label="Estadísticas de inventario" className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="col-span-2 flex items-center gap-4 rounded-2xl border border-ui-border bg-surface-main p-3 shadow-sm sm:col-span-1 xl:col-span-1">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-text-muted">
                            <Package className="h-8 w-8" />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Total activos</p>
                            <p className="text-3xl font-bold tabular-nums text-text-main">{stats.totalActivos}</p>
                        </div>
                    </div>

                    {stats.porEstado.map((item) => {
                        const conf = ESTADO_CONFIG[item.estado];
                        const seleccionado = filtros.estado === item.estado;

                        return (
                            <button
                                key={item.estado}
                                type="button"
                                onClick={() => handleFiltroEstado(seleccionado ? '' : item.estado)}
                                aria-pressed={seleccionado}
                                className={`
                                    flex items-center gap-3
                                    rounded-2xl border p-3 text-left
                                    shadow-sm transition-all ${conf.cardClass}
                                    ${seleccionado
                                        ? 'ring-2 ring-current ring-offset-2 ring-offset-surface-main'
                                        : 'hover:-translate-y-0.5 hover:shadow-md'
                                    }
                                    focus-visible:outline focus-visible:outline-2
                                    focus-visible:outline-offset-2 focus-visible:outline-current
                                `}
                            >
                                <conf.Icon className="h-8 w-8 shrink-0 opacity-70" aria-hidden />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider opacity-75">{conf.label}</p>
                                    <p className="text-3xl font-bold tabular-nums">{item.cantidad}</p>
                                </div>
                            </button>
                        );
                    })}
                </section>
            )}

            <section aria-label="Filtros de búsqueda" className="flex flex-wrap items-center gap-3 rounded-2xl border border-ui-border bg-surface-main p-4 shadow-sm">
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda}
                    placeholder="Código, marca, modelo, serie…"
                    ariaLabel="Buscar activos"
                    className="w-full sm:w-64"
                />

                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) => handleFiltroEstado(e.target.value as EstadoActivo | '')}
                        className="
                            rounded-xl border border-ui-border bg-surface-main
                            py-2.5 pl-3.5 pr-8 text-sm text-text-main
                            outline-none transition-colors
                            focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/20
                        "
                        aria-label="Filtrar por estado"
                    >
                        <option value="">Todos los estados</option>
                        <option value="OPERATIVO">Operativo</option>
                        <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                        <option value="EN_ALMACEN">En almacén</option>
                        <option value="DE_BAJA">De baja</option>
                    </select>
                </div>

                <button
                    onClick={handleBuscar}
                    className="
                        rounded-xl bg-brand-primary px-4 py-2.5
                        text-sm font-semibold text-white shadow-sm
                        transition-all duration-300 hover:shadow-glow hover:brightness-105
                        focus-visible:outline focus-visible:outline-2
                        focus-visible:outline-offset-2 focus-visible:outline-brand-primary
                    "
                >
                    Buscar
                </button>

                {hayFiltrosActivos && (
                    <button
                        onClick={handleLimpiarFiltros}
                        className="text-sm font-medium text-text-muted underline-offset-2 transition-colors hover:text-text-main hover:underline"
                    >
                        Limpiar filtros
                    </button>
                )}
            </section>

            {isLoading && !isFetching && (
                <div
                    role="status"
                    aria-label="Cargando inventario"
                    className="flex h-64 items-center justify-center rounded-2xl border border-ui-border bg-surface-main shadow-sm"
                >
                    <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
                </div>
            )}

            {isError && (
                <div role="alert" className="flex h-48 items-center justify-center gap-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-400">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="text-sm font-medium">Error al cargar el inventario. Verifica tu conexión.</p>
                </div>
            )}

            {(!isLoading || isFetching) && !isError && (
                <section className="overflow-hidden rounded-2xl border border-ui-border bg-surface-main shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full relative">
                            {isFetching && !isLoading && (
                                <div className="absolute inset-0 z-10 bg-surface-main/60 flex items-center justify-center backdrop-blur-[1px]">
                                    <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
                                </div>
                            )}

                            <thead>
                                <tr className="border-b border-ui-border">
                                    {COLUMNAS.map((col) => (
                                        <th
                                            key={col.label}
                                            scope="col"
                                            className={`${col.minWidth} px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-text-muted`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ui-divider">
                                {activos.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-6 py-16 text-center text-sm text-text-placeholder">
                                            No se encontraron activos con los filtros aplicados.
                                        </td>
                                    </tr>
                                ) : (
                                    activos.map((activo) => (
                                        <FilaActivo
                                            key={activo.id}
                                            activo={activo}
                                            onVerDetalle={() => navigate(`/inventario/${activo.id}`)}
                                            onTrasladar={() => setActivoTraslado(activo)}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {paginationMeta && activos.length > 0 && (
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

            {/* <ActivoFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} /> */}
            <ActivoFormModal
                key={isFormOpen ? 'nuevo' : 'cerrado'}
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
            />
            <TrasladoModal isOpen={!!activoTraslado} onClose={() => setActivoTraslado(null)} activo={activoTraslado} />
        </div>
    );
};

interface FilaActivoProps {
    activo: ActivoEnLista;
    onVerDetalle: () => void;
    onTrasladar: () => void;
}

const FilaActivo = ({ activo, onVerDetalle, onTrasladar }: FilaActivoProps) => {
    const estadoConf = ESTADO_CONFIG[activo.estado];

    return (
        <tr className="group transition-colors hover:bg-surface-rowHover">
            <td className="px-5 py-4 align-middle">
                <div className='bg-brand-primary/10 rounded-xl p-1.5'>
                    <span className="font-mono text-sm font-semibold text-brand-primary">{activo.codigo_patrimonial}</span>
                </div>
                {/* <span className="font-mono text-sm font-semibold text-brand-primary">{activo.codigo_patrimonial}</span> */}
            </td>
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold leading-snug text-text-main">{activo.marca} {activo.modelo}</p>
            </td>
            <td className="px-5 py-4 align-middle">
                {activo.categoria?.nombre ? (
                    <span className="inline-flex items-center rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium text-text-muted">
                        {activo.categoria.nombre}
                    </span>
                ) : (
                    <span className="text-sm text-text-placeholder">—</span>
                )}
            </td>
            <td className="px-5 py-4 align-middle">
                <span className="text-sm text-text-main">{activo.area?.nombre ?? <span className="text-text-placeholder">—</span>}</span>
            </td>
            <td className="px-5 py-4 align-middle">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${estadoConf.badgeClass}`}>
                    {estadoConf.label}
                </span>
            </td>
            <td className="px-5 py-4 text-center align-middle">
                {activo._count.tickets > 0 ? (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-700 dark:text-orange-400">
                        {activo._count.tickets}
                    </span>
                ) : (
                    <span className="text-sm text-text-placeholder">—</span>
                )}
            </td>
            <td className="px-5 py-4 text-center align-middle">
                {activo._count.mantenimientos > 0 ? (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-400">
                        {activo._count.mantenimientos}
                    </span>
                ) : (
                    <span className="text-sm text-text-placeholder">—</span>
                )}
            </td>
            <td className="px-5 py-4 align-middle">
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={onVerDetalle}
                        title="Ver detalle"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ui-border bg-surface-main text-text-muted hover:border-brand-primary/30 hover:bg-brand-primary/10 hover:text-brand-primary transition-colors"
                    >
                        <Eye className="h-4 w-4" />
                    </button>
                    {activo.estado !== 'DE_BAJA' && (
                        <button
                            onClick={onTrasladar}
                            title="Trasladar activo"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ui-border bg-surface-main text-text-muted hover:bg-surface-hover hover:text-text-main transition-colors"
                        >
                            <ArrowRightLeft className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};