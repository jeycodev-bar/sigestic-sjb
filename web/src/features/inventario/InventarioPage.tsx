// web/src/features/inventario/InventarioPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Monitor, Plus, SlidersHorizontal,
    ArrowRightLeft, Eye, Package
} from 'lucide-react';

import { Paginador } from '../../components/ui/Paginador';
import { InputBusqueda } from '../../components/ui/InputBusqueda';
import {
    PageHeader, FilterBar, Button, StatusBadge, DataTable, SelectableStatCard,
    type DataTableColumn,
} from '../../components/ui';

import { useActivos, useEstadisticasInventario } from './hooks/useInventario';
import { ActivoFormModal } from './components/ActivoFormModal';
import { TrasladoModal } from './components/TrasladoModal';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';
import { vacioAIndefinido } from '../../utils/formulario.util';

import type { Activo, EstadoActivo } from './api/inventario.api';
import type { FiltrosActivo } from './api/inventario.api';

import { ESTADO_ACTIVO_CONFIG as ESTADO_CONFIG } from './inventario.presentation';

type ActivoEnLista = Activo & {
    _count: { tickets: number; mantenimientos: number };
};

type FiltrosPropiosInventario = Omit<FiltrosActivo, 'page' | 'limit'>;

/**
 * FIX (5) — rediseño de columnas para eliminar el scroll horizontal que
 * tapaba los botones de "Acciones":
 *  - "Equipo" y "Categoría" se fusionan en una sola columna (marca+modelo
 *    en la línea principal, categoría en una segunda línea sutil debajo),
 *    tal como ya lo resuelve Mantenimientos con equipo+código patrimonial.
 *    Elimina una columna completa (antes: 8 columnas → ahora: 7).
 *  - El badge de Estado pierde el ícono dentro de la tabla (se mantiene en
 *    las tarjetas de estadística, donde sí hay espacio) — recupera ~30px.
 *  - "Acciones" pasa de min-w-[110px] a min-w-[100px] pero ahora SÍ entra
 *    sin scroll porque se liberó una columna completa; los botones dejan
 *    de quedar pegados al borde.
 * Resultado: 7 columnas con anchos ajustados en vez de 8, sin perder
 * ninguna información — la categoría sigue visible, solo cambia de fila.
 */
const COLUMNAS: DataTableColumn[] = [
    { key: 'codigo', label: 'Código', minWidth: 'min-w-[120px]' },
    { key: 'equipo', label: 'Equipo / Categoría', minWidth: 'min-w-[230px]' },
    { key: 'area', label: 'Área', minWidth: 'min-w-[140px]' },
    { key: 'estado', label: 'Estado', minWidth: 'min-w-[130px]' },
    { key: 'tickets', label: 'Tickets', minWidth: 'min-w-[80px]', align: 'center' },
    { key: 'mttos', label: 'Mttos.', minWidth: 'min-w-[80px]', align: 'center' },
    { key: 'acciones', label: 'Acciones', minWidth: 'min-w-[100px]' },
];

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

    const hayFiltrosActivos = !!(filtros.busqueda ?? filtros.estado);

    // const handleBuscar = () => { actualizarFiltros({ busqueda: busquedaInput.trim() || undefined }); };
    const handleBuscar = () => { actualizarFiltros({ busqueda: vacioAIndefinido(busquedaInput.trim()) }); }

    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };

    const handleFiltroEstado = (estado: EstadoActivo | '') => { actualizarFiltros({ estado: estado || undefined }); };

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        limpiarFiltros();
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon={Monitor}
                title="Inventario TIC"
                description="Gestión del parque tecnológico municipal"
                actions={
                    user?.rol === 'ADMINISTRADOR' && (
                        <Button icon={Plus} responsiveWidth onClick={() => { setIsFormOpen(true); }}>
                            Registrar activo
                        </Button>
                    )
                }
            />

            {stats && (
                <section aria-label="Estadísticas de inventario" className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="col-span-2 sm:col-span-1 xl:col-span-1">
                        <SelectableStatCard
                            icon={Package}
                            tone="neutral"
                            label="Total activos"
                            value={stats.totalActivos}
                        />
                    </div>

                    {stats.porEstado.map((item) => {
                        const conf = ESTADO_CONFIG[item.estado];
                        return (
                            <SelectableStatCard
                                key={item.estado}
                                icon={conf.icon}
                                tone={conf.tone}
                                label={conf.label}
                                value={item.cantidad}
                                selected={filtros.estado === item.estado}
                                onClick={() => { handleFiltroEstado(filtros.estado === item.estado ? '' : item.estado); }}
                            />
                        );
                    })}
                </section>
            )}

            <FilterBar
                hasActiveFilters={hayFiltrosActivos}
                onClearFilters={handleLimpiarFiltros}
                isFetching={isFetching && !isLoading}
            >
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
                        onChange={(e) => { handleFiltroEstado(e.target.value as EstadoActivo | ''); }}
                        className="rounded-xl border border-ui-border bg-surface-main py-2.5 pl-3.5 pr-8 text-sm text-text-main outline-none transition-colors focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/20"
                        aria-label="Filtrar por estado"
                    >
                        <option value="">Todos los estados</option>
                        <option value="OPERATIVO">Operativo</option>
                        <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                        <option value="EN_ALMACEN">En almacén</option>
                        <option value="DE_BAJA">De baja</option>
                    </select>
                </div>

                {/* FIX (3): tamaño md, igual que "Registrar activo" — antes era size="sm" */}
                <Button size="md" onClick={handleBuscar}>
                    Buscar
                </Button>
            </FilterBar>

            <DataTable
                columns={COLUMNAS}
                data={activos}
                keyExtractor={(a) => a.id}
                isLoading={isLoading}
                isError={isError}
                isFetching={isFetching && !isLoading}
                errorMessage="Error al cargar el inventario. Verifica tu conexión."
                emptyTitle="No se encontraron activos"
                emptyDescription="Ningún activo coincide con los filtros aplicados."
                renderRow={(activo) => (
                    <FilaActivo
                        key={activo.id}
                        activo={activo}
                        onVerDetalle={() => navigate(`/inventario/${activo.id}`)}
                        onTrasladar={() => { setActivoTraslado(activo); }}
                    />
                )}
                footer={
                    paginationMeta && (
                        <Paginador
                            meta={paginationMeta}
                            onCambiarPagina={(p) => { pagination.goToPage(p, paginationMeta.totalPages); }}
                            isLoading={isLoading || isFetching}
                        />
                    )
                }
            />

            <ActivoFormModal
                key={isFormOpen ? 'nuevo' : 'cerrado'}
                isOpen={isFormOpen}
                onClose={() => { setIsFormOpen(false); }}
            />
            <TrasladoModal isOpen={!!activoTraslado} onClose={() => { setActivoTraslado(null); }} activo={activoTraslado} />
        </div>
    );
};

