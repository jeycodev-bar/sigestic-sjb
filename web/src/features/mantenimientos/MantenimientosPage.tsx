// web/src/features/mantenimientos/MantenimientosPage.tsx
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Wrench, Plus, Filter,
    PlayCircle, CheckCircle2, XCircle,
    Calendar, User, FolderCheck, CircleCheckBig,
} from 'lucide-react';
import { useMantenimientos } from './hooks/useMantenimientos';

import { MantenimientoFormModal } from './components/MantenimientoFormModal';
import { FinalizarMantenimientoModal } from './components/FinalizarMantenimientoModal';
import { CancelarMantenimientoModal } from './components/CancelarMantenimientoModal';
import { Paginador } from '../../components/ui/Paginador';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';
import type { Mantenimiento, EstadoMantenimiento, TipoMantenimiento } from './api/mantenimiento.api';
import type { FiltrosMantenimiento } from './api/mantenimiento.api';
import { InputBusqueda } from '../../components/ui/InputBusqueda';
import { formatearFechaHora } from '../../utils/formato.util';
import {
    PageHeader, FilterBar, Button, StatusBadge, DataTable,
    type DataTableColumn,
} from '../../components/ui';
import { useAccionesMantenimiento } from './hooks/useAccionesMantenimiento';
import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';
import { vacioAIndefinido } from '../../utils/formulario.util';

import { ESTADO_MANTENIMIENTO_CONFIG as ESTADO_CONFIG, TIPO_MANTENIMIENTO_CONFIG as TIPO_CONFIG } from './mantenimiento.presentation';

const COLUMNAS: DataTableColumn[] = [
    { key: 'equipo', label: 'Equipo', minWidth: 'min-w-[220px]' },
    { key: 'tipo', label: 'Tipo', minWidth: 'min-w-[120px]' },
    { key: 'tecnico', label: 'Técnico', minWidth: 'min-w-[150px]' },
    { key: 'fecha', label: 'Fecha', minWidth: 'min-w-[150px]' },
    { key: 'estado', label: 'Estado', minWidth: 'min-w-[130px]' },
    { key: 'acciones', label: 'Acciones', minWidth: 'min-w-[180px]' },
];

type FiltrosPropiosMantenimiento = Omit<FiltrosMantenimiento, 'page' | 'limit'>;

