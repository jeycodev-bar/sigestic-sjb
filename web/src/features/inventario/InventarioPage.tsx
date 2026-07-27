// web/src/features/inventario/inventarioPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Monitor, Plus, SlidersHorizontal, Loader2, AlertCircle,
    ArrowRightLeft, Eye, Package, CheckCircle2,
    Wrench, Warehouse, XCircle,
} from 'lucide-react';

import { Paginador } from '../../components/ui/Paginador';

import { useActivos, useEstadisticasInventario } from './hooks/useInventario';
import { ActivoFormModal } from './components/ActivoFormModal';
import { TrasladoModal } from './components/TrasladoModal';
import { useAuth } from '../../hooks/useAuth';

import type { Activo, EstadoActivo } from '../../types';
import type { FiltrosActivo } from './api/inventario.api';

import { InputBusqueda } from '../../components/ui/InputBusqueda';

// ─────────────────────────────────────────────────────────────────────────────
// Tipos locales
// ─────────────────────────────────────────────────────────────────────────────

/**
 * El endpoint de listado incluye _count (tickets y mantenimientos).
 * Se extiende aquí para no contaminar el tipo global Activo,
 * ya que _count solo existe en el contexto paginado.
 */
type ActivoEnLista = Activo & {
    _count: {
        tickets: number;
        mantenimientos: number;
    };
};

// ─────────────────────────────────────────────────────────────────────────────
// Configuración de estado (badge + tarjeta KPI + ícono)
// ─────────────────────────────────────────────────────────────────────────────

interface EstadoConf {
    label: string;
    /** Clases del badge inline en la fila */
    badgeClass: string;
    /** Clases de la tarjeta KPI clickeable */
    cardClass: string;
    /** Ícono representativo */
    Icon: React.ElementType;
}

const ESTADO_CONFIG: Record<EstadoActivo, EstadoConf> = {
    OPERATIVO: {
        label: 'Operativo',
        badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
        cardClass: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
        Icon: CheckCircle2,
    },
    EN_MANTENIMIENTO: {
        label: 'En mantenimiento',
        badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
        cardClass: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
        Icon: Wrench,
    },
    EN_ALMACEN: {
        label: 'En almacén',
        badgeClass: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
        cardClass: 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
        Icon: Warehouse,
    },
    DE_BAJA: {
        label: 'De baja',
        badgeClass: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
        cardClass: 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
        Icon: XCircle,
    },
};

