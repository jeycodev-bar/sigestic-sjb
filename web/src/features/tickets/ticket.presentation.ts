// web/src/features/tickets/ticket.presentation.ts
/**
 * Fuente única de ESTADO_TICKET_CONFIG y PRIORIDAD_CONFIG — antes vivían
 * declarados a mano en TicketDetallePage.tsx, y yo mismo había replicado
 * una versión (con dos valores desalineados: EN_ESPERA y el label de
 * CERRADO) en ActivoDetallePage.tsx. Esta es la versión correcta, tomada
 * de TicketDetallePage (el dueño del dominio); ambos módulos importan de acá.
 */
import type { StatusConfigEntry } from '../../components/ui';
import type { EstadoTicket, Prioridad } from './api/tickets.api';

export const ESTADO_TICKET_CONFIG: Record<EstadoTicket, StatusConfigEntry> = {
    PENDIENTE: { label: 'Pendiente', tone: 'neutral' },
    ASIGNADO: { label: 'Asignado', tone: 'blue' },
    EN_PROGRESO: { label: 'En progreso', tone: 'indigo' },
    EN_ESPERA: { label: 'En espera', tone: 'amber' },
    RESUELTO: { label: 'Resuelto', tone: 'emerald' },
    CERRADO: { label: 'Cerrado', tone: 'neutral' },
    CANCELADO: { label: 'Cancelado', tone: 'rose' },
};

export const PRIORIDAD_CONFIG: Record<Prioridad, StatusConfigEntry> = {
    BAJA: { label: 'Baja', tone: 'emerald' },
    MEDIA: { label: 'Media', tone: 'amber' },
    ALTA: { label: 'Alta', tone: 'orange' },
    CRITICA: { label: 'Crítica', tone: 'rose' },
};