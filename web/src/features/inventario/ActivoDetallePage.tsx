// web/src/features/inventario/ActivoDetallePage.tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Monitor, MapPin, User, Calendar,
    Newspaper, Coins, Ticket as TicketIcon, Wrench,
    ArrowRightLeft, Loader2, AlertCircle, CheckCircle2,
    FileEdit, UserPlus, Pencil,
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
import type {
    EstadoActivo, EstadoTicket, Prioridad,
    EstadoMantenimiento, TipoMantenimiento,
} from '../../types';
import { formatearFechaCorta, formatearFechaNumerica, formatearFechaHora, formatearMoneda } from '../../utils/formato.util';

// ── CONFIGURACIONES DE PRESENTACIÓN (ESTÁTICAS) ──────────────────────────────

const ESTADO_ACTIVO_CONFIG: Record<EstadoActivo, { label: string; badge: string; indicator: string }> = {
    OPERATIVO: {
        label: 'Operativo',
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20',
        indicator: 'bg-emerald-500',
    },
    EN_MANTENIMIENTO: {
        label: 'En mantenimiento',
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20',
        indicator: 'bg-amber-500',
    },
    DE_BAJA: {
        label: 'De baja',
        badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20',
        indicator: 'bg-rose-500',
    },
    EN_ALMACEN: {
        label: 'En almacén',
        badge: 'bg-surface-muted text-text-muted border border-ui-border',
        indicator: 'bg-text-muted',
    },
};

