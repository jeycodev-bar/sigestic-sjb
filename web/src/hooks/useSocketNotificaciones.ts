// web/src/hooks/useSocketNotificaciones.ts
import { useEffect, useCallback } from 'react';
import { useSocket } from './useSocket';
import { notificacionService } from '../features/notificaciones/api/notificacion.service';
import { useNotificacionesStore } from '../store/useNotificacionesStore';
import { EVENTOS_SERVIDOR, type PayloadNotificacion } from '../config/socketEvents';

export const useSocketNotificaciones = () => {
    const { socket, conectado } = useSocket();
    const { setHistorial, agregarNotificacion, setCargando } = useNotificacionesStore();

    const sincronizarHistorial = useCallback(async () => {
        try {
            setCargando(true);
            const { notificaciones, noLeidas } = await notificacionService.obtenerHistorial();
            // Inyectamos ambos valores directo al store global
            setHistorial(notificaciones, noLeidas);
        } catch (error) {
            console.error('[Notificaciones] Error HTTP al sincronizar historial:', error);
            // Fallback seguro en caso de error de red
            setHistorial([], 0);
        }
    }, [setHistorial, setCargando]);

    // Efecto A: Carga inicial
    useEffect(() => {
        void sincronizarHistorial();
    }, [sincronizarHistorial]);

    // Efecto B: Sincronización en Tiempo Real
    useEffect(() => {
        if (!socket || !conectado) return;

        const onNuevaNotificacion = (payload: PayloadNotificacion) => {
            agregarNotificacion(payload);
        };

        const onReconnect = () => {
            console.warn('[Notificaciones] Socket reconectado. Resincronizando historial...');
            void sincronizarHistorial();
        };

        socket.on(EVENTOS_SERVIDOR.NOTIFICACION, onNuevaNotificacion);
        socket.io.on('reconnect', onReconnect);

        // CLEANUP SEGURO
        return () => {
            socket.off(EVENTOS_SERVIDOR.NOTIFICACION, onNuevaNotificacion);
            socket.io.off('reconnect', onReconnect);
        };
    }, [socket, conectado, agregarNotificacion, sincronizarHistorial]);
};