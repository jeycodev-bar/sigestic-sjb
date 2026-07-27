// // web/src/features/inventario/ActivoDetallePage.tsx
// import { useState } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import {
//     ArrowLeft, Monitor, MapPin, User, Calendar,
//     Newspaper, Coins, Ticket as TicketIcon, Wrench,
//     ArrowRightLeft, Loader2, AlertCircle, CheckCircle2,
//     Settings2,
// } from 'lucide-react';
// import { useActivoDetalle } from './hooks/useInventario';
// import { useAuth } from '../../hooks/useAuth';
// import { AsignarUsuarioModal } from './components/AsignarUsuarioModal';
// import { CambiarEstadoActivoModal } from './components/CambiarEstadoActivoModal';
// import { ImagenActivoUploader } from './components/ImagenActivoUploader';
// import type {
//     EstadoActivo, EstadoTicket, Prioridad,
//     EstadoMantenimiento, TipoMantenimiento,
// } from '../../types';

// // ── Configuraciones de presentación ──────────────────────────────────────────

// const ESTADO_ACTIVO_CONFIG: Record<EstadoActivo, {
//     label: string;
//     badge: string; // para el header (sobre fondo oscuro)
//     indicator: string; // punto de color para la celda de estado
// }> = {
//     OPERATIVO: {
//         label: 'Operativo',
//         badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
//         indicator: 'bg-emerald-400',
//     },
//     EN_MANTENIMIENTO: {
//         label: 'En mantenimiento',
//         badge: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
//         indicator: 'bg-amber-400',
//     },
//     DE_BAJA: {
//         label: 'De baja',
//         badge: 'bg-red-500/20 text-red-300 border border-red-500/30',
//         indicator: 'bg-red-400',
//     },
//     EN_ALMACEN: {
//         label: 'En almacén',
//         badge: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
//         indicator: 'bg-slate-400',
//     },
// };

// const ESTADO_TICKET_COLOR: Record<EstadoTicket, string> = {
//     PENDIENTE: 'bg-gray-100   text-gray-700',
//     ASIGNADO: 'bg-blue-100   text-blue-700',
//     EN_PROGRESO: 'bg-indigo-100 text-indigo-700',
//     EN_ESPERA: 'bg-orange-100 text-orange-700',
//     RESUELTO: 'bg-green-100  text-green-700',
//     CERRADO: 'bg-slate-100  text-slate-600',
//     CANCELADO: 'bg-red-100    text-red-700',
// };

// const PRIORIDAD_COLOR: Record<Prioridad, string> = {
//     BAJA: 'text-green-600',
//     MEDIA: 'text-yellow-600',
//     ALTA: 'text-orange-600',
//     CRITICA: 'text-red-600 font-bold',
// };

// const ESTADO_MANTENIMIENTO_CONFIG: Record<EstadoMantenimiento, {
//     label: string;
//     className: string;
// }> = {
//     PROGRAMADO: { label: 'Programado', className: 'bg-blue-100   text-blue-700' },
//     EN_EJECUCION: { label: 'En ejecución', className: 'bg-amber-100  text-amber-700' },
//     FINALIZADO: { label: 'Finalizado', className: 'bg-green-100  text-green-700' },
//     CANCELADO: { label: 'Cancelado', className: 'bg-red-100    text-red-700' },
// };

// const TIPO_MANTENIMIENTO_CONFIG: Record<TipoMantenimiento, {
//     label: string;
//     className: string;
// }> = {
//     PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-100 text-indigo-700' },
//     CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-100 text-orange-700' },
// };

// // ── Componente ────────────────────────────────────────────────────────────────
// export const ActivoDetallePage = () => {
//     const { id } = useParams<{ id: string }>();
//     const navigate = useNavigate();
//     const { user } = useAuth();

//     const { data: activo, isLoading, isError } = useActivoDetalle(id!);

//     const [isAsignarOpen, setAsignarOpen] = useState(false);
//     const [estadoModalOpen, setEstadoModalOpen] = useState(false);

//     const esAdmin = user?.rol === 'ADMINISTRADOR';
//     const esTecnicoOAdmin = user?.rol === 'ADMINISTRADOR' || user?.rol === 'TECNICO';

