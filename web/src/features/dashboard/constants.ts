// web/src/features/dashboard/constants.ts
import type { EstadoTicket, Prioridad } from '../tickets/api/tickets.api';
import type { EstadoActivo } from '../inventario/api/inventario.api';

export const COLORES_ESTADO: Record<EstadoTicket, string> = {
    PENDIENTE: '#94a3b8',
    ASIGNADO: '#60a5fa',
    EN_PROGRESO: '#3b82f6',
    EN_ESPERA: '#f59e0b',
    RESUELTO: '#22c55e',
    CERRADO: '#64748b',
    CANCELADO: '#ef4444',
};

export const ETIQUETA_ESTADO: Record<EstadoTicket, string> = {
    PENDIENTE: 'Pendiente',
    ASIGNADO: 'Asignado',
    EN_PROGRESO: 'En progreso',
    EN_ESPERA: 'En espera',
    RESUELTO: 'Resuelto',
    CERRADO: 'Cerrado',
    CANCELADO: 'Cancelado',
};

export const COLORES_PRIORIDAD: Record<Prioridad, string> = {
    BAJA: '#22c55e',
    MEDIA: '#f59e0b',
    ALTA: '#f97316',
    CRITICA: '#ef4444',
};

export const COLORES_ACTIVO: Record<EstadoActivo, string> = {
    OPERATIVO: '#22c55e',
    EN_MANTENIMIENTO: '#f59e0b',
    EN_ALMACEN: '#94a3b8',
    DE_BAJA: '#ef4444',
};

export const ETIQUETA_ACTIVO: Record<EstadoActivo, string> = {
    OPERATIVO: 'Operativo',
    EN_MANTENIMIENTO: 'En mantenimiento',
    EN_ALMACEN: 'En almacén',
    DE_BAJA: 'De baja',
};

export const PALETA_GENERICA = [
    '#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b',
    '#10b981', '#f97316', '#6366f1',
];