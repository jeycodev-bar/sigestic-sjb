// web/src/features/mantenimientos/MantenimientosPage.tsx
import { useState } from 'react';
import {
    Wrench, Plus, Filter, Loader2,
    AlertCircle, Inbox, PlayCircle, CheckCircle2,
    XCircle, Calendar, User, FilterX,
} from 'lucide-react';
import {
    useMantenimientos,
    useCambiarEstadoMantenimiento,
} from './hooks/useMantenimientos';
import { MantenimientoFormModal } from './components/MantenimientoFormModal';
import { FinalizarMantenimientoModal } from './components/FinalizarMantenimientoModal';
import { Paginador } from '../../components/ui/Paginador';
import { useAuth } from '../../hooks/useAuth';
import type { Mantenimiento, EstadoMantenimiento, TipoMantenimiento } from '../../types';
import type { FiltrosMantenimiento } from './api/mantenimiento.api';

import { InputBusqueda } from '../../components/ui/InputBusqueda';

// ── Constantes de presentación ────────────────────────────────────────────────

const ESTADO_CONFIG: Record<EstadoMantenimiento, { label: string; className: string }> = {
    PROGRAMADO: { label: 'Programado', className: 'bg-blue-50   text-blue-700   border-blue-200' },
    EN_EJECUCION: { label: 'En ejecución', className: 'bg-amber-50  text-amber-700  border-amber-200' },
    FINALIZADO: { label: 'Finalizado', className: 'bg-green-50  text-green-700  border-green-200' },
    CANCELADO: { label: 'Cancelado', className: 'bg-red-50    text-red-700    border-red-200' },
};

const TIPO_CONFIG: Record<TipoMantenimiento, { label: string; className: string }> = {
    PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-50 text-orange-700 border-orange-200' },
};

const COLUMNAS = [
    { label: 'Equipo', minWidth: 'min-w-[220px]' },
    { label: 'Tipo', minWidth: 'min-w-[120px]' },
    { label: 'Técnico', minWidth: 'min-w-[150px]' },
    { label: 'Fecha', minWidth: 'min-w-[150px]' },
    { label: 'Estado', minWidth: 'min-w-[130px]' },
    { label: 'Acciones', minWidth: 'min-w-[180px]' },
] as const;

// Tipo local — extiende Mantenimiento con las acciones calculadas
type MantenimientoConAccion = Mantenimiento;

