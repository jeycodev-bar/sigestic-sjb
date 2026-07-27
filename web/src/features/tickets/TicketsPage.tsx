// web/src/features/tickets/TicketsPage.tsx
import { useMisActivos } from '../catalogos/hooks/useCatalogos';
import { useState } from 'react';
import {
    Plus, Ticket as TicketIcon, Loader2, AlertCircle, X,
    User, PlayCircle, CheckCircle2, Star, UserCheck,
    Clock, XCircle, RefreshCw, Wifi, Inbox, FilterX
} from 'lucide-react';
import {
    useTickets,
    useTomarTicket,
    useIniciarTrabajo,
    useReanudar,
} from './hooks/useTickets';
import { TicketForm } from './components/TicketForm';
import { ResolverTicketModal } from './components/ResolverTicketModal';
import { EvaluarTicketModal } from './components/EvaluarTicketModal';
import { AsignarTecnicoModal } from './components/AsignarTecnicoModal';
import { CambiarEstadoModal } from './components/CambiarEstadoModal';
import { Paginador } from '../../components/ui/Paginador'; // Ajusta la ruta según tu proyecto
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import type { Ticket, EstadoTicket, Prioridad } from '../../types';
import type { FiltrosTicketFrontend } from './api/tickets.api';

import { InputBusqueda } from '../../components/ui/InputBusqueda';

