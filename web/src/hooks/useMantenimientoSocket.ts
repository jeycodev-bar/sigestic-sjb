// web/src/hooks/useMantenimientoSocket.ts
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from './useSocket';
import { EVENTOS_SERVIDOR } from '../config/socketEvents';
import type { PayloadMantenimientoActualizado } from '../config/socketEvents';
import type { PaginatedResult } from '../utils/api-pagination.util';
import type { Mantenimiento, EstadoMantenimiento } from '../features/mantenimientos/api/mantenimiento.api';

const MANTENIMIENTO_KEY = 'mantenimientos' as const;

export const useMantenimientoSocket = () => {
    const { socket, conectado } = useSocket();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!socket || !conectado) return;

        // Creación: dato completo (activo, técnico) no viaja por el socket
        // a propósito — es una acción infrecuente, un refetch puntual es
        // aceptable y más simple que replicar el include completo.
        const handleNuevo = () => {
            Promise.all([
                queryClient.invalidateQueries({ queryKey: [MANTENIMIENTO_KEY, 'lista'] }),
                queryClient.invalidateQueries({ queryKey: [MANTENIMIENTO_KEY, 'proximos'] }),
            ]).catch((error: unknown) => {
                console.error('Error invalidando caché tras nuevo mantenimiento:', error);
            });
        };

        // Cambio de estado: acción frecuente (técnicos operando su día a
        // día). En vez de invalidar y forzar un roundtrip a la BD por cada
        // cliente conectado, parcheamos la fila directamente con los datos
        // que ya trae el payload — cero peticiones HTTP adicionales, sin
        // importar cuántos usuarios estén mirando la tabla a la vez.
        const handleActualizado = (payload: PayloadMantenimientoActualizado) => {
            queryClient.setQueriesData<PaginatedResult<Mantenimiento>>(
                { queryKey: [MANTENIMIENTO_KEY, 'lista'] },
                (previo) => {
                    if (!previo) return previo;
                    return {
                        ...previo,
                        data: previo.data.map((m) =>
                            m.id === payload.mantenimientoId
                                ? {
                                    ...m,
                                    estado: payload.estado as EstadoMantenimiento,
                                    fecha_realizada: payload.fechaRealizada,
                                }
                                : m
                        ),
                    };
                }
            );

            // "Próximos" filtra por estado PROGRAMADO — si el mantenimiento
            // salió de ese estado, ya no debería aparecer ahí. Es una lista
            // secundaria (dashboard), invalidar aquí es barato y correcto.
            void queryClient.invalidateQueries({
                queryKey: [MANTENIMIENTO_KEY, 'proximos']
            });

            void queryClient.invalidateQueries({
                queryKey: [MANTENIMIENTO_KEY, 'detalle', payload.mantenimientoId],
            });
        };

        socket.on(EVENTOS_SERVIDOR.MANTENIMIENTO_NUEVO, handleNuevo);
        socket.on(EVENTOS_SERVIDOR.MANTENIMIENTO_ACTUALIZADO, handleActualizado);

        return () => {
            socket.off(EVENTOS_SERVIDOR.MANTENIMIENTO_NUEVO, handleNuevo);
            socket.off(EVENTOS_SERVIDOR.MANTENIMIENTO_ACTUALIZADO, handleActualizado);
        };
    }, [socket, conectado, queryClient]);
};