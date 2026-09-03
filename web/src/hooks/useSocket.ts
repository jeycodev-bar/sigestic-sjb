// web/src/hooks/useSocket.ts
import { useContext } from 'react';
import { SocketContext } from '../context/SocketContext'; // Apunta al archivo .ts
import type { SocketContextValue } from '../context/SocketContext';

export const useSocket = (): SocketContextValue => {
    const context = useContext(SocketContext);

    if (!context) {
        throw new Error('useSocket debe ser usado dentro de un SocketProvider');
    }

    return context;
};