//     // ── Estados de carga / error ──────────────────────────────────────────────
//     if (isLoading) {
//         return (
//             <div className="flex justify-center items-center h-64">
//                 <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
//             </div>
//         );
//     }

//     if (isError || !activo) {
//         return (
//             <div className="flex flex-col items-center justify-center h-64 gap-4">
//                 <AlertCircle className="h-12 w-12 text-red-400" />
//                 <p className="text-gray-500">No se pudo cargar el activo</p>
//                 <button
//                     onClick={() => navigate('/inventario')}
//                     className="text-blue-600 hover:underline text-sm"
//                 >
//                     Volver al inventario
//                 </button>
//             </div>
//         );
//     }

//     const estadoConf = ESTADO_ACTIVO_CONFIG[activo.estado];

//     return (
//         <div className="space-y-6 max-w-5xl mx-auto">

//             {/* Breadcrumb */}
//             <button
//                 onClick={() => navigate('/inventario')}
//                 className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
//             >
//                 <ArrowLeft className="h-4 w-4" />
//                 Volver al inventario
//             </button>

//             {/* ── Ficha principal ─────────────────────────────────────────── */}
//             <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

//                 {/* Header */}
//                 <div className="bg-gradient-wave p-6 text-white">
//                     <div className="flex items-start justify-between gap-4 flex-wrap">

//                         {/* Identidad del activo */}
//                         <div className="flex items-center gap-4">
//                             <div className="h-14 w-14 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
//                                 <Monitor className="h-7 w-7 text-white" />
//                             </div>
//                             <div>
//                                 <p className="text-xs font-mono text-slate-300 mb-0.5">
//                                     {activo.codigo_patrimonial}
//                                 </p>
//                                 <h1 className="text-xl font-bold leading-tight">
//                                     {activo.marca} {activo.modelo}
//                                 </h1>
//                                 {activo.nombre && (
//                                     <p className="text-sm text-slate-300 mt-0.5">
//                                         {activo.nombre}
//                                     </p>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Estado + acción de cambio */}
//                         <div className="flex flex-col items-end gap-2">
//                             {/* Badge de estado — visual únicamente */}
//                             <span className={`
//                                 inline-flex items-center gap-1.5
//                                 px-3 py-1.5 rounded-full
//                                 text-xs font-semibold
//                                 ${estadoConf.badge}
//                             `}>
//                                 <span className={`h-1.5 w-1.5 rounded-full ${estadoConf.indicator}`} />
//                                 {estadoConf.label}
//                             </span>

//                             {/* Botón de cambio de estado —
//                                 separado del badge para no confundir
//                                 información con acción */}
//                             {esTecnicoOAdmin && activo.estado !== 'DE_BAJA' && (
//                                 <button
//                                     onClick={() => setEstadoModalOpen(true)}
//                                     className="
//                                         flex items-center gap-1.5
//                                         px-3 py-1.5 rounded-lg
//                                         bg-white/10 hover:bg-white/20
//                                         border border-white/20 hover:border-white/40
//                                         text-white text-xs font-medium
//                                         transition-all duration-150
//                                         focus-visible:outline focus-visible:outline-2
//                                         focus-visible:outline-white
//                                     "
//                                     aria-label="Cambiar estado del activo"
//                                 >
//                                     <Settings2 className="h-3.5 w-3.5" />
//                                     Cambiar estado
//                                 </button>
//                             )}
//                         </div>
//                     </div>
//                 </div>

//                 {/* Imagen del equipo */}
//                 <div className="p-5 border-b border-gray-100">
//                     <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">
//                         Imagen del equipo
//                     </p>
//                     <ImagenActivoUploader
//                         activoId={activo.id}
//                         imagenUrl={activo.imagen_url ?? null}
//                         soloLectura={!esTecnicoOAdmin}
//                     />
//                 </div>

//                 {/* Grid de datos */}
//                 <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-gray-100 border-t border-gray-100">

//                     <CeldaDato icon={Newspaper} label="N° de Serie">
//                         {activo.numero_serie ?? 'No registrado'}
//                     </CeldaDato>

//                     <CeldaDato icon={Monitor} label="Categoría">
//                         {activo.categoria?.nombre ?? '—'}
//                     </CeldaDato>

