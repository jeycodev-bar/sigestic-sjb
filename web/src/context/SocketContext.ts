// web/src/context/SocketContext.tsx
import { createContext } from 'react';
import type { Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents } from '../config/socketEvents';

// 1. Tipado estricto Enterprise-Grade para autocompletado en toda la app
export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export interface SocketContextValue {
    socket: AppSocket | null;
    conectado: boolean;
}

// 2. El contexto ahora solo gestiona la infraestructura de red, no la lógica de negocio
export const SocketContext = createContext<SocketContextValue | null>(null);