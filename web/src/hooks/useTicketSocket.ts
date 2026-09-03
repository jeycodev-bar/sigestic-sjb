// web/src/hooks/useTicketSocket.ts
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from './useSocket'; // <-- Importamos desde el nuevo archivo
import { EVENTOS_SERVIDOR } from '../config/socketEvents';
import type { PayloadTicketActualizado } from '../config/socketEvents'; // <-- import type

export const useTicketSocket = () => {
    // Usamos 'conectado' (el nombre correcto) y sacamos 'socket' de la desestructuración
    const { socket, conectado } = useSocket();
    const queryClient = useQueryClient();

    useEffect(() => {
        // Validamos que el socket exista y esté conectado
        if (!socket || !conectado) return;

        const handleActualizacion = (payload: PayloadTicketActualizado) => {
            // Promise.allCatch silencia errores si una query no existe aún
            Promise.all([
                queryClient.invalidateQueries({ queryKey: ['tickets', 'lista'] }),
                queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] }),
                queryClient.invalidateQueries({
                    queryKey: ['tickets', 'detalle', payload.ticketId],
                }),
            ]).catch((error: unknown) => {
                console.error('Error invalidando caché:', error);
            });
        };

        // Escuchamos eventos usando las constantes strict-typed
        socket.on(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, handleActualizacion);
        socket.on(EVENTOS_SERVIDOR.TICKET_NUEVO, handleActualizacion);

        // Función de limpieza
        return () => {
            socket.off(EVENTOS_SERVIDOR.TICKET_ACTUALIZADO, handleActualizacion);
            socket.off(EVENTOS_SERVIDOR.TICKET_NUEVO, handleActualizacion);
        };
    }, [socket, conectado, queryClient]); // <-- Todas las dependencias declaradas, ESLint feliz.
};