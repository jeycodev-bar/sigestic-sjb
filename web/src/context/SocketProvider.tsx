// web/src/context/SocketProvider.tsx
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { io } from 'socket.io-client';
import { SocketContext, type AppSocket } from './SocketContext';
import { useAuth } from '../hooks/useAuth';
import { EVENTOS_SERVIDOR } from '../config/socketEvents';

// const SOCKET_URL = import.meta.env.VITE_WS_URL || import.meta.env.VITE_API_URL || 'http://localhost:3000';
const SOCKET_URL = import.meta.env.VITE_WS_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

interface Props {
    children: ReactNode;
}

export const SocketProvider = ({ children }: Props) => {
    const { token } = useAuth();
    const [socket, setSocket] = useState<AppSocket | null>(null);
    const [conectado, setConectado] = useState(false);

    useEffect(() => {
        if (!token) return;

        // 1. Instanciamos, pero NO mutamos el estado de React síncronamente.
        const socketInstance: AppSocket = io(SOCKET_URL, {
            auth: { token },
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 10000,
        });

        // 2. Definimos callbacks asíncronos. 
        // ¡Aquí es donde el linter quiere que hagas los setStates!
        const handleConnect = () => {
            setConectado(true);
            // ✅ PATRÓN SENIOR: Solo exponemos el socket al resto de la app 
            // cuando sabemos matemáticamente que está conectado y listo.
            setSocket(socketInstance);
        };

        const handleDisconnect = () => {
            setConectado(false);
            // Nota: No anulamos el socket aquí, permitimos que intente reconectar 
            // usando la misma instancia instanciada.
        };

        const handleAuthError = () => {
            console.error('[Socket] Token inválido o expirado. Desconectando...');
            socketInstance.disconnect();
        };

        // 3. Suscribimos
        socketInstance.on('connect', handleConnect);
        socketInstance.on('disconnect', handleDisconnect);
        socketInstance.on(EVENTOS_SERVIDOR.ERROR_AUTH, handleAuthError);

        // 4. Cleanup puro (Teardown)
        return () => {
            socketInstance.off('connect', handleConnect);
            socketInstance.off('disconnect', handleDisconnect);
            socketInstance.off(EVENTOS_SERVIDOR.ERROR_AUTH, handleAuthError);

            socketInstance.disconnect();

            // Mutar el estado en la fase de desmontaje es seguro y no genera re-renders en cascada
            setSocket(null);
            setConectado(false);
        };
    }, [token]);

    return (
        <SocketContext.Provider value={{ socket, conectado }}>
            {children}
        </SocketContext.Provider>
    );
};