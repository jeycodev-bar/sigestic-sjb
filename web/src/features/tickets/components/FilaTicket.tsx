// web/src/features/tickets/components/FilaTicket.tsx
import {
    User, PlayCircle, CheckCircle2, Star, UserCheck,
    Clock, XCircle, RefreshCw, TicketCheck, Minus,
} from 'lucide-react';
import { ContextDropdown, type DropdownItem } from '../../../components/ui/ContextDropdown';
import { obtenerAccionesTicket } from '../utils/ticketAcciones';
import type { AccionTicket, RolFrontend, TipoAccionTicket } from '../utils/ticketAcciones';
import type { Ticket, EstadoTicket, Prioridad } from '../api/tickets.api';

const ESTADO_CONFIG: Record<EstadoTicket, { label: string; className: string }> = {
    PENDIENTE: { label: 'Pendiente', className: 'bg-surface-muted text-text-muted border-ui-border' },
    ASIGNADO: { label: 'Asignado', className: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20' },
    EN_PROGRESO: { label: 'En progreso', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20' },
    EN_ESPERA: { label: 'En espera', className: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' },
    RESUELTO: { label: 'Resuelto', className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' },
    CERRADO: { label: 'Completado', className: 'bg-surface-muted text-text-muted border-ui-border' },
    CANCELADO: { label: 'Cancelado', className: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20' },
};

const PRIORIDAD_CONFIG: Record<Prioridad, { label: string; className: string; dot: string }> = {
    BAJA: { label: 'Baja', className: 'text-text-muted', dot: 'bg-text-placeholder' },
    MEDIA: { label: 'Media', className: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-400' },
    ALTA: { label: 'Alta', className: 'text-orange-600 dark:text-orange-400 font-medium', dot: 'bg-orange-500' },
    CRITICA: { label: 'Crítica', className: 'text-rose-600 dark:text-rose-400 font-bold', dot: 'bg-rose-600 animate-pulse' },
};

const ICONO_ACCION: Record<TipoAccionTicket, React.ElementType> = {
    tomar: PlayCircle,
    iniciar: PlayCircle,
    resolver: CheckCircle2,
    'poner-espera': Clock,
    reanudar: RefreshCw,
    evaluar: Star,
    asignar: UserCheck,
    reasignar: UserCheck,
    cancelar: XCircle,
};

interface ActionBtnProps {
    onClick: () => void;
    disabled: boolean;
    icon: React.ElementType;
    label: string;
    danger?: boolean;
}

const ActionBtn = ({ onClick, disabled, icon: Icon, label, danger }: ActionBtnProps) => (
    <button
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        disabled={disabled}
        title={label}
        className={`
            flex items-center gap-0.5 px-2.5 py-1.5 text-[13px] font-semibold border border-transparent rounded-lg
            transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed
            ${danger
                ? 'text-rose-600 hover:bg-rose-500/10 hover:border-rose-500/20'
                : 'text-brand-primary hover:bg-brand-primary/10 hover:border-brand-primary/20'
            }
        `}
    >
        <Icon className="h-4 w-4" />
        <span className="hidden sm:inline-block">{label}</span>
    </button>
);

interface FilaTicketProps {
    ticket: Ticket;
    userId: string;
    rol: RolFrontend;
    onVerDetalle: () => void;
    onAccion: (ticket: Ticket, accion: AccionTicket) => void;
    isMutating: boolean;
}

export const FilaTicket = ({ ticket, userId, rol, onVerDetalle, onAccion, isMutating }: FilaTicketProps) => {
    const estadoConf = ESTADO_CONFIG[ticket.estado];
    const prioridadConf = PRIORIDAD_CONFIG[ticket.prioridad];
    const { primaria, secundarias, esEstadoFinal } = obtenerAccionesTicket(ticket, userId, rol);

    const itemsSecundarias: DropdownItem[] = secundarias.map((a) => ({
        label: a.label,
        icon: ICONO_ACCION[a.tipo],
        danger: a.variante === 'danger',
        onClick: () => { onAccion(ticket, a); },
    }));

    return (
        <tr className="hover:bg-surface-rowHover transition-colors group">
            <td className="px-6 py-4 whitespace-nowrap">
                <button
                    onClick={onVerDetalle}
                    className="text-sm font-mono font-semibold text-brand-primary hover:opacity-80 bg-brand-primary/10 px-2.5 py-1 rounded-md transition-opacity"
                >
                    {ticket.numero_ticket}
                </button>
            </td>

            <td className="px-6 py-4">
                <p className="text-sm font-semibold text-text-main line-clamp-1 mb-0.5">{ticket.titulo}</p>
                <p className="text-xs text-text-muted font-medium">{ticket.categoria?.nombre ?? 'Sin categoría'}</p>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-surface-muted border border-ui-border flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-text-muted" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-text-main">{ticket.solicitante?.nombre ?? '—'}</p>
                        <p className="text-xs text-text-muted">{ticket.area?.nombre ?? '—'}</p>
                    </div>
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${prioridadConf.dot}`} />
                    <span className={`text-sm ${prioridadConf.className}`}>{prioridadConf.label}</span>
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex flex-col items-start gap-1">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${estadoConf.className}`}>
                        {estadoConf.label}
                    </span>
                    {ticket.tecnico && (
                        <p className="text-[11px] font-medium text-text-muted flex items-center gap-1">
                            <UserCheck className="h-3 w-3" />
                            {ticket.tecnico.nombre}
                        </p>
                    )}
                </div>
            </td>

            <td className="px-6 py-4 whitespace-nowrap">
                {esEstadoFinal ? (
                    <TicketCheck className="h-5 w-5 text-emerald-500" />
                ) : !primaria && secundarias.length === 0 ? (
                    <span className="flex items-center gap-1.5 text-xs text-text-placeholder italic">
                        <Minus className="h-3.5 w-3.5" />
                        Sin acciones
                    </span>
                ) : (
                    <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                        {primaria && (
                            <ActionBtn
                                onClick={() => { onAccion(ticket, primaria); }}
                                disabled={isMutating}
                                icon={ICONO_ACCION[primaria.tipo]}
                                label={primaria.label}
                                danger={primaria.variante === 'danger'}
                            />
                        )}
                        {itemsSecundarias.length > 0 && (
                            <ContextDropdown items={itemsSecundarias} ariaLabel={`Más acciones para ${ticket.numero_ticket}`} />
                        )}
                    </div>
                )}
            </td>
        </tr>
    );
};