//                     <CeldaDato icon={MapPin} label="Área actual">
//                         {activo.area?.nombre ?? '—'}
//                     </CeldaDato>

//                     {/* Celda de responsable — altura fija para evitar CLS */}
//                     <div className="p-4">
//                         <div className="flex items-center gap-1.5 mb-1">
//                             <User className="h-3.5 w-3.5 text-gray-400" />
//                             <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
//                                 Responsable
//                             </p>
//                         </div>

//                         {/* Zona de contenido con altura mínima fija —
//                             evita el CLS al pasar de "Sin asignar" a nombre + email */}
//                         <div className="min-h-[48px] flex flex-col justify-center">
//                             {activo.usuario_asignado ? (
//                                 <div>
//                                     <p className="text-sm font-semibold text-gray-800 leading-tight">
//                                         {activo.usuario_asignado.nombre}
//                                     </p>
//                                     <p className="text-xs text-gray-400 mt-0.5 truncate">
//                                         {activo.usuario_asignado.email}
//                                     </p>
//                                 </div>
//                             ) : (
//                                 <p className="text-sm text-gray-400 italic">
//                                     Sin asignar
//                                 </p>
//                             )}
//                         </div>

//                         {/* Botón de acción fuera de la zona de datos —
//                             no compite visualmente con el valor del campo */}
//                         {esAdmin && activo.estado !== 'DE_BAJA' && (
//                             <button
//                                 onClick={() => setAsignarOpen(true)}
//                                 className="
//                                     mt-2 flex items-center gap-1 text-xs font-medium
//                                     text-blue-600 hover:text-blue-800
//                                     underline-offset-2 hover:underline
//                                     transition-colors
//                                 "
//                             >
//                                 <User className="h-3 w-3" />
//                                 {activo.usuario_asignado ? 'Cambiar responsable' : 'Asignar responsable'}
//                             </button>
//                         )}
//                     </div>

//                     <CeldaDato icon={Calendar} label="Fecha adquisición">
//                         {activo.fecha_adquisicion
//                             ? new Date(activo.fecha_adquisicion).toLocaleDateString('es-PE')
//                             : 'No registrada'}
//                     </CeldaDato>

//                     <CeldaDato icon={TicketIcon} label="Tickets generados">
//                         {activo._count?.tickets ?? 0}
//                     </CeldaDato>

//                     <CeldaDato icon={Wrench} label="Mantenimientos">
//                         {activo._count?.mantenimientos ?? 0}
//                     </CeldaDato>

//                     <CeldaDato icon={Coins} label="Valor de compra">
//                         {activo.valor_compra
//                             ? `S/. ${Number(activo.valor_compra).toFixed(2)}`
//                             : 'No registrado'}
//                     </CeldaDato>
//                 </div>

//                 {/* Observaciones */}
//                 {activo.observaciones && (
//                     <div className="px-5 py-4 border-t border-gray-100 bg-gray-50">
//                         <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
//                             Observaciones
//                         </p>
//                         <p className="text-sm text-gray-700 whitespace-pre-wrap">
//                             {activo.observaciones}
//                         </p>
//                     </div>
//                 )}
//             </div>

//             {/* ── Historial de Tickets ─────────────────────────────────── */}
//             <HistorialSection
//                 icon={<TicketIcon className="h-5 w-5 text-blue-600" />}
//                 titulo="Historial de Tickets"
//                 contador={activo.tickets.length}
//                 vacio="Este equipo no ha generado tickets aún"
//             >
//                 {activo.tickets.map((ticket) => (
//                     <div
//                         key={ticket.id}
//                         onClick={() => navigate(`/tickets/${ticket.id}`)}
//                         className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
//                         role="button"
//                         tabIndex={0}
//                         onKeyDown={(e) => e.key === 'Enter' && navigate(`/tickets/${ticket.id}`)}
//                         aria-label={`Ver ticket ${ticket.numero_ticket}`}
//                     >
//                         <span className="font-mono text-xs text-blue-600 w-28 flex-shrink-0">
//                             {ticket.numero_ticket}
//                         </span>
//                         <div className="flex-1 min-w-0">
//                             <p className="text-sm font-medium text-gray-900 truncate">
//                                 {ticket.titulo}
//                             </p>
//                             <p className="text-xs text-gray-400">
//                                 {ticket.solicitante.nombre} ·{' '}
//                                 {new Date(ticket.fecha_creacion).toLocaleDateString('es-PE')}
//                             </p>
//                         </div>
//                         <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${PRIORIDAD_COLOR[ticket.prioridad]}`}>
//                             {ticket.prioridad}
//                         </span>
//                         <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${ESTADO_TICKET_COLOR[ticket.estado]}`}>
//                             {ticket.estado}
//                         </span>
//                     </div>
//                 ))}
//             </HistorialSection>

