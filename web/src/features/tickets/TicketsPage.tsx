// web/src/features/tickets/TicketsPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Ticket as TicketIcon } from 'lucide-react';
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
import {
    PageHeader, FilterBar, Button, DataTable, SyncStatusIndicator,
    type DataTableColumn,
} from '../../components/ui';

import type { AccionTicket } from './utils/ticketAcciones';
import type { Ticket, EstadoTicket } from './api/tickets.api';
import type { FiltrosTicketFrontend } from './api/tickets.api';

const COLUMNAS: DataTableColumn[] = [
    { key: 'ticket', label: 'Ticket' },
    { key: 'detalle', label: 'Detalle del problema' },
    { key: 'solicitante', label: 'Solicitante' },
    { key: 'prioridad', label: 'Prioridad' },
    { key: 'estado', label: 'Estado' },
    { key: 'acciones', label: 'Acciones' },
];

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

    const rol = (user?.rol ?? 'SOLICITANTE');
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

    const cerrarModal = () => { setModal(null); };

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

    const handleBuscar = () => { actualizarFiltros({ busqueda: busquedaInput.trim() || undefined }); };
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };
    // const handleFiltroEstado = (estado: string) => { actualizarFiltros({ estado: (estado as EstadoTicket) || undefined }); };
    const handleFiltroEstado = (estado: string) => {
        actualizarFiltros({ estado: estado === '' ? undefined : (estado as EstadoTicket) });
    };

    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    // const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.prioridad);
    const hayFiltrosActivos = Boolean(filtros.busqueda) || filtros.estado !== undefined || filtros.prioridad !== undefined;

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            <PageHeader
                icon={TicketIcon}
                title="Centro de Soporte"
                description="Gestión e incidencias operativas"
                actions={
                    <div className="flex w-full items-center gap-3 sm:w-auto">
                        <SyncStatusIndicator
                            isFetching={isFetching}
                            lastUpdatedLabel={dataUpdatedAt ? formatearHora(new Date(dataUpdatedAt)) : undefined}
                            onRefresh={refetchManual}
                        />
                        <Button icon={Plus} responsiveWidth onClick={() => { setModal({ tipo: 'crear' }); }}>
                            Nuevo Ticket
                        </Button>
                    </div>
                }
            />

            <FilterBar
                hasActiveFilters={hayFiltrosActivos}
                onClearFilters={handleLimpiarFiltros}
            >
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
                    onChange={(e) => { handleFiltroEstado(e.target.value); }}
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
            </FilterBar>

            <DataTable
                columns={COLUMNAS}
                data={tickets}
                keyExtractor={(t) => t.id}
                isLoading={isLoading}
                isError={isError}
                errorMessage="Ocurrió un error al cargar la información."
                emptyTitle="No se encontraron tickets"
                emptyDescription={hayFiltrosActivos ? 'Intenta con otros términos de búsqueda o limpia los filtros.' : 'Estás al día. No hay incidencias pendientes.'}
                renderRow={(ticket) => (
                    <FilaTicket
                        key={ticket.id}
                        ticket={ticket}
                        userId={user?.id ?? ''}
                        rol={rol}
                        onVerDetalle={() => navigate(`/tickets/${ticket.id}`)}
                        onAccion={handleAccion}
                        isMutating={isMutandoDirecto}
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

            <ModalShell isOpen={modal?.tipo === 'crear'} onClose={cerrarModal} titulo="Registrar Nuevo Ticket" maxWidth="max-w-3xl">
                <TicketForm
                    key={user?.id ?? 'sin-usuario'}
                    defaultAreaId={defaultAreaId}
                    defaultActivoId={defaultActivoId}
                    onSuccessCallback={cerrarModal}
                    onCancel={cerrarModal}
                />
            </ModalShell>

            <ResolverTicketModal
                isOpen={modal?.tipo === 'resolver'}
                onClose={cerrarModal}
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
                onClose={() => { setConfirmacion(null); }}
                onConfirm={confirmarAccionPendiente}
                mensaje={confirmacion?.accion.mensajeConfirmacion ?? ''}
                isPending={isMutandoDirecto}
            />
        </div>
    );
};