export const MantenimientosPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
        useFiltrosPaginados<FiltrosPropiosMantenimiento>({}, { initialLimit: 20 });

    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [mantenimientoAFinalizar, setMantenimientoAFinalizar] = useState<Mantenimiento | null>(null);
    const [mantenimientoACancelar, setMantenimientoACancelar] = useState<Mantenimiento | null>(null);

    const { data: resultado, isLoading, isError, isFetching } = useMantenimientos(filtros);
    const {
        mantenimientoAIniciar,
        solicitarIniciar,
        cancelarSolicitudIniciar,
        confirmarIniciar,
        isPending: isIniciarPending,
    } = useAccionesMantenimiento();

    const mantenimientos = resultado?.data ?? [];
    const paginationMeta = resultado?.pagination ?? null;

    const handleBuscar = () => { actualizarFiltros({ busqueda: busquedaInput.trim() || undefined }); };
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };

    // const handleFiltroEstado = (estado: EstadoMantenimiento | '') => { actualizarFiltros({ estado: estado || undefined }); };
    // const handleFiltroTipo = (tipo: TipoMantenimiento | '') => { actualizarFiltros({ tipo: tipo || undefined }); };
    const handleFiltroEstado = (estado: EstadoMantenimiento | '') => { actualizarFiltros({ estado: vacioAIndefinido(estado) }); };
    const handleFiltroTipo = (tipo: TipoMantenimiento | '') => { actualizarFiltros({ tipo: vacioAIndefinido(tipo) }); };

    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    const puedeCrear = user?.rol === 'ADMINISTRADOR';

    // const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.tipo);
    const hayFiltrosActivos = Boolean(filtros.busqueda) || filtros.estado !== undefined || filtros.tipo !== undefined;

    return (
        <div className="space-y-6">
            <PageHeader
                icon={Wrench}
                title="Mantenimientos"
                description="Gestión de mantenimientos preventivos y correctivos"
                actions={
                    puedeCrear && (
                        <Button icon={Plus} responsiveWidth onClick={() => { setIsFormOpen(true); }}>
                            Programar mantenimiento
                        </Button>
                    )
                }
            />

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
                    placeholder="Equipo, código patrimonial, técnico..."
                    ariaLabel="Buscar mantenimientos"
                    className="w-full sm:w-64"
                />

                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) => { handleFiltroEstado(e.target.value as EstadoMantenimiento | ''); }}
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
                    onChange={(e) => { handleFiltroTipo(e.target.value as TipoMantenimiento | ''); }}
                    className="rounded-xl border border-ui-border bg-surface-main py-2.5 pl-3.5 pr-8 text-sm text-text-main outline-none transition-colors focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/20"
                    aria-label="Filtrar por tipo"
                >
                    <option value="">Todos los tipos</option>
                    <option value="PREVENTIVO">Preventivo</option>
                    <option value="CORRECTIVO">Correctivo</option>
                </select>

                <Button size="md" onClick={handleBuscar}>
                    Buscar
                </Button>
            </FilterBar>

            <DataTable
                columns={COLUMNAS}
                data={mantenimientos}
                keyExtractor={(m) => m.id}
                isLoading={isLoading}
                isError={isError}
                isFetching={isFetching && !isLoading}
                errorMessage="Error al cargar los mantenimientos. Verifica tu conexión."
                emptyTitle="No se encontraron mantenimientos"
                emptyDescription={hayFiltrosActivos ? 'Intenta con otros filtros o limpia la búsqueda.' : 'No hay mantenimientos registrados aún.'}
                renderRow={(m) => (
                    <FilaMantenimiento
                        key={m.id}
                        mantenimiento={m}
                        usuarioId={user?.id ?? ''}
                        usuarioRol={user?.rol ?? 'SOLICITANTE'}
                        onVerDetalle={() => navigate(`/mantenimientos/${m.id}`)}
                        // onIniciar={() => handleIniciar(m.id)}
                        onIniciar={() => { solicitarIniciar(m); }}
                        onFinalizar={() => { setMantenimientoAFinalizar(m); }}
                        onCancelar={() => { setMantenimientoACancelar(m); }}
                        // isMutating={cambiarEstado.isPending}
                        isMutating={isIniciarPending}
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

            <MantenimientoFormModal
                isOpen={isFormOpen}
                onClose={() => { setIsFormOpen(false); }}
            />

            <CancelarMantenimientoModal
                isOpen={!!mantenimientoACancelar}
                onClose={() => { setMantenimientoACancelar(null); }}
                mantenimiento={mantenimientoACancelar}
            />

            <FinalizarMantenimientoModal
                isOpen={!!mantenimientoAFinalizar}
                onClose={() => { setMantenimientoAFinalizar(null); }}
                mantenimiento={mantenimientoAFinalizar}
            />

            <ConfirmActionModal
                isOpen={!!mantenimientoAIniciar}
                onClose={cancelarSolicitudIniciar}
                onConfirm={confirmarIniciar}
                titulo="Iniciar mantenimiento"
                mensaje="¿Confirmas que deseas iniciar la ejecución de este mantenimiento?"
                isPending={isIniciarPending}
                labelConfirmar="Iniciar"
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
    const esTecnicoAsignado = m.tecnico.id === usuarioId;
    const esAdmin = usuarioRol === 'ADMINISTRADOR';

    // Accesibilidad: la fila navega al detalle con click Y con teclado
    // (Enter / Espacio) — el markup original solo tenía onClick, sin
    // role/tabIndex/onKeyDown, invisible para navegación por teclado.
    const handleKeyDown = (e: KeyboardEvent<HTMLTableRowElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onVerDetalle();
        }
    };

    return (
        <tr
            onClick={onVerDetalle}
            onKeyDown={handleKeyDown}
            role="button"
            tabIndex={0}
            className="group cursor-pointer transition-colors hover:bg-surface-rowHover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
        >
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold text-text-main leading-snug">{m.activo.marca} {m.activo.modelo}</p>
                <p className="mt-0.5 text-xs font-mono text-text-muted">{m.activo.codigo_patrimonial}</p>
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <StatusBadge status={m.tipo} config={TIPO_CONFIG} />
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
                <StatusBadge status={m.estado} config={ESTADO_CONFIG} />
            </td>

            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                    {m.estado === 'PROGRAMADO' && esTecnicoAsignado && (
                        <Button
                            variant="outline"
                            tone="blue"
                            size="sm"
                            icon={PlayCircle}
                            disabled={isMutating}
                            onClick={(e) => { e.stopPropagation(); onIniciar(); }}
                        >
                            Iniciar
                        </Button>
                    )}

                    {m.estado === 'EN_EJECUCION' && (esTecnicoAsignado || esAdmin) && (
                        <Button
                            variant="outline"
                            tone="emerald"
                            size="sm"
                            icon={CheckCircle2}
                            disabled={isMutating}
                            onClick={(e) => { e.stopPropagation(); onFinalizar(); }}
                        >
                            Finalizar
                        </Button>
                    )}

                    {(m.estado === 'PROGRAMADO' || m.estado === 'EN_EJECUCION') && esAdmin && (
                        <Button
                            variant="outline"
                            tone="rose"
                            size="sm"
                            icon={XCircle}
                            disabled={isMutating}
                            onClick={(e) => { e.stopPropagation(); onCancelar(); }}
                        >
                            Cancelar
                        </Button>
                    )}

                    {m.estado !== 'PROGRAMADO' && m.estado !== 'EN_EJECUCION' && (
                        <CircleCheckBig className="h-5 w-5 text-emerald-500" />
                    )}
                </div>
            </td>
        </tr>
    );
};