//             {/* ── Historial de Mantenimientos ──────────────────────────── */}
//             <HistorialSection
//                 icon={<Wrench className="h-5 w-5 text-amber-600" />}
//                 titulo="Historial de Mantenimientos"
//                 contador={activo.mantenimientos.length}
//                 vacio="Este equipo no tiene mantenimientos registrados"
//             >
//                 {activo.mantenimientos.map((m) => {
//                     const emConf = ESTADO_MANTENIMIENTO_CONFIG[m.estado];
//                     const tipoConf = TIPO_MANTENIMIENTO_CONFIG[m.tipo];
//                     return (
//                         <div key={m.id} className="flex items-start gap-4 px-5 py-3.5">
//                             <span className={`mt-0.5 flex-shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${tipoConf.className}`}>
//                                 {tipoConf.label}
//                             </span>
//                             <div className="flex-1 min-w-0">
//                                 <div className="flex items-center gap-2 flex-wrap">
//                                     <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${emConf.className}`}>
//                                         {emConf.label}
//                                     </span>
//                                     <span className="text-xs text-gray-400 flex items-center gap-1">
//                                         <User className="h-3 w-3" />
//                                         {m.tecnico.nombre}
//                                     </span>
//                                 </div>
//                                 <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500 flex-wrap">
//                                     <span className="flex items-center gap-1">
//                                         <Calendar className="h-3 w-3 text-gray-400" />
//                                         Programado:{' '}
//                                         <span className="font-medium text-gray-700">
//                                             {new Date(m.fecha_programada).toLocaleDateString('es-PE', {
//                                                 day: '2-digit', month: 'short', year: 'numeric',
//                                             })}
//                                         </span>
//                                     </span>
//                                     {m.fecha_realizada && (
//                                         <span className="flex items-center gap-1 text-green-600">
//                                             <CheckCircle2 className="h-3 w-3" />
//                                             Realizado:{' '}
//                                             <span className="font-medium">
//                                                 {new Date(m.fecha_realizada).toLocaleDateString('es-PE', {
//                                                     day: '2-digit', month: 'short', year: 'numeric',
//                                                 })}
//                                             </span>
//                                         </span>
//                                     )}
//                                 </div>
//                             </div>
//                         </div>
//                     );
//                 })}
//             </HistorialSection>

//             {/* ── Historial de Traslados ───────────────────────────────── */}
//             <HistorialSection
//                 icon={<ArrowRightLeft className="h-5 w-5 text-slate-500" />}
//                 titulo="Historial de Traslados"
//                 contador={activo.traslados.length}
//                 vacio="Este equipo no ha sido trasladado"
//             >
//                 {activo.traslados.map((traslado) => (
//                     <div key={traslado.id} className="px-5 py-3.5">
//                         <div className="flex items-center gap-2 text-sm flex-wrap">
//                             <span className="font-medium text-gray-700">
//                                 {traslado.origen_area.nombre}
//                             </span>
//                             <ArrowRightLeft className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
//                             <span className="font-medium text-blue-700">
//                                 {traslado.destino_area.nombre}
//                             </span>
//                             <span className="ml-auto text-xs text-gray-400">
//                                 {new Date(traslado.fecha_traslado).toLocaleDateString('es-PE')}
//                             </span>
//                         </div>
//                         <p className="text-xs text-gray-500 mt-1">{traslado.motivo}</p>
//                         <p className="text-xs text-gray-400 mt-0.5">
//                             Autorizado por: {traslado.usuario_autoriza.nombre}
//                         </p>
//                     </div>
//                 ))}
//             </HistorialSection>