const ESTADO_TICKET_COLOR: Record<EstadoTicket, string> = {
    PENDIENTE: 'bg-surface-muted text-text-muted',
    ASIGNADO: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
    EN_PROGRESO: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
    EN_ESPERA: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
    RESUELTO: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    CERRADO: 'bg-surface-muted text-text-muted',
    CANCELADO: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

const PRIORIDAD_COLOR: Record<Prioridad, string> = {
    BAJA: 'text-emerald-600 dark:text-emerald-400',
    MEDIA: 'text-yellow-600 dark:text-yellow-400',
    ALTA: 'text-orange-600 dark:text-orange-400',
    CRITICA: 'text-rose-600 dark:text-rose-400 font-bold',
};

const ESTADO_MANTENIMIENTO_CONFIG: Record<EstadoMantenimiento, { label: string; className: string }> = {
    PROGRAMADO: { label: 'Programado', className: 'bg-blue-500/10 text-blue-700 dark:text-blue-400' },
    EN_EJECUCION: { label: 'En ejecución', className: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
    FINALIZADO: { label: 'Finalizado', className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
    CANCELADO: { label: 'Cancelado', className: 'bg-rose-500/10 text-rose-700 dark:text-rose-400' },
};

const TIPO_MANTENIMIENTO_CONFIG: Record<TipoMantenimiento, { label: string; className: string }> = {
    PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400' },
    CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-500/10 text-orange-700 dark:text-orange-400' },
};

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

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-brand-primary animate-spin" />
            </div>
        );
    }

    if (isError || !activo) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <AlertCircle className="h-12 w-12 text-rose-400" />
                <p className="text-text-muted">No se pudo cargar la información del activo</p>
                <button
                    onClick={() => navigate('/inventario')}
                    className="text-brand-primary hover:underline text-sm font-medium"
                >
                    Volver al inventario
                </button>
            </div>
        );
    }

    // Un solo dropdown de gestión — combina edición y cambio de estado según permiso
    const accionesGestion: DropdownItem[] = [
        ...(esAdmin ? [{ label: 'Editar información', icon: Pencil, onClick: () => setEditarOpen(true) }] : []),
        ...(esTecnicoOAdmin ? [{ label: 'Cambiar estado del activo', icon: FileEdit, onClick: () => setEstadoModalOpen(true) }] : []),
    ];

    const accionesCustodia: DropdownItem[] = [
        {
            label: activo.usuario_asignado ? 'Modificar responsable' : 'Asignar responsable',
            icon: UserPlus,
            onClick: () => { setAsignarOpen(true); },
        },
    ];

    const estadoConf = ESTADO_ACTIVO_CONFIG[activo.estado];

    const irAlTicket = (ticketId: string) => {
        navigate(`/tickets/${ticketId}`, {
            state: {
                from: `/inventario/${activo.id}`,
                fromLabel: 'Volver al equipo',
            } satisfies TicketOrigenNavegacion,
        });
    };

    // ← NUEVO, mismo patrón exacto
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

            <button
                onClick={() => navigate('/inventario')}
                className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-main transition-colors group"
            >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                Volver al inventario
            </button>

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">

                {/* Header Principal */}
                <div className="bg-surface-muted p-6 border-b border-ui-divider">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-xl bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                                <Monitor className="h-7 w-7 text-brand-primary" />
                            </div>
                            <div>
                                <p className="text-xs font-mono text-text-muted mb-0.5">{activo.codigo_patrimonial}</p>
                                <h1 className="text-xl font-bold leading-tight text-text-main">
                                    {activo.marca} {activo.modelo}
                                </h1>
                                {activo.nombre && <p className="text-sm text-text-muted mt-0.5">{activo.nombre}</p>}
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${estadoConf.badge}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${estadoConf.indicator}`} />
                                {estadoConf.label}
                            </span>

                            {activo.estado !== 'DE_BAJA' && accionesGestion.length > 0 && (
                                <ContextDropdown items={accionesGestion} ariaLabel="Gestionar activo" />
                            )}
                        </div>
                    </div>
                </div>

                {/* Sección Multimedia */}
                <div className="p-6 border-b border-ui-divider bg-surface-muted/40 flex justify-center items-center">
                    <div className="w-full max-w-xl bg-surface-main rounded-xl p-4 border border-ui-border shadow-sm">
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3">Imagen del equipo</p>
                        <ImagenActivoUploader activoId={activo.id} imagenUrl={activo.imagen_url ?? null} soloLectura={!esTecnicoOAdmin} />
                    </div>
                </div>

                {/* Matriz Técnica de Atributos */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-ui-divider border-t border-ui-divider">
                    <CeldaDato icon={Newspaper} label="N° de Serie">{activo.numero_serie ?? 'No registrado'}</CeldaDato>
                    <CeldaDato icon={Monitor} label="Categoría">{activo.categoria?.nombre ?? '—'}</CeldaDato>
                    <CeldaDato icon={MapPin} label="Área actual">{activo.area?.nombre ?? '—'}</CeldaDato>

                    <div className="p-4 relative flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between gap-1.5 mb-1">
                                <div className="flex items-center gap-1.5">
                                    <User className="h-3.5 w-3.5 text-text-muted" />
                                    <p className="text-xs text-text-muted uppercase tracking-wide font-medium">Responsable</p>
                                </div>
                                {esAdmin && activo.estado !== 'DE_BAJA' && (
                                    <ContextDropdown items={accionesCustodia} ariaLabel="Gestionar responsable" />
                                )}
                            </div>

                            <div className="min-h-[24px] flex flex-col justify-center">
                                {activo.usuario_asignado ? (
                                    <div>
                                        <p className="text-sm font-semibold text-text-main leading-tight">{activo.usuario_asignado.nombre}</p>
                                        <p className="text-xs text-text-muted mt-0.5 truncate">{activo.usuario_asignado.email}</p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-text-placeholder italic">Sin asignar</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <CeldaDato icon={Calendar} label="Fecha adquisición">
                        {activo.fecha_adquisicion ? formatearFechaCorta(activo.fecha_adquisicion) : 'No registrada'}
                    </CeldaDato>
                    <CeldaDato icon={TicketIcon} label="Tickets generados">{activo._count.tickets ?? 0}</CeldaDato>
                    <CeldaDato icon={Wrench} label="Mantenimientos">{activo._count.mantenimientos ?? 0}</CeldaDato>
                    <CeldaDato icon={Coins} label="Valor de compra">
                        {activo.valor_compra ? formatearMoneda(activo.valor_compra) : 'No registrado'}
                    </CeldaDato>
                </div>

                {activo.observaciones && (
                    <div className="px-5 py-4 border-t border-ui-divider bg-surface-muted/40">
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1">Observaciones</p>
                        <p className="text-sm text-text-main whitespace-pre-wrap">{activo.observaciones}</p>
                    </div>
                )}
            </div>

            {/* Historial de Tickets */}
            <HistorialSection
                icon={<TicketIcon className="h-5 w-5 text-brand-primary" />}
                titulo="Historial de Tickets"
                contador={activo.tickets.length}
                vacio="Este equipo aún no ha generado tickets"
            >
                {activo.tickets.map((ticket) => (
                    <div
                        key={ticket.id}
                        onClick={() => irAlTicket(ticket.id)}
                        className="flex items-center gap-4 px-5 py-3 hover:bg-surface-rowHover cursor-pointer transition-colors"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irAlTicket(ticket.id); }
                        }}
                        aria-label={`Ver ticket número ${ticket.numero_ticket}`}
                    >
                        <span className="font-mono text-xs text-brand-primary w-28 flex-shrink-0">{ticket.numero_ticket}</span>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-text-main truncate">{ticket.titulo}</p>
                            <p className="text-xs text-text-muted">
                                {ticket.solicitante.nombre} · {formatearFechaNumerica(ticket.fecha_creacion)}
                            </p>
                        </div>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${PRIORIDAD_COLOR[ticket.prioridad]}`}>
                            {ticket.prioridad}
                        </span>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${ESTADO_TICKET_COLOR[ticket.estado]}`}>
                            {ticket.estado}
                        </span>
                    </div>
                ))}
            </HistorialSection>

            {/* Historial de Mantenimientos */}
            <HistorialSection
                icon={<Wrench className="h-5 w-5 text-amber-600" />}
                titulo="Historial de Mantenimientos"
                contador={activo.mantenimientos.length}
                vacio="Este equipo aún no tiene mantenimientos registrados"
            >
                {activo.mantenimientos.map((m) => {
                    const emConf = ESTADO_MANTENIMIENTO_CONFIG[m.estado];
                    const tipoConf = TIPO_MANTENIMIENTO_CONFIG[m.tipo];
                    return (
                        <div
                            key={m.id}
                            onClick={() => irAlMantenimiento(m.id)}
                            className="flex items-start gap-4 px-5 py-3.5 hover:bg-surface-rowHover cursor-pointer transition-colors"
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irAlMantenimiento(m.id); }
                            }}
                            aria-label={`Ver mantenimiento ${tipoConf.label.toLowerCase()} del ${formatearFechaHora(m.fecha_programada)}`}
                        >
                            <span className={`mt-0.5 flex-shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${tipoConf.className}`}>
                                {tipoConf.label}
                            </span>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${emConf.className}`}>{emConf.label}</span>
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
                        </div>
                    );
                })}
            </HistorialSection>

            {/* Historial de Traslados */}
            <HistorialSection
                icon={<ArrowRightLeft className="h-5 w-5 text-text-muted" />}
                titulo="Historial de Traslados"
                contador={activo.traslados.length}
                vacio="Este equipo todavía no ha registrado traslados entre áreas"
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
            </HistorialSection>

            {/* Modales */}
            {/* <AsignarUsuarioModal isOpen={isAsignarOpen} onClose={() => setAsignarOpen(false)} activo={activo} /> */}
            <AsignarUsuarioModal
                key={isAsignarOpen ? activo.id : 'cerrado'}
                isOpen={isAsignarOpen}
                onClose={() => setAsignarOpen(false)}
                activo={activo}
            />
            <CambiarEstadoActivoModal
                isOpen={estadoModalOpen}
                onClose={() => setEstadoModalOpen(false)}
                activoId={activo.id}
                estadoActual={activo.estado}
                nombreActivo={`${activo.marca} ${activo.modelo} [${activo.codigo_patrimonial}]`}
            />
            {/* <ActivoFormModal isOpen={editarOpen} onClose={() => setEditarOpen(false)} activoEditar={activo} /> */}
            <ActivoFormModal
                key={editarOpen ? activo.id : 'cerrado'}
                isOpen={editarOpen}
                onClose={() => setEditarOpen(false)}
                activoEditar={activo}
            />
        </div>
    );
};

