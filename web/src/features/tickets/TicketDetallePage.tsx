// web/src/features/tickets/TicketDetallePage.tsx
import { useParams } from 'react-router-dom';
import {
    Ticket as TicketIcon, User, Clock,
    CheckCircle2, MessageSquare, Paperclip, Star,
    Loader2, Send, Monitor, BadgeAlert,
} from 'lucide-react';
import { useState } from 'react';
import { IconoActivoConLightbox } from '../../components/ui/IconoActivoConLightbox';

import { useOrigenNavegacion } from '../../hooks/useOrigenNavegacion';
import type { OrigenNavegacion } from '../../types/navegacion';

import { useTicketDetalle, useAgregarComentario } from './hooks/useTickets';
import { EvaluarTicketModal } from './components/EvaluarTicketModal';
import { VincularActivoModal } from './components/VincularActivoModal';
import { useAuth } from '../../hooks/useAuth';
import { ReclasificarTicketModal } from './components/ReclasificarTicketModal';
import { TIPO_LABEL, CANAL_LABEL } from './utils/clasificacion';
import { api } from '../../config/axios';
import type { Prioridad } from './api/tickets.api';
import { formatearFechaHora, formatearDuracion } from '../../utils/formato.util';
import { BackLink, DetailField, DetailHeaderCard, DetailPageStatus, StatusBadge } from '../../components/ui';
import { ESTADO_TICKET_CONFIG, PRIORIDAD_CONFIG } from './ticket.presentation';

// Indicador de prioridad del header: texto + ícono, sin fondo — distinto
// a cualquier Badge del kit (esos siempre llevan fondo/borde) y usado acá
// una sola vez, así que se queda como mapa local en vez de forzarlo al
// sistema de tonos compartido.
const PRIORIDAD_TEXT_CLASS: Record<Prioridad, string> = {
    BAJA: 'text-emerald-600 dark:text-emerald-400',
    MEDIA: 'text-amber-600 dark:text-amber-400',
    ALTA: 'text-orange-600 dark:text-orange-400',
    CRITICA: 'text-rose-600 dark:text-rose-400 font-bold',
};

const TIPO_ACCION_LABEL: Record<string, string> = {
    CREACION: 'Ticket creado',
    ASIGNACION: 'Asignación',
    CAMBIO_ESTADO: 'Cambio de estado',
    COMENTARIO: 'Comentario',
    RESOLUCION: 'Resolución',
    CAMBIO_PRIORIDAD: 'Reclasificación',
    EVALUACION: 'Evaluación',
};

export type TicketOrigenNavegacion = OrigenNavegacion;