//             {/* ── Modales ─────────────────────────────────────────────── */}
//             <AsignarUsuarioModal
//                 isOpen={isAsignarOpen}
//                 onClose={() => setAsignarOpen(false)}
//                 activo={activo}
//             />
//             <CambiarEstadoActivoModal
//                 isOpen={estadoModalOpen}
//                 onClose={() => setEstadoModalOpen(false)}
//                 activoId={activo.id}
//                 estadoActual={activo.estado}
//                 nombreActivo={`${activo.marca} ${activo.modelo} [${activo.codigo_patrimonial}]`}
//             />
//         </div>
//     );
// };

// // ── Subcomponentes ────────────────────────────────────────────────────────────

// // CeldaDato — elimina la repetición del grid de metadatos
// interface CeldaDatoProps {
//     icon: React.ElementType;
//     label: string;
//     children: React.ReactNode;
// }

// const CeldaDato = ({ icon: Icon, label, children }: CeldaDatoProps) => (
//     <div className="p-4">
//         <div className="flex items-center gap-1.5 mb-1">
//             <Icon className="h-3.5 w-3.5 text-gray-400" />
//             <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
//                 {label}
//             </p>
//         </div>
//         <p className="text-sm font-semibold text-gray-800">{children}</p>
//     </div>
// );

// // HistorialSection — encapsula la estructura repetida de cada sección de historial
// interface HistorialSectionProps {
//     icon: React.ReactNode;
//     titulo: string;
//     contador: number;
//     vacio: string;
//     children: React.ReactNode;
// }

// const HistorialSection = ({
//     icon, titulo, contador, vacio, children,
// }: HistorialSectionProps) => (
//     <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
//         <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
//             {icon}
//             <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>
//             <span className="ml-auto text-xs text-gray-400">
//                 Últimos {contador}
//             </span>
//         </div>
//         {contador === 0 ? (
//             <p className="px-5 py-8 text-center text-sm text-gray-400">{vacio}</p>
//         ) : (
//             <div className="divide-y divide-gray-50">{children}</div>
//         )}
//     </section>
// );





// web/src/features/inventario/ActivoDetallePage.tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Monitor, MapPin, User, Calendar,
    Newspaper, Coins, Ticket as TicketIcon, Wrench,
    ArrowRightLeft, Loader2, AlertCircle, CheckCircle2,
    FileEdit, UserPlus
} from 'lucide-react';
import { useActivoDetalle } from './hooks/useInventario';
import { useAuth } from '../../hooks/useAuth';
import { AsignarUsuarioModal } from './components/AsignarUsuarioModal';
import { CambiarEstadoActivoModal } from './components/CambiarEstadoActivoModal';
import { ImagenActivoUploader } from './components/ImagenActivoUploader';
import { ContextDropdown, type DropdownItem } from '../../components/ui/ContextDropdown';
import type {
    EstadoActivo, EstadoTicket, Prioridad,
    EstadoMantenimiento, TipoMantenimiento,
} from '../../types';

// ── CONFIGURACIONES DE PRESENTACIÓN (ESTÁTICAS) ──────────────────────────────

const ESTADO_ACTIVO_CONFIG: Record<EstadoActivo, {
    label: string;
    badge: string;
    indicator: string;
}> = {
    OPERATIVO: {
        label: 'Operativo',
        badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        indicator: 'bg-emerald-400',
    },
    EN_MANTENIMIENTO: {
        label: 'En mantenimiento',
        badge: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
        indicator: 'bg-amber-400',
    },
    DE_BAJA: {
        label: 'De baja',
        badge: 'bg-red-500/20 text-red-300 border border-red-500/30',
        indicator: 'bg-red-400',
    },
    EN_ALMACEN: {
        label: 'En almacén',
        badge: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
        indicator: 'bg-slate-400',
    },
};

const ESTADO_TICKET_COLOR: Record<EstadoTicket, string> = {
    PENDIENTE: 'bg-gray-100 text-gray-700',
    ASIGNADO: 'bg-blue-100 text-blue-700',
    EN_PROGRESO: 'bg-indigo-100 text-indigo-700',
    EN_ESPERA: 'bg-orange-100 text-orange-700',
    RESUELTO: 'bg-green-100 text-green-700',
    CERRADO: 'bg-slate-100 text-slate-600',
    CANCELADO: 'bg-red-100 text-red-700',
};