// ── COMPONENTES INTERNOS AUXILIARES ──────────────────────────────────────────

interface CeldaDatoProps {
    icon: React.ElementType;
    label: string;
    children: React.ReactNode;
}

const CeldaDato = ({ icon: Icon, label, children }: CeldaDatoProps) => (
    <div className="p-4">
        <div className="flex items-center gap-1.5 mb-1">
            <Icon className="h-3.5 w-3.5 text-text-muted" />
            <p className="text-xs text-text-muted uppercase tracking-wide font-medium">{label}</p>
        </div>
        <p className="text-sm font-semibold text-text-main">{children}</p>
    </div>
);

interface HistorialSectionProps {
    icon: React.ReactNode;
    titulo: string;
    contador: number;
    vacio: string;
    children: React.ReactNode;
}

const HistorialSection = ({ icon, titulo, contador, vacio, children }: HistorialSectionProps) => (
    <section className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-ui-divider">
            {icon}
            <h2 className="text-base font-semibold text-text-main">{titulo}</h2>
            <span className="ml-auto text-xs text-text-muted bg-surface-muted px-2 py-0.5 rounded-full">{contador}</span>
        </div>
        {contador === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-text-placeholder italic">{vacio}</p>
        ) : (
            <div className="divide-y divide-ui-divider">{children}</div>
        )}
    </section>
);