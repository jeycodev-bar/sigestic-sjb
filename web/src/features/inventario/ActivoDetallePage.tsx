// web/src/features/inventario/ActivoDetallePage.tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Monitor, MapPin, User, Calendar,
    Newspaper, Coins, Ticket as TicketIcon, Wrench,
    ArrowRightLeft, CheckCircle2,
    FileEdit, UserPlus, Pencil, Network
} from 'lucide-react';
import type { OrigenNavegacion } from '../../types/navegacion';
import { useActivoDetalle } from './hooks/useInventario';
import { useAuth } from '../../hooks/useAuth';
import { AsignarUsuarioModal } from './components/AsignarUsuarioModal';
import { CambiarEstadoActivoModal } from './components/CambiarEstadoActivoModal';
import { ActivoFormModal } from './components/ActivoFormModal';
import { ImagenActivoUploader } from './components/ImagenActivoUploader';
import { ContextDropdown, type DropdownItem } from '../../components/ui/ContextDropdown';
import type { TicketOrigenNavegacion } from '../tickets/TicketDetallePage';
// import type { EstadoTicket, Prioridad } from '../../types';

import { formatearFechaCorta, formatearFechaNumerica, formatearFechaHora, formatearMoneda } from '../../utils/formato.util';

// import { BackLink, DetailField, HistorySection, NavigableRow, StatusBadge, type StatusConfigEntry } from '../../components/main';
import { BackLink, DetailField, DetailHeaderCard, DetailPageStatus, HistorySection, NavigableRow, StatusBadge } from '../../components/ui';

import { ESTADO_ACTIVO_CONFIG } from './inventario.presentation';
import { ESTADO_MANTENIMIENTO_CONFIG, TIPO_MANTENIMIENTO_CONFIG } from '../mantenimientos/mantenimiento.presentation';
import { ESTADO_TICKET_CONFIG, PRIORIDAD_CONFIG } from '../tickets/ticket.presentation';

// ── COMPONENTE PRINCIPAL ──────────────────────────────────────────────────────