export const TicketDetallePage = () => {
    // const { id } = useParams<{ id: string }>();
    // const { user } = useAuth();
    // const { data: ticket, isLoading, isError } = useTicketDetalle(id!);
    // const agregarComentario = useAgregarComentario(id!);
    const { id } = useParams<{ id: string }>();
    const ticketId = id ?? '';
    const { user } = useAuth();
    const [reclasificando, setReclasificando] = useState(false);

    const { data: ticket, isLoading, isError } = useTicketDetalle(ticketId);
    const agregarComentario = useAgregarComentario(ticketId);

    const [comentario, setComentario] = useState('');
    const [esPublico, setEsPublico] = useState(false);
    const [isEvaluarOpen, setEvaluarOpen] = useState(false);
    const [vincularActivoOpen, setVincularActivoOpen] = useState(false);

    const { origenLabel, handleVolver } = useOrigenNavegacion({
        from: '/tickets',
        fromLabel: 'Volver a tickets',
    });

    if (isLoading || isError || !ticket) {
        return (
            <DetailPageStatus
                isLoading={isLoading}
                isError={isError || !ticket}
                errorMessage="No se pudo cargar el ticket"
                backLabel={origenLabel}
                onBack={handleVolver}
            />
        );
    }

    const esSolicitante = user?.id === ticket.solicitante_id;
    const esTecnico = user?.id === ticket.tecnico_id;
    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const puedeEvaluar = esSolicitante && ticket.estado === 'RESUELTO' && !ticket.evaluacion;
    // Misma regla que la API: gestiona el personal; el solicitante responde en público
    const gestiona = esAdmin || esTecnico || (user?.rol === 'TECNICO' && ticket.estado === 'PENDIENTE' && !ticket.tecnico);
    const puedeCommentar = (gestiona || esSolicitante) && ticket.estado !== 'CERRADO' && ticket.estado !== 'CANCELADO';

    const evaluacion = ticket.evaluacion; // capturado una vez: el narrowing de una const local sí sobrevive dentro de closures anidados

    const handleEnviarComentario = () => {
        if (!comentario.trim()) return;
        agregarComentario.mutate(
            { comentario: comentario.trim(), es_publico: gestiona ? esPublico : true },
            { onSuccess: () => { setComentario(''); } }
        );
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <BackLink label={origenLabel} onClick={handleVolver} />

            <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
                <DetailHeaderCard
                    icon={
                        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-brand-primary/10">
                            <TicketIcon className="h-7 w-7 text-brand-primary" />
                        </div>
                    }
                    meta={<p className="text-xs font-mono text-text-muted">{ticket.numero_ticket}</p>}
                    title={ticket.titulo}
                    status={
                        <>
                            <StatusBadge status={ticket.estado} config={ESTADO_TICKET_CONFIG} size="md" />
                            <span className={`inline-flex items-center gap-0.5 text-sm font-semibold ${PRIORIDAD_TEXT_CLASS[ticket.prioridad]}`}>
                                <BadgeAlert className="h-4 w-4" />
                                {PRIORIDAD_CONFIG[ticket.prioridad].label}
                            </span>
                            <span className="text-sm text-text-muted">
                                {TIPO_LABEL[ticket.tipo]} · {CANAL_LABEL[ticket.canal]}
                            </span>
                            {(user?.rol === 'ADMINISTRADOR' || (user?.rol === 'TECNICO' && ticket.tecnico?.id === user.id)) &&
                                !['RESUELTO', 'CERRADO', 'CANCELADO'].includes(ticket.estado) && (
                                    <button
                                        type="button"
                                        onClick={() => { setReclasificando(true); }}
                                        className="text-xs font-medium text-brand-primary hover:underline"
                                    >
                                        Reclasificar
                                    </button>
                                )}
                        </>
                    }
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-ui-divider border-t border-ui-divider">
                    <DetailField icon={User} label="Solicitante">{ticket.solicitante?.nombre ?? '—'}</DetailField>
                    <DetailField icon={User} label="Técnico">{ticket.tecnico?.nombre ?? 'Sin asignar'}</DetailField>
                    {ticket.servicio && (
                        <DetailField icon={TicketIcon} label="Servicio">{ticket.servicio.nombre}</DetailField>
                    )}
                    <DetailField icon={TicketIcon} label="Categoría">{ticket.categoria?.nombre ?? '—'}</DetailField>
                    <DetailField icon={Clock} label="Tiempo atención">{formatearDuracion(ticket.tiempo_atencion_min)}</DetailField>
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
                                    onClick={() => { setVincularActivoOpen(true); }}
                                    className="text-xs font-medium text-brand-primary hover:opacity-80 hover:underline transition-opacity"
                                >
                                    + Vincular equipo
                                </button>
                            )}
                    </div>

                    {ticket.activo ? (
                        <div className="mt-2 flex items-center gap-3">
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

            {/* {ticket.evaluacion && (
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
            )} */}
            {evaluacion && (
                <div className="bg-surface-main rounded-xl border border-yellow-500/30 shadow-sm p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                        <h2 className="text-sm font-semibold text-text-main">Evaluación del solicitante</h2>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                                key={i}
                                className={`h-5 w-5 ${i < evaluacion.calificacion ? 'text-yellow-400 fill-yellow-400' : 'text-surface-hover'}`}
                            />
                        ))}
                        <span className="ml-2 text-sm font-medium text-text-main">{evaluacion.calificacion} / 5</span>
                    </div>
                    {evaluacion.comentario && (
                        <p className="text-sm text-text-muted italic">"{evaluacion.comentario}"</p>
                    )}
                </div>
            )}

            {puedeEvaluar && (
                <div className="flex justify-end">
                    <button
                        onClick={() => { setEvaluarOpen(true); }}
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
            )}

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
                                className={`px-5 py-4 ${(!s.es_publico || s.tipo_accion === 'CAMBIO_PRIORIDAD') ? 'bg-amber-500/5 border-l-2 border-amber-500/40' : ''}`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-full">
                                            {TIPO_ACCION_LABEL[s.tipo_accion] ?? s.tipo_accion}
                                        </span>
                                        {(!s.es_publico || s.tipo_accion === 'CAMBIO_PRIORIDAD') && (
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
                        <p className="text-xs font-medium text-text-muted mb-2">{gestiona ? 'Agregar nota' : 'Responder'}</p>
                        <textarea
                            value={comentario}
                            onChange={(e) => { setComentario(e.target.value); }}
                            rows={3}
                            aria-label={gestiona ? 'Nota de seguimiento' : 'Respuesta al equipo de TIC'}
                            maxLength={1000}
                            placeholder={gestiona ? 'Escribe una nota sobre el avance...' : 'Escribe tu respuesta al equipo de TIC...'}
                            className="block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary resize-none"
                        />
                        <div className="flex items-center justify-between mt-3">
                            {gestiona ? (
                            <label className="flex items-center gap-2 text-sm text-text-muted cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={esPublico}
                                    onChange={(e) => { setEsPublico(e.target.checked); }}
                                    className="rounded border-ui-border accent-brand-primary focus:ring-brand-primary"
                                />
                                Visible para el solicitante
                            </label>
                            ) : (
                                <span className="text-xs text-text-muted">Tu respuesta la verá el equipo de TIC</span>
                            )}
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

            {/* <EvaluarTicketModal isOpen={isEvaluarOpen} onClose={() => { setEvaluarOpen(false); }} ticketId={id!} /> */}
            <EvaluarTicketModal isOpen={isEvaluarOpen} onClose={() => { setEvaluarOpen(false); }} ticketId={ticketId} />

            {(user?.rol === 'TECNICO' || user?.rol === 'ADMINISTRADOR') && (
                <VincularActivoModal
                    isOpen={vincularActivoOpen}
                    onClose={() => { setVincularActivoOpen(false); }}
                    ticketId={ticket.id}
                    areaId={ticket.area_id}
                />
            )}
            {reclasificando && (
                <ReclasificarTicketModal ticket={ticket} onClose={() => { setReclasificando(false); }} />
            )}
        </div>
    );
};