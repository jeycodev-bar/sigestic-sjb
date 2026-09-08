// web/src/features/tickets/TicketDetallePage.tsx
// import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import {
    ArrowLeft, Ticket as TicketIcon, User, Clock,
    CheckCircle2, MessageSquare, Paperclip, Star,
    Loader2, AlertCircle, Send, Monitor, BadgeAlert,
} from 'lucide-react';
import { useState } from 'react';
import { IconoActivoConLightbox } from '../../components/ui/IconoActivoConLightbox';

import { useOrigenNavegacion } from '../../hooks/useOrigenNavegacion';
import type { OrigenNavegacion } from '../../types/navegacion';

import { useTicketDetalle, useAgregarComentario } from './hooks/useTickets';
import { EvaluarTicketModal } from './components/EvaluarTicketModal';
import { VincularActivoModal } from './components/VincularActivoModal';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../config/axios';
import type { EstadoTicket, Prioridad } from '../../types';
import { formatearFechaHora, formatearDuracion } from '../../utils/formato.util';

const ESTADO_CONFIG: Record<EstadoTicket, { label: string; className: string }> = {
    PENDIENTE: { label: 'Pendiente', className: 'bg-surface-muted text-text-muted border-ui-border' },
    ASIGNADO: { label: 'Asignado', className: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20' },
    EN_PROGRESO: { label: 'En progreso', className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20' },
    EN_ESPERA: { label: 'En espera', className: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' },
    RESUELTO: { label: 'Resuelto', className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' },
    CERRADO: { label: 'Cerrado', className: 'bg-surface-muted text-text-muted border-ui-border' },
    CANCELADO: { label: 'Cancelado', className: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20' },
};

const PRIORIDAD_CONFIG: Record<Prioridad, { label: string; className: string }> = {
    BAJA: { label: 'Baja', className: 'text-emerald-600 dark:text-emerald-400' },
    MEDIA: { label: 'Media', className: 'text-yellow-600 dark:text-yellow-400' },
    ALTA: { label: 'Alta', className: 'text-orange-600 dark:text-orange-400' },
    CRITICA: { label: 'Crítica', className: 'text-rose-600 dark:text-rose-400 font-bold' },
};

const TIPO_ACCION_LABEL: Record<string, string> = {
    CREACION: 'Ticket creado',
    ASIGNACION: 'Asignación',
    CAMBIO_ESTADO: 'Cambio de estado',
    COMENTARIO: 'Comentario',
    RESOLUCION: 'Resolución',
    EVALUACION: 'Evaluación',
};

// re-exportado por compatibilidad con quienes ya importan este nombre
// (ActivoDetallePage y cualquier otro consumidor existente)
export type TicketOrigenNavegacion = OrigenNavegacion;

export const TicketDetallePage = () => {
    const { id } = useParams<{ id: string }>();
    // const navigate = useNavigate();
    // const location = useLocation();
    const { user } = useAuth();

    const { data: ticket, isLoading, isError } = useTicketDetalle(id!);
    const agregarComentario = useAgregarComentario(id!);

    const [comentario, setComentario] = useState('');
    const [esPublico, setEsPublico] = useState(false);
    const [isEvaluarOpen, setEvaluarOpen] = useState(false);
    const [vincularActivoOpen, setVincularActivoOpen] = useState(false);

    const { origenLabel, handleVolver } = useOrigenNavegacion({
        from: '/tickets',
        fromLabel: 'Volver a tickets',
    });

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-brand-primary animate-spin" />
            </div>
        );
    }

    if (isError || !ticket) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <AlertCircle className="h-12 w-12 text-rose-400" />
                <p className="text-text-muted">No se pudo cargar el ticket</p>
                <button onClick={handleVolver} className="text-brand-primary hover:underline text-sm">
                    {origenLabel}
                </button>
            </div>
        );
    }

    const estadoConf = ESTADO_CONFIG[ticket.estado];
    const prioridadConf = PRIORIDAD_CONFIG[ticket.prioridad];

    const esSolicitante = user?.id === ticket.solicitante_id;
    const esTecnico = user?.id === ticket.tecnico_id;
    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const puedeEvaluar = esSolicitante && ticket.estado === 'RESUELTO' && !ticket.evaluacion;
    const puedeCommentar = (esTecnico || esAdmin) && ticket.estado !== 'CERRADO' && ticket.estado !== 'CANCELADO';

    const handleEnviarComentario = () => {
        if (!comentario.trim()) return;
        agregarComentario.mutate(
            { comentario: comentario.trim(), es_publico: esPublico },
            { onSuccess: () => setComentario('') }
        );
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <button
                onClick={handleVolver}
                className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-main transition-colors"
            >
                <ArrowLeft className="h-4 w-4" />
                {origenLabel}
            </button>

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
                <div className="bg-surface-muted p-6 border-b border-ui-divider">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-xl bg-brand-primary/10 flex items-center justify-center">
                                <TicketIcon className="h-6 w-6 text-brand-primary" />
                            </div>
                            <div>
                                <p className="text-xs font-mono text-text-muted">{ticket.numero_ticket}</p>
                                <h1 className="text-xl font-bold mt-0.5 text-text-main">{ticket.titulo}</h1>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${estadoConf.className}`}>
                                {estadoConf.label}
                            </span>
                            <span className={`inline-flex items-center gap-0.5 text-sm font-semibold ${prioridadConf.className}`}>
                                <BadgeAlert className="h-4 w-4" />
                                {prioridadConf.label}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-ui-divider border-t border-ui-divider">
                    {[
                        { icon: User, label: 'Solicitante', value: ticket.solicitante?.nombre ?? '—' },
                        { icon: User, label: 'Técnico', value: ticket.tecnico?.nombre ?? 'Sin asignar' },
                        { icon: TicketIcon, label: 'Categoría', value: ticket.categoria?.nombre ?? '—' },
                        { icon: Clock, label: 'Tiempo atención', value: formatearDuracion(ticket.tiempo_atencion_min) },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="p-4">
                            <div className="flex items-center gap-1.5 mb-1">
                                <Icon className="h-3.5 w-3.5 text-text-muted" />
                                <p className="text-xs text-text-muted uppercase tracking-wide font-medium">{label}</p>
                            </div>
                            <p className="text-sm font-semibold text-text-main">{value}</p>
                        </div>
                    ))}
                </div>

                <div className="px-5 py-4 border-t border-ui-divider">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Descripción</p>
                    <p className="text-sm text-text-main whitespace-pre-wrap">{ticket.descripcion}</p>
                </div>

                <div className={`px-5 py-4 border-t border-ui-divider ${ticket.activo ? 'bg-surface-muted/40' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-text-muted" />
                            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Equipo involucrado</p>
                        </div>
                        {!ticket.activo &&
                            (user?.rol === 'TECNICO' || user?.rol === 'ADMINISTRADOR') &&
                            ticket.estado !== 'CERRADO' &&
                            ticket.estado !== 'CANCELADO' && (
                                <button
                                    onClick={() => setVincularActivoOpen(true)}
                                    className="text-xs font-medium text-brand-primary hover:opacity-80 hover:underline transition-opacity"
                                >
                                    + Vincular equipo
                                </button>
                            )}
                    </div>

                    {ticket.activo ? (
                        <div className="mt-2 flex items-center gap-3">
                            {/* <div className="h-9 w-9 rounded-lg bg-surface-hover flex items-center justify-center flex-shrink-0">
                                <Monitor className="h-4 w-4 text-text-muted" />
                            </div> */}
                            <IconoActivoConLightbox
                                activo={ticket.activo}
                                iconoFallback={Monitor}
                                containerClassName="h-12 w-12 rounded-lg bg-surface-hover"
                                iconoClassName="h-7 w-7 text-text-muted"
                            />
                            <div>
                                <p className="text-sm font-semibold text-text-main">{ticket.activo.marca} {ticket.activo.modelo}</p>
                                <p className="text-xs font-mono text-text-muted">{ticket.activo.codigo_patrimonial}</p>
                                {ticket.activo.area && <p className="text-xs text-text-muted">Área: {ticket.activo.area.nombre}</p>}
                            </div>
                        </div>
                    ) : (
                        <p className="mt-1.5 text-sm text-text-placeholder italic">Ningún equipo involucrado</p>
                    )}
                </div>

                {ticket.solucion_aplicada && (
                    <div className="px-5 py-4 border-t border-ui-divider bg-emerald-500/5">
                        <div className="flex items-center gap-2 mb-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">Solución aplicada</p>
                        </div>
                        <p className="text-sm text-text-main whitespace-pre-wrap">{ticket.solucion_aplicada}</p>
                    </div>
                )}
            </div>

            {ticket.evaluacion && (
                <div className="bg-surface-main rounded-xl border border-yellow-500/30 shadow-sm p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                        <h2 className="text-sm font-semibold text-text-main">Evaluación del solicitante</h2>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`h-5 w-5 ${i < ticket.evaluacion!.calificacion ? 'text-yellow-400 fill-yellow-400' : 'text-surface-hover'}`} />
                        ))}
                        <span className="ml-2 text-sm font-medium text-text-main">{ticket.evaluacion.calificacion} / 5</span>
                    </div>
                    {ticket.evaluacion.comentario && (
                        <p className="text-sm text-text-muted italic">"{ticket.evaluacion.comentario}"</p>
                    )}
                </div>
            )}

            {puedeEvaluar && (
                <div className="flex justify-end">
                    <button
                        onClick={() => setEvaluarOpen(true)}
                        className="flex items-center gap-2 bg-yellow-500 hover:brightness-105 text-white px-5 py-2 rounded-md font-medium text-sm shadow-sm transition-all duration-300"
                    >
                        <Star className="h-4 w-4" />
                        Evaluar y cerrar ticket
                    </button>
                </div>
            )}

            {ticket.adjuntos.length > 0 && (
                <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Paperclip className="h-5 w-5 text-text-muted" />
                        <h2 className="text-sm font-semibold text-text-main">Archivos adjuntos ({ticket.adjuntos.length})</h2>
                    </div>
                    <div className="space-y-2">
                        {ticket.adjuntos.map((adj) => (
                            <div key={adj.id} className="flex items-center justify-between p-3 bg-surface-muted rounded-lg border border-ui-divider">
                                <div className="flex items-center gap-3">
                                    <Paperclip className="h-4 w-4 text-text-muted" />
                                    <div>
                                        <p className="text-sm font-medium text-text-main">{adj.nombre_archivo}</p>
                                        <p className="text-xs text-text-muted">
                                            {(adj.tamanio_bytes / 1024).toFixed(1)} KB · {formatearFechaHora(adj.fecha_subida)}
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={`${api.defaults.baseURL}${adj.ruta}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-brand-primary hover:underline font-medium"
                                >
                                    Descargar
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            )
            }

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-ui-divider">
                    <MessageSquare className="h-5 w-5 text-brand-primary" />
                    <h2 className="text-sm font-semibold text-text-main">Historial de seguimiento</h2>
                    <span className="ml-auto text-xs text-text-muted">{ticket.seguimientos.length} entradas</span>
                </div>

                {ticket.seguimientos.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-text-placeholder">Sin actividad registrada aún</p>
                ) : (
                    <div className="divide-y divide-ui-divider">
                        {ticket.seguimientos.map((s) => (
                            <div
                                key={s.id}
                                className={`px-5 py-4 ${s.tipo_accion === 'COMENTARIO' && !s.es_publico ? 'bg-amber-500/5 border-l-2 border-amber-500/40' : ''}`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-full">
                                            {TIPO_ACCION_LABEL[s.tipo_accion] ?? s.tipo_accion}
                                        </span>
                                        {s.tipo_accion === 'COMENTARIO' && !s.es_publico && (
                                            <span className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                                Nota interna
                                            </span>
                                        )}
                                        {s.estado_anterior && s.estado_nuevo && (
                                            <span className="text-xs text-text-muted">{s.estado_anterior} → {s.estado_nuevo}</span>
                                        )}
                                    </div>
                                    <span className="text-xs text-text-muted flex-shrink-0">{formatearFechaHora(s.fecha)}</span>
                                </div>
                                <p className="text-xs text-text-muted mb-1">
                                    por <span className="font-medium text-text-main">{s.usuario.nombre}</span>
                                </p>
                                {s.comentario && <p className="text-sm text-text-main mt-1 whitespace-pre-wrap">{s.comentario}</p>}
                            </div>
                        ))}
                    </div>
                )}

                {puedeCommentar && (
                    <div className="px-5 py-4 border-t border-ui-divider bg-surface-muted/40">
                        <p className="text-xs font-medium text-text-muted mb-2">Agregar nota</p>
                        <textarea
                            value={comentario}
                            onChange={(e) => setComentario(e.target.value)}
                            rows={3}
                            placeholder="Escribe una nota sobre el avance..."
                            className="block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary resize-none"
                        />
                        <div className="flex items-center justify-between mt-3">
                            <label className="flex items-center gap-2 text-sm text-text-muted cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={esPublico}
                                    onChange={(e) => setEsPublico(e.target.checked)}
                                    className="rounded border-ui-border accent-brand-primary focus:ring-brand-primary"
                                />
                                Visible para el solicitante
                            </label>
                            <button
                                onClick={handleEnviarComentario}
                                disabled={!comentario.trim() || agregarComentario.isPending}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {agregarComentario.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                Enviar
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <EvaluarTicketModal isOpen={isEvaluarOpen} onClose={() => setEvaluarOpen(false)} ticketId={id!} />

            {
                (user?.rol === 'TECNICO' || user?.rol === 'ADMINISTRADOR') && (
                    <VincularActivoModal
                        isOpen={vincularActivoOpen}
                        onClose={() => setVincularActivoOpen(false)}
                        ticketId={ticket.id}
                        areaId={ticket.area_id}
                    />
                )
            }
        </div >
    );
};