// web/src/features/tickets/TicketDetallePage.tsx
import { useParams, useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Ticket as TicketIcon, User, Clock,
    CheckCircle2, MessageSquare, Paperclip, Star,
    Loader2, AlertCircle, Send, Monitor, X, BadgeAlert
} from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useTicketDetalle, useAgregarComentario } from './hooks/useTickets';
import { EvaluarTicketModal } from './components/EvaluarTicketModal';
import { useAuth } from '../../hooks/useAuth';
import { TicketsAPI } from './api/tickets.api';
import { useActivosSelector, useActivosPorArea } from '../catalogos/hooks/useCatalogos';
import type { EstadoTicket, Prioridad } from '../../types';

// ── Constantes de presentación ────────────────────────────────────────────────
const ESTADO_CONFIG: Record<EstadoTicket, { label: string; className: string }> = {
    PENDIENTE: { label: 'Pendiente', className: 'bg-gray-100 text-gray-700 border-gray-200' },
    ASIGNADO: { label: 'Asignado', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    EN_PROGRESO: { label: 'En progreso', className: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
    EN_ESPERA: { label: 'En espera', className: 'bg-amber-100 text-amber-700 border-amber-200' },
    RESUELTO: { label: 'Resuelto', className: 'bg-green-100 text-green-700 border-green-200' },
    CERRADO: { label: 'Cerrado', className: 'bg-slate-100 text-slate-600 border-slate-200' },
    CANCELADO: { label: 'Cancelado', className: 'bg-red-100 text-red-700 border-red-200' },
};

const PRIORIDAD_CONFIG: Record<Prioridad, { label: string; className: string }> = {
    BAJA: { label: 'Baja', className: 'text-green-600' },
    MEDIA: { label: 'Media', className: 'text-yellow-600' },
    ALTA: { label: 'Alta', className: 'text-orange-600' },
    CRITICA: { label: 'Crítica', className: 'text-red-600 font-bold' },
};

const TIPO_ACCION_LABEL: Record<string, string> = {
    CREACION: 'Ticket creado',
    ASIGNACION: 'Asignación',
    CAMBIO_ESTADO: 'Cambio de estado',
    COMENTARIO: 'Comentario',
    RESOLUCION: 'Resolución',
    EVALUACION: 'Evaluación',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatearFecha = (iso: string) =>
    new Date(iso).toLocaleString('es-PE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

const formatearTiempo = (min: number | null | undefined): string => {
    if (!min) return '—';
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

// ── Hook para vincular activo al ticket ───────────────────────────────────────
const useVincularActivo = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (activoId: string | null) =>
            TicketsAPI.vincularActivo({ ticketId, activoId }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['tickets', 'detalle', ticketId],
            });
        },
    });
};

