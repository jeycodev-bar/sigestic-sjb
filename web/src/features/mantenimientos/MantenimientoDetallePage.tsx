// web/src/features/mantenimientos/MantenimientoDetallePage.tsx
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    Wrench, User, Calendar, UserCheck,
    CheckCircle2, PlayCircle, XCircle, ClipboardList,
} from 'lucide-react';

import { useOrigenNavegacion } from '../../hooks/useOrigenNavegacion';
import { useMantenimientoDetalle } from './hooks/useMantenimientos';
import { FinalizarMantenimientoModal } from './components/FinalizarMantenimientoModal';
import { CancelarMantenimientoModal } from './components/CancelarMantenimientoModal';
import { useAuth } from '../../hooks/useAuth';
import { formatearFechaHora } from '../../utils/formato.util';
import { IconoActivoConLightbox } from '../../components/ui/IconoActivoConLightbox';
import {
    BackLink, Button, DetailField, DetailHeaderCard, DetailPageStatus, StatusBadge,
} from '../../components/ui';
import { ESTADO_MANTENIMIENTO_CONFIG, TIPO_MANTENIMIENTO_CONFIG } from './mantenimiento.presentation';
import { useAccionesMantenimiento } from './hooks/useAccionesMantenimiento';
import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';

export const MantenimientoDetallePage = () => {
    const { id } = useParams<{ id: string }>();

    const { origenLabel, handleVolver } = useOrigenNavegacion({
        from: '/mantenimientos',
        fromLabel: 'Volver a mantenimientos',
    });

    const { user } = useAuth();
    const { data: m, isLoading, isError } = useMantenimientoDetalle(id ?? '');

    const {
        mantenimientoAIniciar,
        solicitarIniciar,
        cancelarSolicitudIniciar,
        confirmarIniciar,
        isPending: isIniciarPending,
    } = useAccionesMantenimiento();

    // TODOS los hooks de estado local, agrupados ANTES de cualquier
    // return condicional — nunca deben quedar "después" de un guard de
    // carga/error, porque en el render donde ese guard corta la
    // ejecución, React nunca llegaría a registrarlos, rompiendo el
    // orden estable de hooks entre renders (Rules of Hooks).
    const [finalizarOpen, setFinalizarOpen] = useState(false);
    const [cancelarOpen, setCancelarOpen] = useState(false);

    if (isLoading || isError || !m) {
        return (
            <DetailPageStatus
                isLoading={isLoading}
                isError={isError || !m}
                errorMessage="No se pudo cargar el mantenimiento"
                backLabel={origenLabel}
                onBack={handleVolver}
            />
        );
    }

    const esTecnicoAsignado = m.tecnico.id === user?.id;
    const esAdmin = user?.rol === 'ADMINISTRADOR';

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <BackLink label={origenLabel} onClick={handleVolver} />

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
                <DetailHeaderCard
                    icon={
                        <IconoActivoConLightbox
                            activo={m.activo}
                            iconoFallback={Wrench}
                            containerClassName="h-14 w-14 rounded-xl bg-amber-500/10"
                            iconoClassName="h-7 w-7 text-amber-600"
                        />
                    }
                    meta={
                        <div className="mb-1">
                            <StatusBadge status={m.tipo} config={TIPO_MANTENIMIENTO_CONFIG} />
                        </div>
                    }
                    title={<>{m.activo.marca} {m.activo.modelo}</>}
                    subtitle={<p className="mt-0.5 text-xs font-mono text-text-muted">{m.activo.codigo_patrimonial}</p>}
                    status={<StatusBadge status={m.estado} config={ESTADO_MANTENIMIENTO_CONFIG} hideIcon dot size="md" />}
                />

                <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-ui-divider">
                    <DetailField icon={User} label="Técnico asignado">{m.tecnico.nombre}</DetailField>
                    <DetailField icon={UserCheck} label="Programado por">{m.programado_por.nombre}</DetailField>
                    <DetailField icon={Wrench} label="Equipo">{m.activo.codigo_patrimonial}</DetailField>
                    <DetailField icon={Calendar} label="Fecha programada">{formatearFechaHora(m.fecha_programada)}</DetailField>
                    <DetailField icon={CheckCircle2} label="Fecha realizada">
                        {m.fecha_realizada ? formatearFechaHora(m.fecha_realizada) : 'Pendiente'}
                    </DetailField>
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
                            <Button
                                variant="outline"
                                tone="blue"
                                icon={PlayCircle}
                                disabled={isIniciarPending}
                                onClick={() => { solicitarIniciar(m); }}
                            >
                                Iniciar
                            </Button>
                        )}
                        {m.estado === 'EN_EJECUCION' && (esTecnicoAsignado || esAdmin) && (
                            <Button
                                variant="outline"
                                tone="emerald"
                                icon={CheckCircle2}
                                onClick={() => { setFinalizarOpen(true); }}
                            >
                                Finalizar
                            </Button>
                        )}
                        {esAdmin && (
                            <Button
                                variant="outline"
                                tone="rose"
                                icon={XCircle}
                                onClick={() => { setCancelarOpen(true); }}
                            >
                                Cancelar
                            </Button>
                        )}
                    </div>
                )}
            </div>

            <CancelarMantenimientoModal
                isOpen={cancelarOpen}
                onClose={() => { setCancelarOpen(false); }}
                mantenimiento={m}
            />

            <FinalizarMantenimientoModal
                isOpen={finalizarOpen}
                onClose={() => { setFinalizarOpen(false); }}
                mantenimiento={m}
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