// ── Componente principal ──────────────────────────────────────────────────────
export const MantenimientosPage = () => {
    const { user } = useAuth();

    const [filtros, setFiltros] = useState<FiltrosMantenimiento>({
        page: 1, limit: 20,
    });
    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [mantenimientoAFinalizar, setMantenimientoAFinalizar] =
        useState<Mantenimiento | null>(null);

    const { data: resultado, isLoading, isError, isFetching } =
        useMantenimientos(filtros);

    const cambiarEstado = useCambiarEstadoMantenimiento();

    const mantenimientos = (resultado?.data ?? []) as MantenimientoConAccion[];
    const pagination = resultado?.pagination;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleBuscar = () => {
        setFiltros((prev) => ({
            ...prev,
            busqueda: busquedaInput.trim() || undefined,
            page: 1,
        }));
    };

    const handleClearBusqueda = () => {
        // Caso A: Si el backend ya tenía un filtro de búsqueda activo, lo removemos y refrescamos
        if (filtros.busqueda) {
            setFiltros((prev) => ({
                ...prev,
                busqueda: undefined, // Elimina el parámetro de los filtros
                page: 1,            // Reinicia siempre a la primera página
            }));
        }
        // Caso B: Si filtros.busqueda era undefined, no hace nada (evita llamadas innecesarias)
    };

    const handleFiltroEstado = (estado: EstadoMantenimiento | '') => {
        setFiltros((prev) => ({
            ...prev,
            estado: estado || undefined,
            page: 1,
        }));
    };

    const handleFiltroTipo = (tipo: TipoMantenimiento | '') => {
        setFiltros((prev) => ({
            ...prev,
            tipo: tipo || undefined,
            page: 1,
        }));
    };

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        setFiltros({ page: 1, limit: 20 });
    };

    const handleIniciar = (id: string) => {
        cambiarEstado.mutate({ id, data: { estado: 'EN_EJECUCION' } });
    };

    const handleCancelar = (id: string) => {
        cambiarEstado.mutate({ id, data: { estado: 'CANCELADO' } });
    };

    const puedeCrear = user?.rol === 'ADMINISTRADOR';
    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.tipo);

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="space-y-6">

            {/* Encabezado */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Mantenimientos
                        </h1>
                        <p className="text-sm text-slate-500">
                            Gestión de mantenimientos preventivos y correctivos
                        </p>
                    </div>
                </div>

                {puedeCrear && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                        <Plus className="h-4 w-4" aria-hidden />
                        Programar mantenimiento
                    </button>
                )}
            </header>

            {/* Barra de búsqueda y filtros */}
            <section
                aria-label="Filtros de búsqueda"
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                {/* Búsqueda por texto */}
                {/* <label className="flex flex-1 min-w-56 items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 transition-colors focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                    <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <input
                        type="search"
                        value={busquedaInput}
                        onChange={(e) => setBusquedaInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
                        placeholder="Equipo, código patrimonial, técnico..."
                        className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                        aria-label="Buscar mantenimientos"
                    />
                </label> */}
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda} // 👈 Pasamos el nuevo handler aquí
                    placeholder="Equipo, código patrimonial, técnico..."
                    ariaLabel="Buscar mantenimientos"
                    className="w-full sm:w-64"
                />

                {/* Filtro de estado */}
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) =>
                            handleFiltroEstado(e.target.value as EstadoMantenimiento | '')
                        }
                        className="rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        aria-label="Filtrar por estado"
                    >
                        <option value="">Todos los estados</option>
                        <option value="PROGRAMADO">Programado</option>
                        <option value="EN_EJECUCION">En ejecución</option>
                        <option value="FINALIZADO">Finalizado</option>
                        <option value="CANCELADO">Cancelado</option>
                    </select>
                </div>

                {/* Filtro de tipo */}
                <select
                    value={filtros.tipo ?? ''}
                    onChange={(e) =>
                        handleFiltroTipo(e.target.value as TipoMantenimiento | '')
                    }
                    className="rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    aria-label="Filtrar por tipo"
                >
                    <option value="">Todos los tipos</option>
                    <option value="PREVENTIVO">Preventivo</option>
                    <option value="CORRECTIVO">Correctivo</option>
                </select>

                {/* Botón buscar */}
                <button
                    onClick={handleBuscar}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                    Buscar
                </button>

                {/* Limpiar filtros */}
                {hayFiltrosActivos && (
                    <button
                        onClick={handleLimpiarFiltros}
                        className="flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-800 transition-colors"
                        title="Limpiar filtros"
                    >
                        <FilterX className="h-4 w-4" />
                        Limpiar
                    </button>
                )}

                {/* Indicador de sincronización */}
                {isFetching && !isLoading && (
                    <span className="ml-auto text-xs text-blue-500 flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Actualizando...
                    </span>
                )}
            </section>

            {/* Estado: cargando */}
            {isLoading && (
                <div
                    role="status"
                    aria-label="Cargando mantenimientos"
                    className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                    <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                </div>
            )}

            {/* Estado: error */}
            {isError && (
                <div
                    role="alert"
                    className="flex h-48 items-center justify-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 text-red-700"
                >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="text-sm font-medium">
                        Error al cargar los mantenimientos. Verifica tu conexión.
                    </p>
                </div>
            )}

            {/* Tabla */}
            {!isLoading && !isError && (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50">
                                    {COLUMNAS.map((col) => (
                                        <th
                                            key={col.label}
                                            scope="col"
                                            className={`${col.minWidth} px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {mantenimientos.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-5 py-16">
                                            <div className="flex flex-col items-center justify-center gap-3 text-center">
                                                <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center">
                                                    <Inbox className="h-6 w-6 text-gray-400" />
                                                </div>
                                                <p className="text-sm font-medium text-gray-900">
                                                    No se encontraron mantenimientos
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {hayFiltrosActivos
                                                        ? 'Intenta con otros filtros o limpia la búsqueda.'
                                                        : 'No hay mantenimientos registrados aún.'
                                                    }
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

                    {/* Paginador reutilizable */}
                    {pagination && (
                        <div className="border-t border-slate-200 bg-slate-50 px-5">
                            <Paginador
                                paginaActual={pagination.page}
                                totalPaginas={pagination.totalPages}
                                totalRegistros={pagination.total}
                                limite={pagination.limit}
                                onCambiarPagina={(p) =>
                                    setFiltros((prev) => ({ ...prev, page: p }))
                                }
                                isLoading={isLoading || isFetching}
                            />
                        </div>
                    )}
                </section>
            )}

            {/* Modales */}
            <MantenimientoFormModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
            />
            <FinalizarMantenimientoModal
                isOpen={!!mantenimientoAFinalizar}
                onClose={() => setMantenimientoAFinalizar(null)}
                mantenimiento={mantenimientoAFinalizar}
            />
        </div>
    );
};

// ── Subcomponente: fila de la tabla ───────────────────────────────────────────

interface FilaMantenimientoProps {
    mantenimiento: MantenimientoConAccion;
    usuarioId: string;
    usuarioRol: string;
    onIniciar: () => void;
    onFinalizar: () => void;
    onCancelar: () => void;
    isMutating: boolean;
}

const FilaMantenimiento = ({
    mantenimiento: m,
    usuarioId,
    usuarioRol,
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
        <tr className="group transition-colors hover:bg-slate-50">

            {/* Equipo */}
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {m.activo.marca} {m.activo.modelo}
                </p>
                <p className="mt-0.5 text-xs font-mono text-slate-400">
                    {m.activo.codigo_patrimonial}
                </p>
            </td>

            {/* Tipo */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${tipoConf.className}`}>
                    {tipoConf.label}
                </span>
            </td>

            {/* Técnico */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                        <User className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <span className="text-sm text-slate-700">{m.tecnico.nombre}</span>
                </div>
            </td>

            {/* Fechas */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-1.5 text-sm text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                    {new Date(m.fecha_programada).toLocaleDateString('es-PE', {
                        day: '2-digit', month: 'short', year: 'numeric',
                    })}
                </div>
                {m.fecha_realizada && (
                    <p className="mt-0.5 text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {new Date(m.fecha_realizada).toLocaleDateString('es-PE')}
                    </p>
                )}
            </td>

            {/* Estado */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${estadoConf.className}`}>
                    {estadoConf.label}
                </span>
            </td>

            {/* Acciones */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                    {m.estado === 'PROGRAMADO' && esTecnicoAsignado && (
                        <button
                            onClick={onIniciar}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Iniciar
                        </button>
                    )}

                    {m.estado === 'EN_EJECUCION' && (esTecnicoAsignado || esAdmin) && (
                        <button
                            onClick={onFinalizar}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-green-600 border border-green-200 rounded-lg hover:bg-green-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Finalizar
                        </button>
                    )}

                    {(m.estado === 'PROGRAMADO' || m.estado === 'EN_EJECUCION') && esAdmin && (
                        <button
                            onClick={onCancelar}
                            disabled={isMutating}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancelar
                        </button>
                    )}

                    {m.estado !== 'PROGRAMADO' &&
                        m.estado !== 'EN_EJECUCION' && (
                            <span className="text-sm text-slate-300 italic">—</span>
                        )}
                </div>
            </td>
        </tr>
    );
};