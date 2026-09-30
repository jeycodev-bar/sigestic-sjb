// web/src/store/useNotificacionesStore.ts
import { create } from 'zustand';
import type { PayloadNotificacion } from '../config/socketEvents';

export interface NotificacionesState {
    notificaciones: PayloadNotificacion[];
    noLeidas: number;
    cargando: boolean;
    setHistorial: (notificaciones: PayloadNotificacion[], noLeidas: number) => void;
    agregarNotificacion: (notificacion: PayloadNotificacion) => void;
    marcarLeidaOptimista: (id: string) => void;
    marcarTodasLeidasOptimista: () => void;
    setCargando: (estado: boolean) => void;
}

export const useNotificacionesStore = create<NotificacionesState>()((set) => ({
    notificaciones: [],
    noLeidas: 0,
    cargando: true,

    // Confiamos en el backend para el total exacto de no leídas
    setHistorial: (notificaciones, noLeidas) =>
        { set({ notificaciones, noLeidas, cargando: false }); },

    agregarNotificacion: (notificacion) =>
        { set((state) => ({
            notificaciones: [notificacion, ...state.notificaciones],
            // Toda nueva notificación en tiempo real llega como no leída
            noLeidas: state.noLeidas + 1,
        })); },

    marcarLeidaOptimista: (id) =>
        { set((state) => {
            // Prevenimos descontar si ya estaba leída (defensa de UI, no de API)
            const notificacion = state.notificaciones.find((n) => n.id === id);
            if (!notificacion || notificacion.leida) return state;

            return {
                notificaciones: state.notificaciones.map((n) =>
                    n.id === id ? { ...n, leida: true } : n
                ),
                noLeidas: Math.max(0, state.noLeidas - 1),
            };
        }); },

    marcarTodasLeidasOptimista: () =>
        { set((state) => ({
            notificaciones: state.notificaciones.map((n) => ({ ...n, leida: true })),
            noLeidas: 0,
        })); },

    setCargando: (estado) => { set({ cargando: estado }); },
}));