// Columnas de la tabla con sus anchos mínimos para no romperse en pantallas chicas
const COLUMNAS = [
    { label: 'Código', minWidth: 'min-w-[140px]' },
    { label: 'Equipo', minWidth: 'min-w-[280px]' },
    { label: 'Categoría', minWidth: 'min-w-[130px]' },
    { label: 'Área', minWidth: 'min-w-[160px]' },
    { label: 'Estado', minWidth: 'min-w-[150px]' },
    { label: 'Tickets', minWidth: 'min-w-[90px]' },
    { label: 'Acciones', minWidth: 'min-w-[100px]' },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────────────────────────────────────────

export const InventarioPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [filtros, setFiltros] = useState<FiltrosActivo>({ page: 1, limit: 20 });
    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [activoTraslado, setActivoTraslado] = useState<Activo | null>(null);

    const { data: resultado, isLoading, isError } = useActivos(filtros);
    const { data: stats } = useEstadisticasInventario();

    const activos = (resultado?.data ?? []) as ActivoEnLista[];
    const pagination = resultado?.pagination;

    // ── Handlers ─────────────────────────────────────────────────────────────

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

    const handleFiltroEstado = (estado: EstadoActivo | '') => {
        setFiltros((prev) => ({
            ...prev,
            estado: estado || undefined,
            page: 1,
        }));
    };

    const handlePagina = (nuevaPagina: number) => {
        setFiltros((prev) => ({ ...prev, page: nuevaPagina }));
    };

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        setFiltros({ page: 1, limit: 20 });
    };

    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado);

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className="space-y-6">

            {/* ── Encabezado ─────────────────────────────────────────────── */}
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <Monitor className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Inventario TIC
                        </h1>
                        <p className="text-sm text-slate-500">
                            Gestión del parque tecnológico municipal
                        </p>
                    </div>
                </div>

                {user?.rol === 'ADMINISTRADOR' && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        className="
                            inline-flex shrink-0 items-center gap-2
                            rounded-xl bg-blue-600 px-4 py-2.5
                            text-sm font-semibold text-white shadow-sm
                            transition-all
                            hover:bg-blue-700 hover:shadow-md
                            focus-visible:outline focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-blue-600
                        "
                    >
                        <Plus className="h-4 w-4" aria-hidden />
                        Registrar activo
                    </button>
                )}
            </header>

            {/* ── KPIs ───────────────────────────────────────────────────── */}
            {stats && (
                <section
                    aria-label="Estadísticas de inventario"
                    className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    {/* Total — no clickeable, solo informativo */}
                    <div className="
                        col-span-2 flex items-center gap-4
                        rounded-2xl border border-slate-200 bg-white
                        p-5 shadow-sm
                        sm:col-span-1 xl:col-span-1
                    ">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                            <Package className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Total activos
                            </p>
                            <p className="text-3xl font-bold tabular-nums text-slate-900">
                                {stats.totalActivos}
                            </p>
                        </div>
                    </div>

                    {/* Tarjetas por estado — clickeables para filtrar */}
                    {stats.porEstado.map((item) => {
                        const conf = ESTADO_CONFIG[item.estado];
                        const seleccionado = filtros.estado === item.estado;

                        return (
                            <button
                                key={item.estado}
                                type="button"
                                onClick={() =>
                                    handleFiltroEstado(seleccionado ? '' : item.estado)
                                }
                                aria-pressed={seleccionado}
                                className={`
                                    flex items-center gap-3
                                    rounded-2xl border p-5 text-left
                                    shadow-sm transition-all
                                    ${conf.cardClass}
                                    ${seleccionado
                                        ? 'ring-2 ring-current ring-offset-2'
                                        : 'hover:-translate-y-0.5 hover:shadow-md'
                                    }
                                    focus-visible:outline focus-visible:outline-2
                                    focus-visible:outline-offset-2 focus-visible:outline-current
                                `}
                            >
                                <conf.Icon className="h-6 w-6 shrink-0 opacity-70" aria-hidden />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                                        {conf.label}
                                    </p>
                                    <p className="text-3xl font-bold tabular-nums">
                                        {item.cantidad}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </section>
            )}

            {/* ── Barra de búsqueda y filtros ────────────────────────────── */}
            <section
                aria-label="Filtros de búsqueda"
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                {/* Buscador */}
                {/* <label className="
                    flex flex-1 min-w-56 items-center gap-2.5
                    rounded-xl border border-slate-300 bg-white px-3.5 py-2.5
                    transition-colors
                    focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100
                ">
                    <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <input
                        type="search"
                        value={busquedaInput}
                        onChange={(e) => setBusquedaInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
                        placeholder="Código, marca, modelo, serie…"
                        className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                        aria-label="Buscar activos"
                    />
                </label> */}
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda} // 👈 Pasamos el nuevo handler aquí
                    placeholder="Código, marca, modelo, serie…"
                    ariaLabel="Buscar activos"
                    className="w-full sm:w-64"
                />

                {/* Filtro de estado */}
                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) =>
                            handleFiltroEstado(e.target.value as EstadoActivo | '')
                        }
                        className="
                            rounded-xl border border-slate-300 bg-white
                            py-2.5 pl-3.5 pr-8 text-sm text-slate-700
                            outline-none transition-colors
                            focus:border-blue-500 focus:ring-4 focus:ring-blue-100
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
                        rounded-xl bg-blue-600 px-4 py-2.5
                        text-sm font-semibold text-white shadow-sm
                        transition-colors hover:bg-blue-700
                        focus-visible:outline focus-visible:outline-2
                        focus-visible:outline-offset-2 focus-visible:outline-blue-600
                    "
                >
                    Buscar
                </button>

                {hayFiltrosActivos && (
                    <button
                        onClick={handleLimpiarFiltros}
                        className="text-sm font-medium text-slate-500 underline-offset-2 transition-colors hover:text-slate-800 hover:underline"
                    >
                        Limpiar filtros
                    </button>
                )}
            </section>

            {/* ── Estado: cargando ───────────────────────────────────────── */}
            {isLoading && (
                <div
                    role="status"
                    aria-label="Cargando inventario"
                    className="
                        flex h-64 items-center justify-center
                        rounded-2xl border border-slate-200 bg-white shadow-sm
                    "
                >
                    <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                </div>
            )}

            {/* ── Estado: error ──────────────────────────────────────────── */}
            {isError && (
                <div
                    role="alert"
                    className="
                        flex h-48 items-center justify-center gap-2.5
                        rounded-2xl border border-red-200 bg-red-50 text-red-700
                    "
                >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="text-sm font-medium">
                        Error al cargar el inventario. Verifica tu conexión.
                    </p>
                </div>
            )}

            {/* ── Tabla ──────────────────────────────────────────────────── */}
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
                                            className={`
                                                ${col.minWidth}
                                                px-5 py-3.5 text-left
                                                text-xs font-semibold
                                                uppercase tracking-wider
                                                text-slate-500
                                            `}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {activos.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={COLUMNAS.length}
                                            className="px-6 py-16 text-center text-sm text-slate-400"
                                        >
                                            No se encontraron activos con los filtros aplicados.
                                        </td>
                                    </tr>
                                ) : (
                                    activos.map((activo) => (
                                        <FilaActivo
                                            key={activo.id}
                                            activo={activo}
                                            onVerDetalle={() =>
                                                navigate(`/inventario/${activo.id}`)
                                            }
                                            onTrasladar={() => setActivoTraslado(activo)}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginación */}
                    {/* Paginación — componente reutilizable con elipsis y accesibilidad */}
                    {pagination && (
                        <div className="border-t border-slate-200 bg-slate-50 px-5">
                            <Paginador
                                paginaActual={pagination.page}
                                totalPaginas={pagination.totalPages}
                                totalRegistros={pagination.total}
                                limite={pagination.limit}
                                onCambiarPagina={handlePagina}
                                isLoading={isLoading}
                            />
                        </div>
                    )}
                </section>
            )}

            {/* ── Modales ────────────────────────────────────────────────── */}
            <ActivoFormModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
            />
            <TrasladoModal
                isOpen={!!activoTraslado}
                onClose={() => setActivoTraslado(null)}
                activo={activoTraslado}
            />
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponente: fila de la tabla
// ─────────────────────────────────────────────────────────────────────────────

interface FilaActivoProps {
    activo: ActivoEnLista;
    onVerDetalle: () => void;
    onTrasladar: () => void;
}

const FilaActivo = ({ activo, onVerDetalle, onTrasladar }: FilaActivoProps) => {
    const estadoConf = ESTADO_CONFIG[activo.estado];

    return (
        <tr className="group transition-colors hover:bg-slate-50">

            {/* Código patrimonial */}
            <td className="px-5 py-4 align-middle">
                <span className="font-mono text-sm font-semibold text-blue-600">
                    {activo.codigo_patrimonial}
                </span>
            </td>

            {/* Equipo: marca, modelo, serie, usuario */}
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {activo.marca} {activo.modelo}
                </p>
                {activo.numero_serie && (
                    <p className="mt-0.5 text-xs text-slate-400">
                        S/N: {activo.numero_serie}
                    </p>
                )}
                {activo.usuario_asignado && (
                    <p className="mt-0.5 text-xs text-slate-500">
                        → {activo.usuario_asignado.nombre}
                    </p>
                )}
            </td>

            {/* Categoría */}
            <td className="px-5 py-4 align-middle">
                {activo.categoria?.nombre ? (
                    <span className="
                        inline-flex items-center rounded-md
                        bg-slate-100 px-2.5 py-1
                        text-xs font-medium text-slate-600
                    ">
                        {activo.categoria.nombre}
                    </span>
                ) : (
                    <span className="text-sm text-slate-300">—</span>
                )}
            </td>

            {/* Área */}
            <td className="px-5 py-4 align-middle">
                <span className="text-sm text-slate-700">
                    {activo.area?.nombre ?? (
                        <span className="text-slate-300">—</span>
                    )}
                </span>
            </td>

            {/* Estado */}
            <td className="px-5 py-4 align-middle">
                <span className={`
                    inline-flex items-center rounded-full px-3 py-1
                    text-xs font-semibold
                    ${estadoConf.badgeClass}
                `}>
                    {estadoConf.label}
                </span>
            </td>

            {/* Contador de tickets */}
            <td className="px-5 py-4 text-center align-middle">
                {activo._count.tickets > 0 ? (
                    <span
                        aria-label={`${activo._count.tickets} ticket(s) abierto(s)`}
                        className="
                            inline-flex h-7 w-7 items-center justify-center
                            rounded-full bg-orange-100
                            text-xs font-bold text-orange-700
                        "
                    >
                        {activo._count.tickets}
                    </span>
                ) : (
                    <span className="text-sm text-slate-300" aria-label="Sin tickets">
                        —
                    </span>
                )}
            </td>

            {/* Acciones */}
            <td className="px-5 py-4 align-middle">
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={onVerDetalle}
                        title="Ver ficha completa"
                        aria-label={`Ver detalle de ${activo.marca} ${activo.modelo}`}
                        className="
                            inline-flex h-8 w-8 items-center justify-center
                            rounded-lg border border-slate-200 bg-white
                            text-slate-500 shadow-sm
                            transition-all
                            hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600
                            focus-visible:outline focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-blue-500
                        "
                    >
                        <Eye className="h-3.5 w-3.5" aria-hidden />
                    </button>

                    {activo.estado !== 'DE_BAJA' && (
                        <button
                            onClick={onTrasladar}
                            title="Registrar traslado"
                            aria-label={`Trasladar ${activo.marca} ${activo.modelo}`}
                            className="
                                inline-flex h-8 w-8 items-center justify-center
                                rounded-lg border border-slate-200 bg-white
                                text-slate-500 shadow-sm
                                transition-all
                                hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800
                                focus-visible:outline focus-visible:outline-2
                                focus-visible:outline-offset-2 focus-visible:outline-slate-500
                            "
                        >
                            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden />
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};