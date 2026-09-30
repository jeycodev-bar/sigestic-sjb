// web/src/components/ui/CampanaNotificaciones.tsx
import { useState, useRef, useCallback, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, CheckCheck, Loader2 } from 'lucide-react';
import { useNotificacionesStore } from '../../store/useNotificacionesStore';
import { useSocketNotificaciones } from '../../hooks/useSocketNotificaciones';
import { useClickOutside } from '../../hooks/useClickOutside';
import { notificacionService } from '../../features/notificaciones/api/notificacion.service';
import { obtenerConfigVisual } from '../../utils/notificacionVisual';
import type { PayloadNotificacion } from '../../config/socketEvents';
import { formatearTiempoRelativo } from '../../utils/formato.util';

export const CampanaNotificaciones = () => {
    useSocketNotificaciones();
    const navigate = useNavigate();

    const [popoverOpen, setPopoverOpen] = useState<boolean>(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const notificaciones = useNotificacionesStore((state) => state.notificaciones);
    const noLeidas = useNotificacionesStore((state) => state.noLeidas);
    const cargando = useNotificacionesStore((state) => state.cargando);
    const marcarLeidaOptimista = useNotificacionesStore((state) => state.marcarLeidaOptimista);
    const marcarTodasLeidasOptimista = useNotificacionesStore((state) => state.marcarTodasLeidasOptimista);

    const togglePopover = useCallback(() => { setPopoverOpen((prev) => !prev); }, []);
    const cerrarPopover = useCallback(() => { setPopoverOpen(false); }, []);

    useClickOutside(containerRef, popoverOpen, cerrarPopover);

    const handleClickNotificacion = (item: PayloadNotificacion) => {
        setPopoverOpen(false);

        if (!item.leida) {
            marcarLeidaOptimista(item.id);
            notificacionService.marcarLeida(item.id).catch((error: unknown) => {
                console.error('Error al sincronizar lectura en backend:', error);
            });
        }

        // Cada notificación pertenece a un solo dominio — navega según cuál
        // identificador venga poblado. No hay vista de detalle de mantenimiento
        // individual todavía, así que se navega al listado general.
        if (item.ticketId) {
            navigate(`/tickets/${item.ticketId}`);
        } else if (item.mantenimientoId) {
            navigate(`/mantenimientos/${item.mantenimientoId}`);
        }
    };

    const handleMarcarTodasLeidas = async () => {
        if (noLeidas === 0) return;
        marcarTodasLeidasOptimista();
        try {
            await notificacionService.marcarTodasLeidas();
        } catch (error) {
            console.error('Error al marcar todas las notificaciones:', error);
        }
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={togglePopover}
                aria-expanded={popoverOpen}
                aria-label={`Notificaciones. ${noLeidas} no leídas`}
                className="relative rounded-xl p-2.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
                <Bell className="h-5 w-5" />

                {noLeidas > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-surface-main">
                        {noLeidas > 99 ? '99+' : noLeidas}
                    </span>
                )}
            </button>

            {popoverOpen && (
                <div
                    role="dialog"
                    aria-label="Panel de notificaciones"
                    className="absolute right-0 top-[calc(100%+8px)] z-50 w-80 sm:w-96 origin-top-right rounded-2xl border border-ui-border bg-surface-main shadow-elegant overflow-hidden animate-fadeInScale"
                >
                    <div className="flex items-center justify-between border-b border-ui-divider px-4 py-3 bg-surface-muted/40">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-text-main">Notificaciones</h3>
                            {noLeidas > 0 && (
                                <span className="rounded-full bg-brand-primary/10 px-2 py-0.5 text-xs font-semibold text-brand-primary">
                                    {noLeidas} nuevas
                                </span>
                            )}
                        </div>

                        {noLeidas > 0 && (
                            <button
                                type="button"
                                onClick={handleMarcarTodasLeidas}
                                className="flex items-center gap-1 text-xs font-medium text-brand-primary transition-opacity hover:opacity-75"
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                Marcar todas leídas
                            </button>
                        )}
                    </div>

                    <div className="max-h-[380px] overflow-y-auto divide-y divide-ui-divider scrollbar-thin-app">
                        {cargando ? (
                            <div className="flex flex-col items-center justify-center py-8 text-text-muted">
                                <Loader2 className="h-6 w-6 animate-spin mb-2" />
                                <span className="text-xs">Cargando notificaciones...</span>
                            </div>
                        ) : notificaciones.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                                <BellOff className="h-8 w-8 text-text-placeholder mb-2" />
                                <p className="text-sm font-medium text-text-main">No tienes notificaciones</p>
                                <p className="text-xs text-text-muted mt-0.5">Te avisaremos cuando haya novedades en tus tickets.</p>
                            </div>
                        ) : (
                            notificaciones.map((item: PayloadNotificacion) => {
                                const { icono } = obtenerConfigVisual(item.tipo);

                                const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleClickNotificacion(item);
                                    }
                                };

                                return (
                                    <div
                                        key={item.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => { handleClickNotificacion(item); }}
                                        onKeyDown={handleKeyDown}
                                        className={`flex items-start gap-3 p-3.5 transition-colors cursor-pointer ${!item.leida ? 'bg-brand-primary/5 hover:bg-brand-primary/10' : 'hover:bg-surface-hover'
                                            }`}
                                    >
                                        <div className="mt-0.5">{icono}</div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-baseline justify-between gap-2">
                                                <p className={`text-xs ${!item.leida ? 'font-bold text-text-main' : 'font-medium text-text-muted'}`}>
                                                    {item.titulo}
                                                </p>
                                                <time className="text-[10px] text-text-placeholder shrink-0">
                                                    {formatearTiempoRelativo(item.timestamp)}
                                                </time>
                                            </div>
                                            <p className="text-xs text-text-muted mt-0.5 line-clamp-2">
                                                {item.mensaje}
                                            </p>
                                        </div>

                                        {!item.leida && (
                                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-primary" />
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};