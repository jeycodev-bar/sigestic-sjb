// web/src/features/mantenimientos/MantenimientoDetallePage.tsx
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    ArrowLeft, Wrench, Monitor, User, Calendar, UserCheck,
    CheckCircle2, Loader2, AlertCircle, PlayCircle, XCircle,
    ClipboardList,
} from 'lucide-react';

import { useOrigenNavegacion } from '../../hooks/useOrigenNavegacion';
import { useMantenimientoDetalle, useCambiarEstadoMantenimiento } from './hooks/useMantenimientos';
import { FinalizarMantenimientoModal } from './components/FinalizarMantenimientoModal';
import { useAuth } from '../../hooks/useAuth';
import { formatearFechaHora } from '../../utils/formato.util';
import { toast } from 'sonner';
import type { EstadoMantenimiento, TipoMantenimiento } from '../../types';
import { IconoActivoConLightbox } from '../../components/ui/IconoActivoConLightbox';

const ESTADO_CONFIG: Record<EstadoMantenimiento, { label: string; badge: string; indicator: string }> = {
    PROGRAMADO: { label: 'Programado', badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20', indicator: 'bg-blue-500' },
    EN_EJECUCION: { label: 'En ejecución', badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20', indicator: 'bg-amber-500' },
    FINALIZADO: { label: 'Finalizado', badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20', indicator: 'bg-emerald-500' },
    CANCELADO: { label: 'Cancelado', badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20', indicator: 'bg-rose-500' },
};

const TIPO_CONFIG: Record<TipoMantenimiento, { label: string; className: string }> = {
    PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400' },
    CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-500/10 text-orange-700 dark:text-orange-400' },
};

export const MantenimientoDetallePage = () => {
    const { id } = useParams<{ id: string }>();

    // const navigate = useNavigate();
    const { origenLabel, handleVolver } = useOrigenNavegacion({
        from: '/mantenimientos',
        fromLabel: 'Volver a mantenimientos',
    });

    const { user } = useAuth();

    const { data: m, isLoading, isError } = useMantenimientoDetalle(id ?? '');
    const cambiarEstado = useCambiarEstadoMantenimiento();
    const [finalizarOpen, setFinalizarOpen] = useState(false);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-brand-primary animate-spin" />
            </div>
        );
    }

    if (isError || !m) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <AlertCircle className="h-12 w-12 text-rose-400" />
                <p className="text-text-muted">No se pudo cargar el mantenimiento</p>

                <button onClick={handleVolver} className="text-brand-primary hover:underline text-sm font-medium">
                    {origenLabel}
                </button>

            </div>
        );
    }

    const esTecnicoAsignado = m.tecnico.id === user?.id;
    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const estadoConf = ESTADO_CONFIG[m.estado];
    const tipoConf = TIPO_CONFIG[m.tipo];

    const handleIniciar = () =>
        cambiarEstado.mutate(
            { id: m.id, data: { estado: 'EN_EJECUCION' } },
            { onSuccess: () => toast.success('Mantenimiento iniciado') }
        );

    const handleCancelar = () =>
        cambiarEstado.mutate(
            { id: m.id, data: { estado: 'CANCELADO' } },
            { onSuccess: () => toast.success('Mantenimiento cancelado') }
        );

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <button
                onClick={handleVolver}
                className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-main transition-colors group"
            >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                {origenLabel}
            </button>

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
                <div className="bg-surface-muted p-6 border-b border-ui-divider">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4">
                            {/* <div className="h-14 w-14 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                                <Wrench className="h-7 w-7 text-amber-600" />
                            </div> */}
                            <IconoActivoConLightbox
                                activo={m.activo}
                                iconoFallback={Wrench}
                                containerClassName="h-14 w-14 rounded-xl bg-amber-500/10"
                                iconoClassName="h-7 w-7 text-amber-600"
                            />
                            <div>
                                <span className={`inline-block text-xs px-2 py-0.5 rounded font-semibold mb-1 ${tipoConf.className}`}>
                                    {tipoConf.label}
                                </span>
                                <h1 className="text-xl font-bold leading-tight text-text-main">
                                    {m.activo.marca} {m.activo.modelo}
                                </h1>
                                <p className="text-xs font-mono text-text-muted mt-0.5">{m.activo.codigo_patrimonial}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${estadoConf.badge}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${estadoConf.indicator}`} />
                                {estadoConf.label}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-ui-divider">
                    <CeldaDato icon={User} label="Técnico asignado">{m.tecnico.nombre}</CeldaDato>
                    <CeldaDato icon={UserCheck} label="Programado por">{m.programado_por.nombre}</CeldaDato>
                    <CeldaDato icon={Monitor} label="Equipo">{m.activo.codigo_patrimonial}</CeldaDato>
                    <CeldaDato icon={Calendar} label="Fecha programada">{formatearFechaHora(m.fecha_programada)}</CeldaDato>
                    <CeldaDato icon={CheckCircle2} label="Fecha realizada">
                        {m.fecha_realizada ? formatearFechaHora(m.fecha_realizada) : 'Pendiente'}
                    </CeldaDato>
                </div>

                <div className="px-5 py-4 border-t border-ui-divider bg-surface-muted/40">
                    <div className="flex items-center gap-1.5 mb-1.5">
                        <ClipboardList className="h-3.5 w-3.5 text-text-muted" />
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Descripción</p>
                    </div>
                    <p className="text-sm text-text-main whitespace-pre-wrap">{m.descripcion}</p>
                </div>

                {m.observaciones && (
                    <div className="px-5 py-4 border-t border-ui-divider">
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1">Observaciones</p>
                        <p className="text-sm text-text-main whitespace-pre-wrap">{m.observaciones}</p>
                    </div>
                )}

                {(m.estado === 'PROGRAMADO' || m.estado === 'EN_EJECUCION') && (
                    <div className="px-5 py-4 border-t border-ui-divider flex items-center gap-3">
                        {m.estado === 'PROGRAMADO' && esTecnicoAsignado && (
                            <button
                                onClick={handleIniciar}
                                disabled={cambiarEstado.isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/10 disabled:opacity-40 transition-colors"
                            >
                                <PlayCircle className="h-4 w-4" />
                                Iniciar
                            </button>
                        )}
                        {m.estado === 'EN_EJECUCION' && (esTecnicoAsignado || esAdmin) && (
                            <button
                                onClick={() => setFinalizarOpen(true)}
                                disabled={cambiarEstado.isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/10 disabled:opacity-40 transition-colors"
                            >
                                <CheckCircle2 className="h-4 w-4" />
                                Finalizar
                            </button>
                        )}
                        {esAdmin && (
                            <button
                                onClick={handleCancelar}
                                disabled={cambiarEstado.isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-rose-600 border border-rose-500/30 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 transition-colors"
                            >
                                <XCircle className="h-4 w-4" />
                                Cancelar
                            </button>
                        )}
                    </div>
                )}
            </div>

            <FinalizarMantenimientoModal
                isOpen={finalizarOpen}
                onClose={() => setFinalizarOpen(false)}
                mantenimiento={m}
            />
        </div>
    );
};

const CeldaDato = ({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) => (
    <div className="p-4">
        <div className="flex items-center gap-1.5 mb-1">
            <Icon className="h-3.5 w-3.5 text-text-muted" />
            <p className="text-xs text-text-muted uppercase tracking-wide font-medium">{label}</p>
        </div>
        <p className="text-sm font-semibold text-text-main">{children}</p>
    </div>
);