interface FilaActivoProps {
    activo: ActivoEnLista;
    onVerDetalle: () => void;
    onTrasladar: () => void;
}

const FilaActivo = ({ activo, onVerDetalle, onTrasladar }: FilaActivoProps) => (
    <tr className="group transition-colors hover:bg-surface-rowHover">
        <td className="px-4 py-4 align-middle">
            <div className="inline-block rounded-lg bg-brand-primary/10 px-2 py-1">
                <span className="font-mono text-xs font-semibold text-brand-primary">{activo.codigo_patrimonial}</span>
            </div>
        </td>

        {/* Equipo + Categoría fusionados: línea principal (marca/modelo) +
            línea secundaria sutil (categoría), igual que Mantenimientos ya
            hace con equipo/código. Libera una columna completa. */}
        <td className="px-4 py-4 align-middle">
            <p className="text-sm font-semibold leading-snug text-text-main">{activo.marca} {activo.modelo}</p>
            <p className="mt-0.5 text-xs text-text-muted">
                {activo.categoria?.nombre ?? <span className="text-text-placeholder">Sin categoría</span>}
            </p>
        </td>

        <td className="px-4 py-4 align-middle">
            <span className="text-sm text-text-main">{activo.area?.nombre ?? <span className="text-text-placeholder">—</span>}</span>
        </td>

        <td className="px-4 py-4 align-middle">
            <StatusBadge status={activo.estado} config={ESTADO_CONFIG} hideIcon />
        </td>

        <td className="px-4 py-4 text-center align-middle">
            {activo._count.tickets > 0 ? (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-700 dark:text-orange-400">
                    {activo._count.tickets}
                </span>
            ) : (
                <span className="text-sm text-text-placeholder">—</span>
            )}
        </td>
        <td className="px-4 py-4 text-center align-middle">
            {activo._count.mantenimientos > 0 ? (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-400">
                    {activo._count.mantenimientos}
                </span>
            ) : (
                <span className="text-sm text-text-placeholder">—</span>
            )}
        </td>

        <td className="px-3 py-4 align-middle">
            <div className="flex items-center gap-1.5">
                <Button variant="outline" tone="neutral" size="icon" icon={Eye} onClick={onVerDetalle} title="Ver detalle" aria-label="Ver detalle del activo" />
                {activo.estado !== 'DE_BAJA' && (
                    <Button variant="outline" tone="neutral" size="icon" icon={ArrowRightLeft} onClick={onTrasladar} title="Trasladar activo" aria-label="Trasladar activo" />
                )}
            </div>
        </td>
    </tr>
);