export const ActivoDetallePage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const { data: activo, isLoading, isError } = useActivoDetalle(id ?? '');

    const [isAsignarOpen, setAsignarOpen] = useState(false);
    const [estadoModalOpen, setEstadoModalOpen] = useState(false);
    const [editarOpen, setEditarOpen] = useState(false);

    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const esTecnicoOAdmin = user?.rol === 'ADMINISTRADOR' || user?.rol === 'TECNICO';

    if (isLoading || isError || !activo) {
        return (
            <DetailPageStatus
                isLoading={isLoading}
                isError={isError || !activo}
                errorMessage="No se pudo cargar la información del activo"
                backLabel="Volver al inventario"
                onBack={() => navigate('/inventario')}
            />
        );
    }

    const accionesGestion: DropdownItem[] = [
        ...(esAdmin ? [{ label: 'Editar información', icon: Pencil, onClick: () => { setEditarOpen(true); } }] : []),
        ...(esTecnicoOAdmin ? [{ label: 'Cambiar estado del activo', icon: FileEdit, onClick: () => { setEstadoModalOpen(true); } }] : []),
    ];

    const accionesCustodia: DropdownItem[] = [
        {
            label: activo.usuario_asignado ? 'Modificar responsable' : 'Asignar responsable',
            icon: UserPlus,
            onClick: () => { setAsignarOpen(true); },
        },
    ];

    const irAlTicket = (ticketId: string) => {
        navigate(`/tickets/${ticketId}`, {
            state: {
                from: `/inventario/${activo.id}`,
                fromLabel: 'Volver al equipo',
            } satisfies TicketOrigenNavegacion,
        });
    };

    const irAlMantenimiento = (mantenimientoId: string) => {
        navigate(`/mantenimientos/${mantenimientoId}`, {
            state: {
                from: `/inventario/${activo.id}`,
                fromLabel: 'Volver al equipo',
            } satisfies OrigenNavegacion,
        });
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">

            <BackLink label="Volver al inventario" onClick={() => navigate('/inventario')} />

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">

                {/* Header Principal*/}
                <DetailHeaderCard
                    icon={
                        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-brand-primary/10">
                            <Monitor className="h-7 w-7 text-brand-primary" />
                        </div>
                    }
                    meta={<p className="mb-0.5 text-xs font-mono text-text-muted">{activo.codigo_patrimonial}</p>}
                    title={<>{activo.marca} {activo.modelo}</>}
                    subtitle={activo.nombre && <p className="mt-0.5 text-sm text-text-muted">{activo.nombre}</p>}
                    status={
                        <>
                            <StatusBadge status={activo.estado} config={ESTADO_ACTIVO_CONFIG} hideIcon dot size="md" />
                            {activo.estado !== 'DE_BAJA' && accionesGestion.length > 0 && (
                                <ContextDropdown items={accionesGestion} ariaLabel="Gestionar activo" />
                            )}
                        </>
                    }
                />

                {/* Sección Multimedia */}
                <div className="p-6 border-b border-ui-divider bg-surface-muted/40 flex justify-center items-center">
                    <div className="w-full max-w-xl bg-surface-main rounded-xl p-2 border border-ui-border shadow-sm">
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3">Imagen del equipo</p>
                        <ImagenActivoUploader activoId={activo.id} imagenUrl={activo.imagen_url ?? null} soloLectura={!esTecnicoOAdmin} />
                    </div>
                </div>

                {/* Matriz Técnica de Atributos */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-ui-divider border-t border-ui-divider">
                    <DetailField icon={Newspaper} label="N° de Serie">{activo.numero_serie ?? 'No registrado'}</DetailField>
                    <DetailField icon={Monitor} label="Categoría">{activo.categoria?.nombre ?? '—'}</DetailField>
                    <DetailField icon={MapPin} label="Área actual">{activo.area?.nombre ?? '—'}</DetailField>

                    <DetailField icon={Network} label="Dirección IP">
                        {activo.direccion_ip
                            ? <span className="font-mono">{activo.direccion_ip}</span>
                            : <span className="font-normal italic text-text-placeholder">Sin IP estática</span>}
                    </DetailField>

                    <DetailField
                        icon={User}
                        label="Responsable"
                        action={esAdmin && activo.estado !== 'DE_BAJA' && (
                            <ContextDropdown items={accionesCustodia} ariaLabel="Gestionar responsable" />
                        )}
                    >
                        {activo.usuario_asignado ? (
                            <div>
                                <p className="leading-tight">{activo.usuario_asignado.nombre}</p>
                                <p className="mt-0.5 truncate text-xs font-normal text-text-muted">{activo.usuario_asignado.email}</p>
                            </div>
                        ) : (
                            <p className="font-normal italic text-text-placeholder">Sin asignar</p>
                        )}
                    </DetailField>

                    <DetailField icon={Calendar} label="Fecha adquisición">
                        {activo.fecha_adquisicion ? formatearFechaCorta(activo.fecha_adquisicion) : 'No registrada'}
                    </DetailField>

                    {/* <DetailField icon={TicketIcon} label="Tickets generados">{activo._count.tickets ?? 0}</DetailField>
                    <DetailField icon={Wrench} label="Mantenimientos">{activo._count.mantenimientos ?? 0}</DetailField> */}
                    <DetailField icon={TicketIcon} label="Tickets generados">{activo._count.tickets}</DetailField>
                    <DetailField icon={Wrench} label="Mantenimientos">{activo._count.mantenimientos}</DetailField>

                    <DetailField icon={Coins} label="Valor de compra">
                        {activo.valor_compra ? formatearMoneda(activo.valor_compra) : 'No registrado'}
                    </DetailField>
                </div>

                {activo.observaciones && (
                    <div className="px-5 py-4 border-t border-ui-divider bg-surface-muted/40">
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1">Observaciones</p>
                        <p className="text-sm text-text-main whitespace-pre-wrap">{activo.observaciones}</p>
                    </div>
                )}
            </div>

            {/* Historial de Tickets */}
            <HistorySection
                icon={<TicketIcon className="h-5 w-5 text-brand-primary" />}
                title="Historial de Tickets"
                count={activo.tickets.length}
                emptyLabel="Este equipo aún no ha generado tickets"
            >
                {activo.tickets.map((ticket) => (
                    <NavigableRow
                        key={ticket.id}
                        onNavigate={() => { irAlTicket(ticket.id); }}
                        ariaLabel={`Ver ticket número ${ticket.numero_ticket}`}
                        className="flex items-center gap-4 px-5 py-3"
                    >
                        <span className="font-mono text-xs text-brand-primary w-28 flex-shrink-0">{ticket.numero_ticket}</span>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-text-main truncate">{ticket.titulo}</p>
                            <p className="text-xs text-text-muted">
                                {ticket.solicitante.nombre} · {formatearFechaNumerica(ticket.fecha_creacion)}
                            </p>
                        </div>
                        <StatusBadge status={ticket.prioridad} config={PRIORIDAD_CONFIG} />
                        <StatusBadge status={ticket.estado} config={ESTADO_TICKET_CONFIG} />
                    </NavigableRow>
                ))}
            </HistorySection>

            {/* Historial de Mantenimientos */}
            <HistorySection
                icon={<Wrench className="h-5 w-5 text-amber-600" />}
                title="Historial de Mantenimientos"
                count={activo.mantenimientos.length}
                emptyLabel="Este equipo aún no tiene mantenimientos registrados"
            >
                {activo.mantenimientos.map((m) => (
                    <NavigableRow
                        key={m.id}
                        onNavigate={() => { irAlMantenimiento(m.id); }}
                        ariaLabel={`Ver mantenimiento ${TIPO_MANTENIMIENTO_CONFIG[m.tipo].label.toLowerCase()} del ${formatearFechaHora(m.fecha_programada)}`}
                        className="flex items-start gap-4 px-5 py-3.5"
                    >
                        <div className="mt-0.5 flex-shrink-0">
                            <StatusBadge status={m.tipo} config={TIPO_MANTENIMIENTO_CONFIG} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <StatusBadge status={m.estado} config={ESTADO_MANTENIMIENTO_CONFIG} />
                                <span className="text-xs text-text-muted flex items-center gap-1">
                                    <User className="h-3 w-3" />{m.tecnico.nombre}
                                </span>
                            </div>
                            <div className="flex items-center gap-4 mt-1.5 text-xs text-text-muted flex-wrap">
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3 text-text-placeholder" />
                                    Programado: <span className="font-medium text-text-main">{formatearFechaHora(m.fecha_programada)}</span>
                                </span>
                                {m.fecha_realizada && (
                                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Realizado: <span className="font-medium">{formatearFechaHora(m.fecha_realizada)}</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </NavigableRow>
                ))}
            </HistorySection>

            {/* Historial de Traslados */}
            <HistorySection
                icon={<ArrowRightLeft className="h-5 w-5 text-text-muted" />}
                title="Historial de Traslados"
                count={activo.traslados.length}
                emptyLabel="Este equipo todavía no ha registrado traslados entre áreas"
            >
                {activo.traslados.map((traslado) => (
                    <div key={traslado.id} className="px-5 py-3.5">
                        <div className="flex items-center gap-2 text-sm flex-wrap">
                            <span className="font-medium text-text-main">{traslado.origen_area.nombre}</span>
                            <ArrowRightLeft className="h-3.5 w-3.5 text-text-placeholder flex-shrink-0" />
                            <span className="font-medium text-brand-primary">{traslado.destino_area.nombre}</span>
                            <span className="ml-auto text-xs text-text-muted">{formatearFechaCorta(traslado.fecha_traslado)}</span>
                        </div>
                        <p className="text-xs text-text-muted mt-1">{traslado.motivo}</p>
                        <p className="text-xs text-text-placeholder mt-0.5">Autorizado por: {traslado.usuario_autoriza.nombre}</p>
                    </div>
                ))}
            </HistorySection>

            {/* Modales */}
            <AsignarUsuarioModal
                key={isAsignarOpen ? activo.id : 'cerrado'}
                isOpen={isAsignarOpen}
                onClose={() => { setAsignarOpen(false); }}
                activo={activo}
            />
            <CambiarEstadoActivoModal
                isOpen={estadoModalOpen}
                onClose={() => { setEstadoModalOpen(false); }}
                activoId={activo.id}
                estadoActual={activo.estado}
                nombreActivo={`${activo.marca} ${activo.modelo} [${activo.codigo_patrimonial}]`}
            />
            <ActivoFormModal
                key={editarOpen ? activo.id : 'cerrado'}
                isOpen={editarOpen}
                onClose={() => { setEditarOpen(false); }}
                activoEditar={activo}
            />
        </div>
    );
};