// ── Componente principal ──────────────────────────────────────────────────────
export const TicketDetallePage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const { data: ticket, isLoading, isError } = useTicketDetalle(id!);
    const agregarComentario = useAgregarComentario(id!);

    const [comentario, setComentario] = useState('');
    const [esPublico, setEsPublico] = useState(false);
    const [isEvaluarOpen, setEvaluarOpen] = useState(false);
    const [vincularActivoOpen, setVincularActivoOpen] = useState(false);

    // ── Estados de carga / error ──────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    if (isError || !ticket) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <AlertCircle className="h-12 w-12 text-red-400" />
                <p className="text-gray-500">No se pudo cargar el ticket</p>
                <button
                    onClick={() => navigate('/tickets')}
                    className="text-blue-600 hover:underline text-sm"
                >
                    Volver a tickets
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
    const puedeCommentar = (esTecnico || esAdmin) &&
        ticket.estado !== 'CERRADO' &&
        ticket.estado !== 'CANCELADO';

    // ── Handler comentario ────────────────────────────────────────────────────
    const handleEnviarComentario = () => {
        if (!comentario.trim()) return;
        agregarComentario.mutate(
            { comentario: comentario.trim(), es_publico: esPublico },
            { onSuccess: () => setComentario('') }
        );
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="space-y-6 max-w-4xl mx-auto">

            {/* Breadcrumb */}
            <button
                onClick={() => navigate('/tickets')}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
            >
                <ArrowLeft className="h-4 w-4" />
                Volver a tickets
            </button>

            {/* Cabecera del ticket > bg-gradient-to-r from-slate-800 to-slate-700*/}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="bg-gradient-radial-center p-6 text-white">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center">
                                <TicketIcon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="text-xs font-mono text-slate-300">
                                    {ticket.numero_ticket}
                                </p>
                                <h1 className="text-xl font-bold mt-0.5">{ticket.titulo}</h1>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${estadoConf.className}`}>
                                {estadoConf.label}
                            </span>
                            {/* <span className={`text-sm font-semibold ${prioridadConf.className}`}>
                                ▲ {prioridadConf.label}
                            </span> */}
                            <span
                                className={`inline-flex items-center gap-0.5 text-sm font-semibold ${prioridadConf.className}`}
                            >
                                <BadgeAlert className="h-4 w-4" />
                                {prioridadConf.label}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Metadatos */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-gray-100 border-t border-gray-100">
                    {[
                        {
                            icon: User,
                            label: 'Solicitante',
                            value: ticket.solicitante?.nombre ?? '—',
                        },
                        {
                            icon: User,
                            label: 'Técnico',
                            value: ticket.tecnico?.nombre ?? 'Sin asignar',
                        },
                        {
                            icon: TicketIcon,
                            label: 'Categoría',
                            value: ticket.categoria?.nombre ?? '—',
                        },
                        {
                            icon: Clock,
                            label: 'Tiempo atención',
                            value: formatearTiempo(ticket.tiempo_atencion_min),
                        },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="p-4">
                            <div className="flex items-center gap-1.5 mb-1">
                                <Icon className="h-3.5 w-3.5 text-gray-400" />
                                <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
                                    {label}
                                </p>
                            </div>
                            <p className="text-sm font-semibold text-gray-800">{value}</p>
                        </div>
                    ))}
                </div>

                {/* Descripción */}
                <div className="px-5 py-4 border-t border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                        Descripción
                    </p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {ticket.descripcion}
                    </p>
                </div>

                {/* Equipo involucrado */}
                <div className={`px-5 py-4 border-t border-gray-100 ${ticket.activo ? 'bg-gray-50' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-gray-400" />
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Equipo involucrado
                            </p>
                        </div>
                        {/* El técnico/admin puede vincular un activo si no hay ninguno */}
                        {!ticket.activo &&
                            (user?.rol === 'TECNICO' || user?.rol === 'ADMINISTRADOR') &&
                            ticket.estado !== 'CERRADO' &&
                            ticket.estado !== 'CANCELADO' && (
                                <button
                                    onClick={() => setVincularActivoOpen(true)}
                                    className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                                >
                                    + Vincular equipo
                                </button>
                            )}
                    </div>

                    {ticket.activo ? (
                        <div className="mt-2 flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-slate-200 flex items-center justify-center flex-shrink-0">
                                <Monitor className="h-4 w-4 text-slate-500" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-gray-900">
                                    {ticket.activo.marca} {ticket.activo.modelo}
                                </p>
                                <p className="text-xs font-mono text-gray-400">
                                    {ticket.activo.codigo_patrimonial}
                                </p>
                                {ticket.activo.area && (
                                    <p className="text-xs text-gray-400">
                                        Área: {ticket.activo.area.nombre}
                                    </p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="mt-1.5 text-sm text-gray-400 italic">
                            Ningún equipo involucrado
                        </p>
                    )}
                </div>

                {/* Solución aplicada — visible solo si está resuelta */}
                {ticket.solucion_aplicada && (
                    <div className="px-5 py-4 border-t border-gray-100 bg-green-50">
                        <div className="flex items-center gap-2 mb-2">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <p className="text-xs font-medium text-green-700 uppercase tracking-wide">
                                Solución aplicada
                            </p>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">
                            {ticket.solucion_aplicada}
                        </p>
                    </div>
                )}
            </div>

            {/* Evaluación — si ya existe */}
            {ticket.evaluacion && (
                <div className="bg-white rounded-xl border border-yellow-200 shadow-sm p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                        <h2 className="text-sm font-semibold text-gray-900">
                            Evaluación del solicitante
                        </h2>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                                key={i}
                                className={`h-5 w-5 ${i < ticket.evaluacion!.calificacion
                                    ? 'text-yellow-400 fill-yellow-400'
                                    : 'text-gray-200'
                                    }`}
                            />
                        ))}
                        <span className="ml-2 text-sm font-medium text-gray-700">
                            {ticket.evaluacion.calificacion} / 5
                        </span>
                    </div>
                    {ticket.evaluacion.comentario && (
                        <p className="text-sm text-gray-600 italic">
                            "{ticket.evaluacion.comentario}"
                        </p>
                    )}
                </div>
            )}

            {/* Botón evaluar */}
            {puedeEvaluar && (
                <div className="flex justify-end">
                    <button
                        onClick={() => setEvaluarOpen(true)}
                        className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white px-5 py-2 rounded-md font-medium text-sm transition-colors"
                    >
                        <Star className="h-4 w-4" />
                        Evaluar y cerrar ticket
                    </button>
                </div>
            )}

            {/* Adjuntos */}
            {ticket.adjuntos.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Paperclip className="h-5 w-5 text-gray-500" />
                        <h2 className="text-sm font-semibold text-gray-900">
                            Archivos adjuntos ({ticket.adjuntos.length})
                        </h2>
                    </div>
                    <div className="space-y-2">
                        {ticket.adjuntos.map((adj) => (
                            <div
                                key={adj.id}
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
                            >
                                <div className="flex items-center gap-3">
                                    <Paperclip className="h-4 w-4 text-gray-400" />
                                    <div>
                                        <p className="text-sm font-medium text-gray-800">
                                            {adj.nombre_archivo}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            {(adj.tamanio_bytes / 1024).toFixed(1)} KB ·{' '}
                                            {formatearFecha(adj.fecha_subida)}
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={`/api/v1${adj.ruta}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:underline font-medium"
                                >
                                    Descargar
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Historial de seguimiento */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
                    <MessageSquare className="h-5 w-5 text-blue-600" />
                    <h2 className="text-sm font-semibold text-gray-900">
                        Historial de seguimiento
                    </h2>
                    <span className="ml-auto text-xs text-gray-400">
                        {ticket.seguimientos.length} entradas
                    </span>
                </div>

                {ticket.seguimientos.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-gray-400">
                        Sin actividad registrada aún
                    </p>
                ) : (
                    <div className="divide-y divide-gray-50">
                        {ticket.seguimientos.map((s) => (
                            <div
                                key={s.id}
                                className={`px-5 py-4 ${s.tipo_accion === 'COMENTARIO' && !s.es_publico
                                    ? 'bg-amber-50 border-l-2 border-amber-300'
                                    : ''
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                                            {TIPO_ACCION_LABEL[s.tipo_accion] ?? s.tipo_accion}
                                        </span>
                                        {s.tipo_accion === 'COMENTARIO' && !s.es_publico && (
                                            <span className="text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                Nota interna
                                            </span>
                                        )}
                                        {s.estado_anterior && s.estado_nuevo && (
                                            <span className="text-xs text-gray-400">
                                                {s.estado_anterior} → {s.estado_nuevo}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-gray-400 flex-shrink-0">
                                        {formatearFecha(s.fecha)}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mb-1">
                                    por <span className="font-medium">{s.usuario.nombre}</span>
                                </p>
                                {s.comentario && (
                                    <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                                        {s.comentario}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Caja de comentario para técnico/admin */}
                {puedeCommentar && (
                    <div className="px-5 py-4 border-t border-gray-100 bg-gray-50">
                        <p className="text-xs font-medium text-gray-600 mb-2">
                            Agregar nota
                        </p>
                        <textarea
                            value={comentario}
                            onChange={(e) => setComentario(e.target.value)}
                            rows={3}
                            placeholder="Escribe una nota sobre el avance..."
                            className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500 resize-none"
                        />
                        <div className="flex items-center justify-between mt-3">
                            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={esPublico}
                                    onChange={(e) => setEsPublico(e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                Visible para el solicitante
                            </label>
                            <button
                                onClick={handleEnviarComentario}
                                disabled={!comentario.trim() || agregarComentario.isPending}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {agregarComentario.isPending
                                    ? <Loader2 className="h-4 w-4 animate-spin" />
                                    : <Send className="h-4 w-4" />
                                }
                                Enviar
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal de evaluación */}
            <EvaluarTicketModal
                isOpen={isEvaluarOpen}
                onClose={() => setEvaluarOpen(false)}
                ticketId={id!}
            />

            {/* Modal de vinculación de equipo al ticket */}
            <VincularActivoModal
                isOpen={vincularActivoOpen}
                onClose={() => setVincularActivoOpen(false)}
                ticketId={ticket.id}
                areaId={ticket.area_id}
            />
        </div>
    );
};

// ── Modal: vincular activo al ticket ─────────────────────────────────────────
interface VincularActivoModalProps {
    isOpen: boolean;
    onClose: () => void;
    ticketId: string;
    areaId: string;
}

const VincularActivoModal = ({ isOpen, onClose, ticketId, areaId }: VincularActivoModalProps) => {
    const vincular = useVincularActivo(ticketId);
    const { data: todosLosActivos = [], isLoading } = useActivosSelector();
    const activosDelArea = useActivosPorArea(todosLosActivos, areaId);

    const [activoId, setActivoId] = useState<string>('');

    if (!isOpen) return null;

    const handleConfirmar = () => {
        vincular.mutate(activoId || null, { onSuccess: onClose });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex items-center gap-2 p-5 border-b">
                    <Monitor className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">
                        Vincular equipo al ticket
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="p-5 space-y-4">
                    <p className="text-sm text-gray-500">
                        Selecciona el equipo que está involucrado en esta incidencia.
                        Se muestran los equipos operativos del área que originó el ticket.
                    </p>

                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-6 text-gray-400">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span className="text-sm">Cargando equipos...</span>
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Equipo
                            </label>
                            <select
                                value={activoId}
                                onChange={(e) => setActivoId(e.target.value)}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Sin equipo específico</option>
                                {activosDelArea.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        [{a.codigo_patrimonial}] {a.marca} {a.modelo}
                                    </option>
                                ))}
                            </select>
                            {activosDelArea.length === 0 && (
                                <p className="mt-1.5 text-xs text-amber-600">
                                    No hay equipos operativos registrados en el área de este ticket.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={vincular.isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmar}
                            disabled={vincular.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70"
                        >
                            {vincular.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};