// api/src/modules/ticket/ticket.estados.ts
import { EstadoTicket } from '#generated/prisma/index.js';

const { PENDIENTE, ASIGNADO, EN_PROGRESO, EN_ESPERA, RESUELTO, CERRADO, CANCELADO } = EstadoTicket;

interface DefinicionAccion {
    readonly desde: readonly EstadoTicket[];
    readonly hacia: EstadoTicket;
}

/**
 * Única fuente de verdad del ciclo de vida del ticket: qué acción existe,
 * desde qué estados puede ejecutarse y a cuál lleva. El servicio, las
 * pruebas y el diagrama del informe derivan de esta tabla.
 */
export const ACCION_TICKET = {
    TOMAR: { desde: [PENDIENTE], hacia: EN_PROGRESO },
    ASIGNAR: { desde: [PENDIENTE, ASIGNADO], hacia: ASIGNADO },
    INICIAR: { desde: [ASIGNADO], hacia: EN_PROGRESO },
    PONER_EN_ESPERA: { desde: [EN_PROGRESO], hacia: EN_ESPERA },
    REANUDAR: { desde: [EN_ESPERA], hacia: EN_PROGRESO },
    RESOLVER: { desde: [EN_PROGRESO], hacia: RESUELTO },
    CERRAR: { desde: [RESUELTO], hacia: CERRADO },
    CANCELAR: { desde: [PENDIENTE, ASIGNADO, EN_PROGRESO, EN_ESPERA], hacia: CANCELADO },
} as const satisfies Record<string, DefinicionAccion>;

export type AccionTicket = keyof typeof ACCION_TICKET;

export function permiteAccion(accion: AccionTicket, estadoActual: EstadoTicket): boolean {
    return (ACCION_TICKET[accion].desde as readonly EstadoTicket[]).includes(estadoActual);
}

export const ESTADOS_ACTIVOS: readonly EstadoTicket[] = [PENDIENTE, ASIGNADO, EN_PROGRESO, EN_ESPERA];
export const ESTADOS_TERMINALES: readonly EstadoTicket[] = [CERRADO, CANCELADO];

/** Estados en los que el trabajo técnico ya terminó (CERRADO = resuelto y evaluado). */
export const ESTADOS_RESUELTOS: readonly EstadoTicket[] = [RESUELTO, CERRADO];

/** Transiciones de estado posibles, derivadas de ACCION_TICKET. */
function derivarTransiciones(): Record<EstadoTicket, readonly EstadoTicket[]> {
    // Si se agrega un estado al enum, TypeScript obliga a incluirlo aquí
    const destinos: Record<EstadoTicket, EstadoTicket[]> = {
        [PENDIENTE]: [],
        [ASIGNADO]: [],
        [EN_PROGRESO]: [],
        [EN_ESPERA]: [],
        [RESUELTO]: [],
        [CERRADO]: [],
        [CANCELADO]: [],
    };

    for (const definicion of Object.values(ACCION_TICKET)) {
        for (const origen of definicion.desde as readonly EstadoTicket[]) {
            if (!destinos[origen].includes(definicion.hacia)) {
                destinos[origen].push(definicion.hacia);
            }
        }
    }
    return destinos;
}

export const TRANSICIONES: Readonly<Record<EstadoTicket, readonly EstadoTicket[]>> = derivarTransiciones();