// ── Constantes ────────────────────────────────────────────────────────────────
const ESTADO_CONFIG: Record<EstadoTicket, { label: string; className: string }> = {
    PENDIENTE: { label: 'Pendiente', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    ASIGNADO: { label: 'Asignado', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    EN_PROGRESO: { label: 'En progreso', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    EN_ESPERA: { label: 'En espera', className: 'bg-amber-50 text-amber-700 border-amber-200' },
    RESUELTO: { label: 'Resuelto', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    CERRADO: { label: 'Completado', className: 'bg-slate-100 text-slate-600 border-slate-200' },
    CANCELADO: { label: 'Cancelado', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const PRIORIDAD_CONFIG: Record<Prioridad, { label: string; className: string; dot: string }> = {
    BAJA: { label: 'Baja', className: 'text-gray-600', dot: 'bg-gray-400' },
    MEDIA: { label: 'Media', className: 'text-amber-600', dot: 'bg-amber-400' },
    ALTA: { label: 'Alta', className: 'text-orange-600 font-medium', dot: 'bg-orange-500' },
    CRITICA: { label: 'Crítica', className: 'text-rose-600 font-bold', dot: 'bg-rose-600 animate-pulse' },
};

const COLUMNAS = ['Ticket', 'Detalle del problema', 'Solicitante', 'Prioridad', 'Estado', 'Acciones'] as const;

// ── Tipos locales ─────────────────────────────────────────────────────────────
type AccionModal =
    | { tipo: 'crear' }
    | { tipo: 'resolver'; ticket: Ticket }
    | { tipo: 'evaluar'; ticket: Ticket }
    | { tipo: 'asignar'; ticket: Ticket }
    | { tipo: 'espera'; ticket: Ticket }
    | { tipo: 'cancelar'; ticket: Ticket }
    | null;

// ── Componente principal ──────────────────────────────────────────────────────
export const TicketsPage = () => {
    const { user } = useAuth();



    // Dentro del componente TicketsPage, después de const { user } = useAuth():
    const { data: misActivos } = useMisActivos();

    // Activo pre-seleccionado: el asignado específicamente a este usuario.
    // Si el usuario tiene varios activos en el área, pre-seleccionamos el suyo.
    // Si ninguno le pertenece, defaultActivoId queda '' (Ninguno).
    const defaultActivoId = misActivos?.find(
        (a) => a.usuario_asignado_id === user?.id
    )?.id ?? '';

    const defaultAreaId = user?.area_id ?? '';



    const navigate = useNavigate();

    const [modal, setModal] = useState<AccionModal>(null);

    // Estados de filtrado y paginación en servidor
    const [filtros, setFiltros] = useState<FiltrosTicketFrontend>({ page: 1, limit: 20 });
    const [busquedaInput, setBusquedaInput] = useState('');

    const {
        data: resultado,
        isLoading,
        isError,
        isFetching,
        dataUpdatedAt,
        refetchManual,
    } = useTickets(filtros);

    const tickets = resultado?.data ?? [];
    const pagination = resultado?.pagination;

    // console.log("=== DEBUG TICKETS ===");
    // console.log("¿Qué tiene resultado?:", resultado);

    const tomarTicket = useTomarTicket();
    const iniciarTrabajo = useIniciarTrabajo('');
    const reanudar = useReanudar('');

    const cerrarModal = () => setModal(null);

    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const esTecnico = user?.rol === 'TECNICO' || esAdmin;

    // ── Handlers de Filtros ───────────────────────────────────────────────────
    const handleBuscar = () => {
        setFiltros((prev) => ({
            ...prev,
            busqueda: busquedaInput.trim() || undefined,
            page: 1,
        }));
    };

    // 💡CAMBIO 1: Agregamos la lógica Senior para limpiar la búsqueda de la API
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

    const handleFiltroEstado = (estado: string) => {
        setFiltros((prev) => ({
            ...prev,
            estado: estado as EstadoTicket || undefined,
            page: 1,
        }));
    };

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        setFiltros({ page: 1, limit: 20 });
    };

    const hayFiltrosActivos = !!(filtros.busqueda || filtros.estado || filtros.prioridad);

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">

            {/* Encabezado Enterprise */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
                        <div className="p-2 bg-blue-50 rounded-lg">
                            <TicketIcon className="h-6 w-6 text-blue-600" />
                        </div>
                        Centro de Soporte
                    </h1>
                    <div className="flex items-center gap-3 mt-1.5 ml-1">
                        <p className="text-sm text-slate-500 font-medium">
                            Gestión e incidencias operativas
                        </p>
                        <span className="text-gray-300">•</span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium bg-slate-50 px-2 py-1 rounded-md">
                            {isFetching ? (
                                <>
                                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-500" />
                                    <span>Sincronizando...</span>
                                </>
                            ) : (
                                <>
                                    <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                                    <span>
                                        Actualizado {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString('es-PE', {
                                            hour: '2-digit', minute: '2-digit'
                                        }) : '—'}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
                    {/* Barra de Búsqueda conectada a la API */}
                    {/* <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Buscar ticket o título..."
                            value={busquedaInput}
                            onChange={(e) => setBusquedaInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
                            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                        />
                    </div> */}
                    {/* CAMBIO 2: Tu nuevo componente Senior implementado */}
                    <InputBusqueda
                        value={busquedaInput}
                        onChange={setBusquedaInput}
                        onBuscar={handleBuscar}
                        onClear={handleClearBusqueda} // 👈 Pasamos el nuevo handler aquí
                        placeholder="Buscar ticket o título..."
                        ariaLabel="Buscar tickets"
                        className="w-full sm:w-64"
                    />

                    {/* Selector de Estado */}
                    <select
                        value={filtros.estado ?? ''}
                        onChange={(e) => handleFiltroEstado(e.target.value)}
                        className="w-full sm:w-40 py-2 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none bg-white text-slate-700"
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

                    {/* Botón para limpiar filtros (aparece solo si hay activos) */}
                    {hayFiltrosActivos && (
                        <button
                            onClick={handleLimpiarFiltros}
                            className="flex items-center justify-center p-2 text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors w-full sm:w-auto"
                            title="Limpiar filtros"
                        >
                            <FilterX className="h-4 w-4" />
                        </button>
                    )}

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            onClick={refetchManual}
                            disabled={isFetching}
                            className="flex items-center justify-center p-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors w-full sm:w-auto"
                            title="Forzar actualización"
                        >
                            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-blue-500' : ''}`} />
                        </button>

                        <button
                            onClick={() => setModal({ tipo: 'crear' })}
                            className="flex items-center justify-center gap-2 bg-primary text-white px-5 py-2 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm shadow-blue-600/20 font-medium text-sm w-full sm:w-auto"
                        >
                            <Plus className="h-4 w-4" />
                            Nuevo Ticket
                        </button>
                    </div>
                </div>
            </div>

            {/* Tabla de Datos */}
            {isLoading ? (
                <div className="flex flex-col justify-center items-center h-64 bg-white rounded-xl border border-gray-200 shadow-sm">
                    <Loader2 className="h-8 w-8 text-blue-600 animate-spin mb-4" />
                    <p className="text-sm text-gray-500 font-medium">Cargando bandeja de tickets...</p>
                </div>
            ) : isError ? (
                <div className="flex flex-col justify-center items-center h-48 bg-rose-50 rounded-xl border border-rose-200 text-rose-700 gap-3">
                    <AlertCircle className="h-8 w-8" />
                    <p className="font-medium">Ocurrió un error al cargar la información.</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <div className="overflow-x-auto flex-1">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    {COLUMNAS.map((col) => (
                                        <th
                                            key={col}
                                            className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider"
                                        >
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {tickets.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-6 py-16">
                                            <div className="flex flex-col items-center justify-center text-center">
                                                <div className="h-12 w-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                                                    <Inbox className="h-6 w-6 text-gray-400" />
                                                </div>
                                                <p className="text-gray-900 font-medium">No se encontraron tickets</p>
                                                <p className="text-sm text-gray-500 mt-1">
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
                                            esAdmin={esAdmin}
                                            esTecnico={esTecnico}
                                            onVerDetalle={() => navigate(`/tickets/${ticket.id}`)}
                                            onTomar={() => tomarTicket.mutate(ticket.id)}
                                            onAsignar={() => setModal({ tipo: 'asignar', ticket })}
                                            onIniciar={() => iniciarTrabajo.mutate(ticket.id)}
                                            onEspera={() => setModal({ tipo: 'espera', ticket })}
                                            onReanudar={() => reanudar.mutate(ticket.id)}
                                            onResolver={() => setModal({ tipo: 'resolver', ticket })}
                                            onEvaluar={() => setModal({ tipo: 'evaluar', ticket })}
                                            onCancelar={() => setModal({ tipo: 'cancelar', ticket })}
                                            isMutating={tomarTicket.isPending || iniciarTrabajo.isPending || reanudar.isPending}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginador */}
                    {/* {pagination && pagination.totalPages > 1 && ( */}
                    {pagination && (
                        <div className="border-t border-gray-100 px-4">
                            <Paginador
                                paginaActual={pagination.page}
                                totalPaginas={pagination.totalPages}
                                totalRegistros={pagination.total}
                                limite={pagination.limit}
                                onCambiarPagina={(p) => setFiltros((prev) => ({ ...prev, page: p }))}
                                isLoading={isLoading || isFetching}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* ── Modales ── */}
            {/* {modal?.tipo === 'crear' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in duration-200">
                        <button
                            onClick={cerrarModal}
                            className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full z-10 transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <TicketForm onSuccessCallback={cerrarModal} />
                    </div>
                </div>
            )} */}
            {modal?.tipo === 'crear' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in duration-200">
                        <button
                            onClick={cerrarModal}
                            className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full z-10 transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        {/* key={user?.id} garantiza que el formulario se remonta con los
                        defaultValues correctos cuando user está disponible.
                        Sin esto, si user era null al montar, defaultValues queda vacío
                        y no se actualiza aunque user cambie después. */}
                        <TicketForm
                            key={user?.id ?? 'sin-usuario'}
                            defaultAreaId={defaultAreaId}
                            defaultActivoId={defaultActivoId}
                            onSuccessCallback={cerrarModal}
                        />
                    </div>
                </div>
            )}

            <ResolverTicketModal isOpen={modal?.tipo === 'resolver'} onClose={cerrarModal} ticketId={modal?.tipo === 'resolver' ? modal.ticket.id : ''} />
            <EvaluarTicketModal isOpen={modal?.tipo === 'evaluar'} onClose={cerrarModal} ticketId={modal?.tipo === 'evaluar' ? modal.ticket.id : ''} />
            <AsignarTecnicoModal isOpen={modal?.tipo === 'asignar'} onClose={cerrarModal} ticket={modal?.tipo === 'asignar' ? modal.ticket : null} />
            <CambiarEstadoModal isOpen={modal?.tipo === 'espera'} onClose={cerrarModal} ticket={modal?.tipo === 'espera' ? modal.ticket : null} accion="espera" />
            <CambiarEstadoModal isOpen={modal?.tipo === 'cancelar'} onClose={cerrarModal} ticket={modal?.tipo === 'cancelar' ? modal.ticket : null} accion="cancelar" />
        </div>
    );
};

// ── Subcomponente: fila de la tabla ───────────────────────────────────────────
interface FilaTicketProps {
    ticket: Ticket;
    userId: string;
    esAdmin: boolean;
    esTecnico: boolean;
    onVerDetalle: () => void;
    onTomar: () => void;
    onAsignar: () => void;
    onIniciar: () => void;
    onEspera: () => void;
    onReanudar: () => void;
    onResolver: () => void;
    onEvaluar: () => void;
    onCancelar: () => void;
    isMutating: boolean;
}

const FilaTicket = ({
    ticket, userId, esAdmin, esTecnico,
    onVerDetalle, onTomar, onAsignar, onIniciar,
    onEspera, onReanudar, onResolver, onEvaluar, onCancelar, isMutating
}: FilaTicketProps) => {
    const estadoConf = ESTADO_CONFIG[ticket.estado];
    const prioridadConf = PRIORIDAD_CONFIG[ticket.prioridad];

    const esTecnicoAsignado = ticket.tecnico_id === userId;
    const esSolicitante = ticket.solicitante_id === userId;

    const acciones = {
        puedeTomarTicket: esTecnico && ticket.estado === 'PENDIENTE' && !ticket.tecnico_id,
        puedeAsignar: esAdmin && (ticket.estado === 'PENDIENTE' || ticket.estado === 'ASIGNADO'),
        puedeIniciar: esTecnicoAsignado && ticket.estado === 'ASIGNADO',
        puedePonerEnEspera: esTecnicoAsignado && ticket.estado === 'EN_PROGRESO',
        puedeReanudar: esTecnicoAsignado && ticket.estado === 'EN_ESPERA',
        puedeResolver: esTecnicoAsignado && ticket.estado === 'EN_PROGRESO',
        puedeEvaluar: esSolicitante && ticket.estado === 'RESUELTO',
        puedeCancelar: esAdmin && ticket.estado !== 'CERRADO' && ticket.estado !== 'CANCELADO',
    };

    const hayAcciones = Object.values(acciones).some(Boolean);

    return (
        <tr className="hover:bg-slate-100/80 transition-colors group">
            <td className="px-6 py-4 whitespace-nowrap">
                <button
                    onClick={onVerDetalle}
                    className="text-sm font-mono font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 px-2.5 py-1 rounded-md transition-colors"
                >
                    {ticket.numero_ticket}
                </button>
            </td>

            <td className="px-6 py-4">
                <p className="text-sm font-semibold text-slate-800 line-clamp-1 mb-0.5">
                    {ticket.titulo}
                </p>
                <p className="text-xs text-slate-500 font-medium">
                    {ticket.categoria?.nombre ?? 'Sin categoría'}
                </p>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-slate-500" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-800">
                            {ticket.solicitante?.nombre ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                            {ticket.area?.nombre ?? '—'}
                        </p>
                    </div>
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${prioridadConf.dot}`} />
                    <span className={`text-sm ${prioridadConf.className}`}>
                        {prioridadConf.label}
                    </span>
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex flex-col items-start gap-1">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${estadoConf.className}`}>
                        {estadoConf.label}
                    </span>
                    {ticket.tecnico && (
                        <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                            <UserCheck className="h-3 w-3" />
                            {ticket.tecnico.nombre}
                        </p>
                    )}
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                {!hayAcciones ? (
                    <span className="text-sm text-gray-400 italic font-medium">—</span>
                ) : (
                    <div className="flex flex-wrap items-center gap-0.5 opacity-90 group-hover:opacity-100 transition-opacity">
                        {acciones.puedeTomarTicket && <ActionBtn onClick={onTomar} disabled={isMutating} icon={PlayCircle} label="Atender" theme="blue" />}
                        {acciones.puedeAsignar && <ActionBtn onClick={onAsignar} disabled={isMutating} icon={UserCheck} label="Asignar" theme="indigo" />}
                        {acciones.puedeIniciar && <ActionBtn onClick={onIniciar} disabled={isMutating} icon={PlayCircle} label="Iniciar" theme="blue" />}
                        {acciones.puedePonerEnEspera && <ActionBtn onClick={onEspera} disabled={isMutating} icon={Clock} label="En espera" theme="amber" />}
                        {acciones.puedeReanudar && <ActionBtn onClick={onReanudar} disabled={isMutating} icon={RefreshCw} label="Reanudar" theme="blue" />}
                        {acciones.puedeResolver && <ActionBtn onClick={onResolver} disabled={isMutating} icon={CheckCircle2} label="Resolver" theme="emerald" />}
                        {acciones.puedeEvaluar && <ActionBtn onClick={onEvaluar} disabled={false} icon={Star} label="Evaluar" theme="amber" />}
                        {acciones.puedeCancelar && <ActionBtn onClick={onCancelar} disabled={isMutating} icon={XCircle} label="Cancelar" theme="rose" />}
                    </div>
                )}
            </td>
        </tr>
    );
};

// ── Micro-componente: botón de acción ─────────────────────────────────────────
interface ActionBtnProps {
    onClick: () => void;
    disabled: boolean;
    icon: React.ElementType;
    label: string;
    theme: 'blue' | 'indigo' | 'amber' | 'emerald' | 'rose';
}

const ActionBtn = ({ onClick, disabled, icon: Icon, label, theme }: ActionBtnProps) => {
    const themes = {
        blue: 'text-blue-600 hover:bg-blue-50 hover:border-blue-200',
        indigo: 'text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200',
        amber: 'text-amber-600 hover:bg-amber-50 hover:border-amber-200',
        emerald: 'text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200',
        rose: 'text-rose-600 hover:bg-rose-50 hover:border-rose-200',
    };

    return (
        <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            disabled={disabled}
            className={`flex items-center gap-0.5 px-2.5 py-1.5 text-[13px] font-semibold border border-transparent rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${themes[theme]}`}
            title={label}
        >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline-block">{label}</span>
        </button>
    );
};