// web/src/features/tickets/utils/ticketAcciones.ts
import type { Ticket } from '../api/tickets.api';

export type RolFrontend = 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';

export type TipoAccionTicket =
    | 'tomar'         // PENDIENTE → EN_PROGRESO (auto-asignación, técnico o admin)
    | 'iniciar'       // ASIGNADO → EN_PROGRESO (el técnico ya asignado empieza)
    | 'resolver'
    | 'poner-espera'
    | 'reanudar'
    | 'evaluar'
    | 'asignar'
    | 'reasignar'
    | 'cancelar';

export interface AccionTicket {
    tipo: TipoAccionTicket;
    label: string;
    requiereConfirmacion?: boolean;
    mensajeConfirmacion?: string;
    variante?: 'primary' | 'danger' | 'default';
}

export interface AccionesDisponibles {
    primaria: AccionTicket | null;
    secundarias: AccionTicket[];
    esEstadoFinal: boolean; // true solo en CERRADO → ícono TicketCheck
}

const SIN_ACCIONES = (esEstadoFinal: boolean): AccionesDisponibles => ({
    primaria: null,
    secundarias: [],
    esEstadoFinal,
});

export function obtenerAccionesTicket(
    ticket: Ticket,
    userId: string,
    rol: RolFrontend
): AccionesDisponibles {
    const esEstadoFinal = ticket.estado === 'CERRADO';
    if (esEstadoFinal || ticket.estado === 'CANCELADO') {
        return SIN_ACCIONES(esEstadoFinal);
    }

    const esMiTicketAsignado = ticket.tecnico_id === userId;

    // ── Flujo técnico — aplica también al ADMIN cuando el ticket es suyo ─────
    if (rol === 'TECNICO' || (rol === 'ADMINISTRADOR' && esMiTicketAsignado)) {
        if (ticket.estado === 'PENDIENTE' && !ticket.tecnico_id) {
            return {
                esEstadoFinal,
                primaria: {
                    tipo: 'tomar',
                    label: 'Atender',
                    requiereConfirmacion: true,
                    mensajeConfirmacion: '¿Deseas tomar este ticket? Quedará asignado a ti de inmediato.',
                    variante: 'primary',
                },
                secundarias: [],
            };
        }
        if (ticket.estado === 'ASIGNADO' && esMiTicketAsignado) {
            return {
                esEstadoFinal,
                primaria: {
                    tipo: 'iniciar',
                    label: 'Atender',
                    requiereConfirmacion: true,
                    mensajeConfirmacion: '¿Deseas iniciar la atención de este ticket?',
                    variante: 'primary',
                },
                secundarias: [],
            };
        }
        if (ticket.estado === 'EN_PROGRESO' && esMiTicketAsignado) {
            return {
                esEstadoFinal,
                primaria: { tipo: 'resolver', label: 'Resolver', variante: 'primary' },
                secundarias: [{ tipo: 'poner-espera', label: 'Poner en espera' }],
            };
        }
        if (ticket.estado === 'EN_ESPERA' && esMiTicketAsignado) {
            return {
                esEstadoFinal,
                primaria: {
                    tipo: 'reanudar',
                    label: 'Reanudar',
                    requiereConfirmacion: true,
                    mensajeConfirmacion: '¿Deseas reanudar la atención de este ticket?',
                    variante: 'primary',
                },
                secundarias: [],
            };
        }
        // RESUELTO: esperando evaluación del solicitante — sin acción para el técnico
        return SIN_ACCIONES(esEstadoFinal);
    }

    // ── Flujo administrador — gestión, no es el técnico asignado ─────────────
    if (rol === 'ADMINISTRADOR') {
        if (ticket.estado === 'PENDIENTE') {
            return {
                esEstadoFinal,
                primaria: { tipo: 'asignar', label: 'Asignar', variante: 'primary' },
                secundarias: [
                    {
                        tipo: 'tomar',
                        label: 'Atender ticket',
                        requiereConfirmacion: true,
                        mensajeConfirmacion: '¿Deseas tomar este ticket como tu propia atención?',
                    },
                    { tipo: 'cancelar', label: 'Cancelar', variante: 'danger' },
                ],
            };
        }
        if (ticket.estado === 'ASIGNADO') {
            return {
                esEstadoFinal,
                primaria: { tipo: 'reasignar', label: 'Reasignar', variante: 'primary' },
                secundarias: [{ tipo: 'cancelar', label: 'Cancelar', variante: 'danger' }],
            };
        }
        if (ticket.estado === 'EN_PROGRESO' || ticket.estado === 'EN_ESPERA') {
            // Un técnico distinto al admin ya está gestionando el ticket
            return {
                esEstadoFinal,
                primaria: { tipo: 'cancelar', label: 'Cancelar', variante: 'danger' },
                secundarias: [],
            };
        }
        return SIN_ACCIONES(esEstadoFinal); // RESUELTO
    }

    // ── Flujo solicitante ──────────────────────────────────────────────────────
    // if (rol === 'SOLICITANTE') {
    //     if (ticket.estado === 'PENDIENTE') {
    //         return {
    //             esEstadoFinal,
    //             primaria: { tipo: 'cancelar', label: 'Cancelar', variante: 'danger' },
    //             secundarias: [],
    //         };
    //     }
    //     if (ticket.estado === 'RESUELTO') {
    //         return {
    //             esEstadoFinal,
    //             primaria: { tipo: 'evaluar', label: 'Evaluar', variante: 'primary' },
    //             secundarias: [],
    //         };
    //     }
    //     return SIN_ACCIONES(esEstadoFinal); // ASIGNADO / EN_PROGRESO / EN_ESPERA
    // }

    // return SIN_ACCIONES(esEstadoFinal);
    
    // ── Flujo solicitante ──────────────────────────────────────────────────────
    // rol solo puede ser 'SOLICITANTE' en este punto: los otros dos valores
    // de RolFrontend ya retornaron en los bloques anteriores — TypeScript
    // lo deduce por eliminación exhaustiva del union de 3 literales, por
    // eso el `if (rol === 'SOLICITANTE')` anterior era una comparación
    // siempre verdadera, no una guarda real.
    if (ticket.estado === 'PENDIENTE') {
        return {
            esEstadoFinal,
            primaria: { tipo: 'cancelar', label: 'Cancelar', variante: 'danger' },
            secundarias: [],
        };
    }
    if (ticket.estado === 'RESUELTO') {
        return {
            esEstadoFinal,
            primaria: { tipo: 'evaluar', label: 'Evaluar', variante: 'primary' },
            secundarias: [],
        };
    }
    return SIN_ACCIONES(esEstadoFinal); // ASIGNADO / EN_PROGRESO / EN_ESPERA
}