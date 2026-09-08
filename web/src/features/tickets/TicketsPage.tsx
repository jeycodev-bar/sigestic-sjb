// web/src/features/tickets/TicketsPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Ticket as TicketIcon, Loader2, AlertCircle, RefreshCw, Wifi, Inbox, FilterX } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';
import { useMisActivos } from '../catalogos/hooks/useCatalogos';
import { useTickets, useTomarTicket, useIniciarTrabajo, useReanudar } from './hooks/useTickets';
import { formatearHora } from '../../utils/formato.util';

import { TicketForm } from './components/TicketForm';
import { ResolverTicketModal } from './components/ResolverTicketModal';
import { EvaluarTicketModal } from './components/EvaluarTicketModal';
import { AsignarTecnicoModal } from './components/AsignarTecnicoModal';
import { CambiarEstadoModal } from './components/CambiarEstadoModal';
import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';
import { FilaTicket } from './components/FilaTicket';
import { ModalShell } from '../../components/ui/ModalShell';
import { Paginador } from '../../components/ui/Paginador';
import { InputBusqueda } from '../../components/ui/InputBusqueda';

import type { AccionTicket, RolFrontend } from './utils/ticketAcciones';
import type { Ticket, EstadoTicket } from '../../types';
import type { FiltrosTicketFrontend } from './api/tickets.api';

const COLUMNAS = ['Ticket', 'Detalle del problema', 'Solicitante', 'Prioridad', 'Estado', 'Acciones'] as const;

type FiltrosPropiosTicket = Omit<FiltrosTicketFrontend, 'page' | 'limit'>;

type AccionModal =
    | { tipo: 'crear' }
    | { tipo: 'resolver'; ticket: Ticket }
    | { tipo: 'evaluar'; ticket: Ticket }
    | { tipo: 'asignar'; ticket: Ticket; modo: 'asignar' | 'reasignar' }
    | { tipo: 'espera'; ticket: Ticket }
    | { tipo: 'cancelar'; ticket: Ticket }
    | null;

interface ConfirmacionPendiente {
    ticket: Ticket;
    accion: AccionTicket;
}