const PRIORIDAD_COLOR: Record<Prioridad, string> = {
    BAJA: 'text-green-600',
    MEDIA: 'text-yellow-600',
    ALTA: 'text-orange-600',
    CRITICA: 'text-red-600 font-bold',
};

const ESTADO_MANTENIMIENTO_CONFIG: Record<EstadoMantenimiento, {
    label: string;
    className: string;
}> = {
    PROGRAMADO: { label: 'Programado', className: 'bg-blue-100 text-blue-700' },
    EN_EJECUCION: { label: 'En ejecución', className: 'bg-amber-100 text-amber-700' },
    FINALIZADO: { label: 'Finalizado', className: 'bg-green-100 text-green-700' },
    CANCELADO: { label: 'Cancelado', className: 'bg-red-100 text-red-700' },
};

const TIPO_MANTENIMIENTO_CONFIG: Record<TipoMantenimiento, {
    label: string;
    className: string;
}> = {
    PREVENTIVO: { label: 'Preventivo', className: 'bg-indigo-100 text-indigo-700' },
    CORRECTIVO: { label: 'Correctivo', className: 'bg-orange-100 text-orange-700' },
};

// ── COMPONENTE PRINCIPAL ──────────────────────────────────────────────────────

export const ActivoDetallePage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Fallback seguro de ID para evitar excepciones en el hook de consulta
    const { data: activo, isLoading, isError } = useActivoDetalle(id ?? '');

    const [isAsignarOpen, setAsignarOpen] = useState(false);
    const [estadoModalOpen, setEstadoModalOpen] = useState(false);

    const esAdmin = user?.rol === 'ADMINISTRADOR';
    const esTecnicoOAdmin = user?.rol === 'ADMINISTRADOR' || user?.rol === 'TECNICO';

    // ── Cláusulas de Guarda (Early Returns) para Carga y Error ──
    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    if (isError || !activo) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <AlertCircle className="h-12 w-12 text-red-400" />
                <p className="text-gray-500">No se pudo cargar la información del activo</p>
                <button
                    onClick={() => navigate('/inventario')}
                    className="text-blue-600 hover:underline text-sm font-medium"
                >
                    Volver al inventario
                </button>
            </div>
        );
    }

    // ── Variables Derivadas Simples (Colocadas de forma segura post-guarda) ──
    const accionesEstado: DropdownItem[] = [
        {
            label: 'Cambiar estado del activo',
            icon: FileEdit,
            onClick: () => { setEstadoModalOpen(true); }
        }
    ];

    const accionesCustodia: DropdownItem[] = [
        {
            label: activo.usuario_asignado ? 'Modificar responsable' : 'Asignar responsable',
            icon: UserPlus,
            onClick: () => { setAsignarOpen(true); }
        }
    ];

    const estadoConf = ESTADO_ACTIVO_CONFIG[activo.estado];

    return (
        <div className="space-y-6 max-w-5xl mx-auto">

            {/* Navegación Retorno */}
            <button
                onClick={() => navigate('/inventario')}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors group"
            >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                Volver al inventario
            </button>

            {/* Ficha de Identidad del Activo */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

                {/* Header Principal */}
                <div className="bg-slate-900 p-6 text-white">
                    <div className="flex items-start justify-between gap-4 flex-wrap">

                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                                <Monitor className="h-7 w-7 text-white" />
                            </div>
                            <div>
                                <p className="text-xs font-mono text-slate-400 mb-0.5">
                                    {activo.codigo_patrimonial}
                                </p>
                                <h1 className="text-xl font-bold leading-tight">
                                    {activo.marca} {activo.modelo}
                                </h1>
                                {activo.nombre && (
                                    <p className="text-sm text-slate-400 mt-0.5">
                                        {activo.nombre}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Gestión de Estado con Contenedor de Inyección de Estilos */}
                        <div className="flex items-center gap-3">
                            <span className={`
                                inline-flex items-center gap-1.5
                                px-3 py-1.5 rounded-full
                                text-xs font-semibold
                                ${estadoConf.badge}
                            `}>
                                <span className={`h-1.5 w-1.5 rounded-full ${estadoConf.indicator}`} />
                                {estadoConf.label}
                            </span>

                            {esTecnicoOAdmin && activo.estado !== 'DE_BAJA' && (
                                <div className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                                    <ContextDropdown items={accionesEstado} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sección Multimedia */}
                <div className="p-6 border-b border-gray-100 bg-slate-50/50 flex justify-center items-center">
                    <div className="w-full max-w-xl bg-white rounded-xl p-4 border border-gray-200 shadow-xs">
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                            Imagen del equipo
                        </p>
                        <ImagenActivoUploader
                            activoId={activo.id}
                            imagenUrl={activo.imagen_url ?? null}
                            soloLectura={!esTecnicoOAdmin}
                        />
                    </div>
                </div>

                {/* Matriz Técnica de Atributos */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-gray-100 border-t border-gray-100">

                    <CeldaDato icon={Newspaper} label="N° de Serie">
                        {activo.numero_serie ?? 'No registrado'}
                    </CeldaDato>

                    <CeldaDato icon={Monitor} label="Categoría">
                        {activo.categoria?.nombre ?? '—'}
                    </CeldaDato>

                    <CeldaDato icon={MapPin} label="Área actual">
                        {activo.area?.nombre ?? '—'}
                    </CeldaDato>

                    {/* Bloque Asignación de Custodia */}
                    <div className="p-4 relative flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between gap-1.5 mb-1">
                                <div className="flex items-center gap-1.5">
                                    <User className="h-3.5 w-3.5 text-gray-400" />
                                    <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
                                        Responsable
                                    </p>
                                </div>
                                {esAdmin && activo.estado !== 'DE_BAJA' && (
                                    <div className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                                        <ContextDropdown items={accionesCustodia} />
                                    </div>
                                )}
                            </div>

                            <div className="min-h-[24px] flex flex-col justify-center">
                                {activo.usuario_asignado ? (
                                    <div>
                                        <p className="text-sm font-semibold text-gray-800 leading-tight">
                                            {activo.usuario_asignado.nombre}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5 truncate">
                                            {activo.usuario_asignado.email}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-400 italic">
                                        Sin asignar
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <CeldaDato icon={Calendar} label="Fecha adquisición">
                        {activo.fecha_adquisicion
                            ? new Date(activo.fecha_adquisicion).toLocaleDateString('es-PE')
                            : 'No registrada'}
                    </CeldaDato>

                    <CeldaDato icon={TicketIcon} label="Tickets generados">
                        {activo._count?.tickets ?? 0}
                    </CeldaDato>

                    <CeldaDato icon={Wrench} label="Mantenimientos">
                        {activo._count?.mantenimientos ?? 0}
                    </CeldaDato>

                    <CeldaDato icon={Coins} label="Valor de compra">
                        {activo.valor_compra
                            ? `S/. ${Number(activo.valor_compra).toFixed(2)}`
                            : 'No registrado'}
                    </CeldaDato>
                </div>

                {/* Notas / Observaciones Especiales */}
                {activo.observaciones && (
                    <div className="px-5 py-4 border-t border-gray-100 bg-gray-50">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                            Observaciones
                        </p>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">
                            {activo.observaciones}
                        </p>
                    </div>
                )}
            </div>

            {/* ── HISTORIAL DE TICKETS ─────────────────────────────────── */}
            <HistorialSection
                icon={<TicketIcon className="h-5 w-5 text-blue-600" />}
                titulo="Historial de Tickets"
                contador={activo.tickets.length}
                vacio="Este equipo no ha generado tickets aún"
            >
                {activo.tickets.map((ticket) => (
                    <div
                        key={ticket.id}
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                        className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                navigate(`/tickets/${ticket.id}`);
                            }
                        }}
                        aria-label={`Ver ticket número ${ticket.numero_ticket}`}
                    >
                        <span className="font-mono text-xs text-blue-600 w-28 flex-shrink-0">
                            {ticket.numero_ticket}
                        </span>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                                {ticket.titulo}
                            </p>
                            <p className="text-xs text-gray-400">
                                {ticket.solicitante.nombre} ·{' '}
                                {new Date(ticket.fecha_creacion).toLocaleDateString('es-PE')}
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

            {/* ── HISTORIAL DE MANTENIMIENTOS ──────────────────────────── */}
            <HistorialSection
                icon={<Wrench className="h-5 w-5 text-amber-600" />}
                titulo="Historial de Mantenimientos"
                contador={activo.mantenimientos.length}
                vacio="Este equipo no tiene mantenimientos registrados"
            >
                {activo.mantenimientos.map((m) => {
                    const emConf = ESTADO_MANTENIMIENTO_CONFIG[m.estado];
                    const tipoConf = TIPO_MANTENIMIENTO_CONFIG[m.tipo];
                    return (
                        <div key={m.id} className="flex items-start gap-4 px-5 py-3.5">
                            <span className={`mt-0.5 flex-shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${tipoConf.className}`}>
                                {tipoConf.label}
                            </span>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${emConf.className}`}>
                                        {emConf.label}
                                    </span>
                                    <span className="text-xs text-gray-400 flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        {m.tecnico.nombre}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500 flex-wrap">
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3 text-gray-400" />
                                        Programado:{' '}
                                        <span className="font-medium text-gray-700">
                                            {new Date(m.fecha_programada).toLocaleDateString('es-PE', {
                                                day: '2-digit', month: 'short', year: 'numeric',
                                            })}
                                        </span>
                                    </span>
                                    {m.fecha_realizada && (
                                        <span className="flex items-center gap-1 text-green-600">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Realizado:{' '}
                                            <span className="font-medium">
                                                {new Date(m.fecha_realizada).toLocaleDateString('es-PE', {
                                                    day: '2-digit', month: 'short', year: 'numeric',
                                                })}
                                            </span>
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </HistorialSection>

            {/* ── HISTORIAL DE TRASLADOS ───────────────────────────────── */}
            <HistorialSection
                icon={<ArrowRightLeft className="h-5 w-5 text-slate-500" />}
                titulo="Historial de Traslados"
                contador={activo.traslados.length}
                vacio="Este equipo no ha registrado traslados entre áreas"
            >
                {activo.traslados.map((traslado) => (
                    <div key={traslado.id} className="px-5 py-3.5">
                        <div className="flex items-center gap-2 text-sm flex-wrap">
                            <span className="font-medium text-gray-700">
                                {traslado.origen_area.nombre}
                            </span>
                            <ArrowRightLeft className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                            <span className="font-medium text-blue-700">
                                {traslado.destino_area.nombre}
                            </span>
                            <span className="ml-auto text-xs text-gray-400">
                                {new Date(traslado.fecha_traslado).toLocaleDateString('es-PE')}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{traslado.motivo}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            Autorizado por: {traslado.usuario_autoriza.nombre}
                        </p>
                    </div>
                ))}
            </HistorialSection>

            {/* ── CAPA DE MODALES DE CONTROL DE ESTADO ─────────────────── */}
            <AsignarUsuarioModal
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
        </div>
    );
};

// ── COMPONENTES INTERNOS AUXILIARES (TIPADOS) ────────────────────────────────

interface CeldaDatoProps {
    icon: React.ElementType;
    label: string;
    children: React.ReactNode;
}

const CeldaDato = ({ icon: Icon, label, children }: CeldaDatoProps) => (
    <div className="p-4">
        <div className="flex items-center gap-1.5 mb-1">
            <Icon className="h-3.5 w-3.5 text-gray-400" />
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
                {label}
            </p>
        </div>
        <p className="text-sm font-semibold text-gray-800">{children}</p>
    </div>
);

interface HistorialSectionProps {
    icon: React.ReactNode;
    titulo: string;
    contador: number;
    vacio: string;
    children: React.ReactNode;
}

const HistorialSection = ({
    icon, titulo, contador, vacio, children,
}: HistorialSectionProps) => (
    <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
            {icon}
            <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>
            <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                {contador}
            </span>
        </div>
        {contador === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-gray-400 italic">{vacio}</p>
        ) : (
            <div className="divide-y divide-gray-100">{children}</div>
        )}
    </section>
);