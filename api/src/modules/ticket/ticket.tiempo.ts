// api/src/modules/ticket/ticket.tiempo.ts
import { EstadoTicket } from '#generated/prisma/index.js';

export interface CambioEstadoTicket {
    estado_anterior: EstadoTicket | null;
    estado_nuevo: EstadoTicket | null;
    fecha: Date;
}

const MS_POR_MINUTO = 60_000;

function solapamientoMs(desdeA: number, hastaA: number, desdeB: number, hastaB: number): number {
    return Math.max(0, Math.min(hastaA, hastaB) - Math.max(desdeA, desdeB));
}

/**
 * Tiempo neto de atención en minutos: el intervalo [inicio, fin] menos los
 * períodos en espera (EN_PROGRESO → EN_ESPERA → EN_PROGRESO) que caen dentro
 * de él. Una espera sin cierre se ignora. Devuelve como mínimo 1 minuto.
 */
export function calcularTiempoAtencionMinutos(
    cambios: readonly CambioEstadoTicket[],
    inicio: Date,
    fin: Date
): number {
    const ordenados = [...cambios].sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

    let esperaMs = 0;
    let inicioEspera: number | null = null;

    for (const cambio of ordenados) {
        if (
            cambio.estado_anterior === EstadoTicket.EN_PROGRESO &&
            cambio.estado_nuevo === EstadoTicket.EN_ESPERA
        ) {
            inicioEspera = cambio.fecha.getTime();
        } else if (
            cambio.estado_anterior === EstadoTicket.EN_ESPERA &&
            cambio.estado_nuevo === EstadoTicket.EN_PROGRESO &&
            inicioEspera !== null
        ) {
            esperaMs += solapamientoMs(inicioEspera, cambio.fecha.getTime(), inicio.getTime(), fin.getTime());
            inicioEspera = null;
        }
    }

    const totalMs = Math.max(0, fin.getTime() - inicio.getTime());
    const netoMs = Math.max(0, totalMs - esperaMs);

    return Math.max(1, Math.round(netoMs / MS_POR_MINUTO));
}