export const TicketsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { data: misActivos } = useMisActivos();

    const defaultActivoId = misActivos?.find((a) => a.usuario_asignado_id === user?.id)?.id ?? '';
    const defaultAreaId = user?.area_id ?? '';

    const rol = (user?.rol ?? 'SOLICITANTE') as RolFrontend;
    const esAdmin = rol === 'ADMINISTRADOR';

    const [modal, setModal] = useState<AccionModal>(null);
    const [confirmacion, setConfirmacion] = useState<ConfirmacionPendiente | null>(null);
    const [busquedaInput, setBusquedaInput] = useState('');
    const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
        useFiltrosPaginados<FiltrosPropiosTicket>({}, { initialLimit: 20 });

    const { data: resultado, isLoading, isError, isFetching, dataUpdatedAt, refetchManual } = useTickets(filtros);

    const tickets = resultado?.data ?? [];
    const paginationMeta = resultado?.pagination ?? null;

    const tomar = useTomarTicket();
    const iniciar = useIniciarTrabajo();
    const reanudar = useReanudar();
    const isMutandoDirecto = tomar.isPending || iniciar.isPending || reanudar.isPending;

    const cerrarModal = () => setModal(null);

    const handleAccion = (ticket: Ticket, accion: AccionTicket) => {
        if (accion.requiereConfirmacion) {
            setConfirmacion({ ticket, accion });
            return;
        }
        switch (accion.tipo) {
            case 'resolver': setModal({ tipo: 'resolver', ticket }); break;
            case 'poner-espera': setModal({ tipo: 'espera', ticket }); break;
            case 'evaluar': setModal({ tipo: 'evaluar', ticket }); break;
            case 'asignar': setModal({ tipo: 'asignar', ticket, modo: 'asignar' }); break;
            case 'reasignar': setModal({ tipo: 'asignar', ticket, modo: 'reasignar' }); break;
            case 'cancelar': setModal({ tipo: 'cancelar', ticket }); break;
            default: break;
        }
    };

    const confirmarAccionPendiente = () => {
        if (!confirmacion) return;
        const { ticket, accion } = confirmacion;
        // if (accion.tipo === 'tomar') tomar.mutate(ticket.id);
        // if (accion.tipo === 'iniciar') iniciar.mutate(ticket.id);
        // if (accion.tipo === 'reanudar') reanudar.mutate(ticket.id);

        if (accion.tipo === 'tomar') {
            tomar.mutate(ticket.id,
                { onSuccess: () => toast.success('Ticket asignado a ti', { description: ticket.numero_ticket }) });
        }
        if (accion.tipo === 'iniciar') {
            iniciar.mutate(ticket.id,
                { onSuccess: () => toast.success('Atención iniciada', { description: ticket.numero_ticket }) });
        }
        if (accion.tipo === 'reanudar') {
            reanudar.mutate(ticket.id,
                { onSuccess: () => toast.success('Ticket reanudado', { description: ticket.numero_ticket }) });
        }

        setConfirmacion(null);
    };

    const handleBuscar = () => actualizarFiltros({ busqueda: busquedaInput.trim() || undefined });
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };
    const handleFiltroEstado = (estado: string) => actualizarFiltros({ estado: (estado as EstadoTicket) || undefined });
    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.prioridad);

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-surface-main p-5 rounded-xl border border-ui-border shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-text-main flex items-center gap-2.5">
                        <div className="p-2 bg-brand-primary/10 rounded-lg">
                            <TicketIcon className="h-6 w-6 text-brand-primary" />
                        </div>
                        Centro de Soporte
                    </h1>
                    <div className="flex items-center gap-3 mt-1.5 ml-1">
                        <p className="text-sm text-text-muted font-medium">Gestión e incidencias operativas</p>
                        <span className="text-ui-border">•</span>
                        <div className="flex items-center gap-1.5 text-xs text-text-muted font-medium bg-surface-muted px-2 py-1 rounded-md">
                            {isFetching ? (
                                <>
                                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-brand-primary" />
                                    <span>Sincronizando...</span>
                                </>
                            ) : (
                                <>
                                    <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                                    <span>Actualizado {dataUpdatedAt ? formatearHora(new Date(dataUpdatedAt)) : '—'}</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
                    <InputBusqueda
                        value={busquedaInput}
                        onChange={setBusquedaInput}
                        onBuscar={handleBuscar}
                        onClear={handleClearBusqueda}
                        placeholder="Buscar ticket o título..."
                        ariaLabel="Buscar tickets"
                        className="w-full sm:w-64"
                    />

                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) => handleFiltroEstado(e.target.value)}
                        className="w-full sm:w-40 py-2 px-3 text-sm border border-ui-border rounded-lg focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all outline-none bg-surface-main text-text-main"
                    >
                        <option value="">Todos los estados</option>
                        <option value="PENDIENTE">Pendiente</option>
                        <option value="ASIGNADO">Asignado</option>
                        <option value="EN_PROGRESO">En progreso</option>
                        <option value="EN_ESPERA">En espera</option>
                        <option value="RESUELTO">Resuelto</option>
                        <option value="CERRADO">Completado</option>
                        <option value="CANCELADO">Cancelado</option>
                    </select>

                    {hayFiltrosActivos && (
                        <button
                            onClick={handleLimpiarFiltros}
                            className="flex items-center justify-center p-2 text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-lg hover:bg-rose-500/20 transition-colors w-full sm:w-auto"
                            title="Limpiar filtros"
                        >
                            <FilterX className="h-4 w-4" />
                        </button>
                    )}

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            onClick={refetchManual}
                            disabled={isFetching}
                            className="flex items-center justify-center p-2 text-text-muted border border-ui-border rounded-lg hover:bg-surface-hover disabled:opacity-50 transition-colors w-full sm:w-auto"
                            title="Forzar actualización"
                        >
                            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-brand-primary' : ''}`} />
                        </button>

                        {/* <button
                            onClick={() => setModal({ tipo: 'crear' })}
                            className="flex items-center justify-center gap-2 bg-brand-primary text-white px-5 py-2 rounded-lg shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 font-medium text-sm w-full sm:w-auto"
                        >
                            <Plus className="h-4 w-4" />
                            Nuevo Ticket
                        </button> */}
                        <button
                            onClick={() => setModal({ tipo: 'crear' })}
                            className="btn flex items-center justify-center gap-2 px-5 py-2.5 font-medium 
                            hover:scale-105 text-sm w-full sm:w-auto"
                        >
                            <Plus className="h-4 w-4" />
                            Nuevo Ticket
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="flex flex-col justify-center items-center h-64 bg-surface-main rounded-xl border border-ui-border shadow-sm">
                    <Loader2 className="h-8 w-8 text-brand-primary animate-spin mb-4" />
                    <p className="text-sm text-text-muted font-medium">Cargando bandeja de tickets...</p>
                </div>
            ) : isError ? (
                <div className="flex flex-col justify-center items-center h-48 bg-rose-500/5 rounded-xl border border-rose-500/20 text-rose-700 dark:text-rose-400 gap-3">
                    <AlertCircle className="h-8 w-8" />
                    <p className="font-medium">Ocurrió un error al cargar la información.</p>
                </div>
            ) : (
                <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden flex flex-col">
                    <div className="overflow-x-auto flex-1">
                        <table className="min-w-full divide-y divide-ui-divider">
                            <thead>
                                <tr className="border-b border-ui-border">
                                    {COLUMNAS.map((col) => (
                                        <th key={col} className="px-6 py-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider">
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ui-divider">
                                {tickets.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-6 py-16">
                                            <div className="flex flex-col items-center justify-center text-center">
                                                <div className="h-12 w-12 bg-surface-muted rounded-full flex items-center justify-center mb-3">
                                                    <Inbox className="h-6 w-6 text-text-placeholder" />
                                                </div>
                                                <p className="text-text-main font-medium">No se encontraron tickets</p>
                                                <p className="text-sm text-text-muted mt-1">
                                                    {hayFiltrosActivos ? 'Intenta con otros términos de búsqueda o limpia los filtros.' : 'Estás al día. No hay incidencias pendientes.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    tickets.map((ticket) => (
                                        <FilaTicket
                                            key={ticket.id}
                                            ticket={ticket}
                                            userId={user?.id ?? ''}
                                            rol={rol}
                                            onVerDetalle={() => navigate(`/tickets/${ticket.id}`)}
                                            onAccion={handleAccion}
                                            isMutating={isMutandoDirecto}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {paginationMeta && tickets.length > 0 && (
                        <div className="border-t border-ui-border bg-surface-muted px-5 py-3">
                            <Paginador
                                meta={paginationMeta}
                                onCambiarPagina={(p) => pagination.goToPage(p, paginationMeta?.totalPages)}
                                isLoading={isLoading || isFetching}
                            />
                        </div>
                    )}
                </div>
            )}

            <ModalShell isOpen={modal?.tipo === 'crear'} onClose={cerrarModal} titulo="Registrar Nuevo Ticket" maxWidth="max-w-3xl">
                <TicketForm
                    key={user?.id ?? 'sin-usuario'}
                    defaultAreaId={defaultAreaId}
                    defaultActivoId={defaultActivoId}
                    onSuccessCallback={cerrarModal}
                />
            </ModalShell>

            <ResolverTicketModal
                isOpen={modal?.tipo === 'resolver'}
                onClose={cerrarModal}
                // ticketId={modal?.tipo === 'resolver' ? modal.ticket.id : ''}
                ticket={modal?.tipo === 'resolver' ? modal.ticket : null}
            />

            <EvaluarTicketModal
                isOpen={modal?.tipo === 'evaluar'}
                onClose={cerrarModal}
                ticketId={modal?.tipo === 'evaluar' ? modal.ticket.id : ''}
            />

            {esAdmin && (
                <AsignarTecnicoModal
                    isOpen={modal?.tipo === 'asignar'}
                    onClose={cerrarModal}
                    ticket={modal?.tipo === 'asignar' ? modal.ticket : null}
                    modo={modal?.tipo === 'asignar' ? modal.modo : 'asignar'}
                />
            )}

            <CambiarEstadoModal
                isOpen={modal?.tipo === 'espera'}
                onClose={cerrarModal}
                ticket={modal?.tipo === 'espera' ? modal.ticket : null}
                accion="espera"
            />

            <CambiarEstadoModal
                isOpen={modal?.tipo === 'cancelar'}
                onClose={cerrarModal}
                ticket={modal?.tipo === 'cancelar' ? modal.ticket : null}
                accion="cancelar"
            />

            <ConfirmActionModal
                isOpen={!!confirmacion}
                onClose={() => setConfirmacion(null)}
                onConfirm={confirmarAccionPendiente}
                mensaje={confirmacion?.accion.mensajeConfirmacion ?? ''}
                isPending={isMutandoDirecto}
            />
        </div>
    );
};