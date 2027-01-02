// Relojes SLA. Se derivan del estado del ticket, así que repetir la llamada no altera nada.
// Solo los tickets creados desde la activación tienen relojes: no hay cálculo retroactivo.
import type { Prisma, SlaTicket } from '#generated/prisma/index.js';
import { segundosHabiles, sumarSegundosHabiles, type Calendario } from './sla.calendario.js';

type Tx = Prisma.TransactionClient;

export async function cargarCalendario(tx: Tx): Promise<Calendario> {
    const [franjas, feriados] = await Promise.all([
        tx.franjaLaboral.findMany(),
        tx.feriado.findMany({ select: { fecha: true } }),
    ]);
    return { franjas, feriados: new Set(feriados.map((f) => f.fecha.toISOString().slice(0, 10))) };
}

const vencimiento = (desde: Date, objetivoMin: number, consumidoSeg: number, cal: Calendario) =>
    sumarSegundosHabiles(desde, Math.max(0, objetivoMin * 60 - consumidoSeg), cal);

export async function iniciarRelojes(tx: Tx, ticketId: string, ahora = new Date()): Promise<void> {
    const ticket = await tx.ticket.findUniqueOrThrow({
        where: { id: ticketId },
        select: { tipo: true, prioridad: true },
    });
    const objetivo = await tx.objetivoSla.findUnique({
        where: { tipo_prioridad: { tipo: ticket.tipo, prioridad: ticket.prioridad } },
    });
    if (!objetivo) return; // sin objetivo definido no se mide
    const cal = await cargarCalendario(tx);

    await tx.slaTicket.createMany({
        data: (
            [
                ['RESPUESTA', objetivo.min_respuesta],
                ['RESOLUCION', objetivo.min_resolucion],
            ] as const
        ).map(([metrica, minutos]) => ({
            ticket_id: ticketId,
            metrica,
            tipo: ticket.tipo,
            prioridad: ticket.prioridad,
            objetivo_min: minutos,
            corriendo_desde: ahora,
            vence_en: vencimiento(ahora, minutos, 0, cal),
        })),
    });
}

const RESPONDIDOS = ['EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO'];
const RESUELTOS = ['RESUELTO', 'CERRADO'];

export async function sincronizarRelojes(
    tx: Tx,
    ticketId: string,
    { respondido = false, ahora = new Date() } = {}
): Promise<void> {
    const relojes = await tx.slaTicket.findMany({ where: { ticket_id: ticketId, anulado_en: null } });
    if (relojes.length === 0) return;

    const ticket = await tx.ticket.findUniqueOrThrow({
        where: { id: ticketId },
        select: { estado: true, tipo: true, prioridad: true },
    });
    const cal = await cargarCalendario(tx);

    for (const reloj of relojes) {
        const cambios: Prisma.SlaTicketUpdateInput = {};
        let { objetivo_min, consumido_seg, corriendo_desde, detenido_en } = reloj;

        // Reclasificado: nuevo objetivo, medido desde la creación. Un cambio de política no afecta.
        // Un reloj ya detenido no se vuelve a juzgar: conserva el objetivo con el que se cumplió o no.
        if (!detenido_en && (reloj.tipo !== ticket.tipo || reloj.prioridad !== ticket.prioridad)) {
            const objetivo = await tx.objetivoSla.findUnique({
                where: { tipo_prioridad: { tipo: ticket.tipo, prioridad: ticket.prioridad } },
            });
            if (objetivo) {
                objetivo_min = reloj.metrica === 'RESPUESTA' ? objetivo.min_respuesta : objetivo.min_resolucion;
                Object.assign(cambios, { objetivo_min, tipo: ticket.tipo, prioridad: ticket.prioridad });
            }
        }

        const acumular = () => {
            if (!corriendo_desde) return;
            consumido_seg += segundosHabiles(corriendo_desde, ahora, cal);
            corriendo_desde = null;
        };
        const detener =
            reloj.metrica === 'RESPUESTA'
                ? respondido || RESPONDIDOS.includes(ticket.estado)
                : RESUELTOS.includes(ticket.estado);

        if (ticket.estado === 'CANCELADO') {
            if (!detenido_en) cambios.anulado_en = ahora;
        } else if (detener) {
            if (!detenido_en) {
                acumular();
                detenido_en = ahora;
            }
        } else if (reloj.metrica === 'RESOLUCION') {
            if (ticket.estado === 'EN_ESPERA') {
                detenido_en = null;
                acumular(); // pausa
            } else {
                detenido_en = null;
                corriendo_desde ??= ahora;
            }
        } else if (detenido_en) {
            continue; // una respuesta dada no se deshace
        }

        const activo = corriendo_desde && !detenido_en;
        await tx.slaTicket.update({
            where: { id: reloj.id },
            data: {
                ...cambios,
                consumido_seg,
                corriendo_desde,
                detenido_en,
                ...(activo && corriendo_desde
                    ? { vence_en: vencimiento(corriendo_desde, objetivo_min, consumido_seg, cal) }
                    : {}),
            },
        });
    }
}

/** Tras cambiar horario o feriados: solo se recalculan los relojes en marcha. */
export async function recalcularVencimientos(tx: Tx): Promise<void> {
    const cal = await cargarCalendario(tx);
    const abiertos = await tx.slaTicket.findMany({
        where: { detenido_en: null, anulado_en: null, corriendo_desde: { not: null } },
    });
    for (const r of abiertos) {
        if (!r.corriendo_desde) continue;
        await tx.slaTicket.update({
            where: { id: r.id },
            data: { vence_en: vencimiento(r.corriendo_desde, r.objetivo_min, r.consumido_seg, cal) },
        });
    }
}

export type EstadoSla = 'EN_CURSO' | 'VENCIDO' | 'PAUSADO' | 'CUMPLIDO' | 'INCUMPLIDO' | 'ANULADO';

export function estadoDeReloj(r: SlaTicket, ahora = new Date()): EstadoSla {
    if (r.anulado_en) return 'ANULADO';
    if (r.detenido_en) return r.consumido_seg <= r.objetivo_min * 60 ? 'CUMPLIDO' : 'INCUMPLIDO';
    if (!r.corriendo_desde) return r.consumido_seg > r.objetivo_min * 60 ? 'VENCIDO' : 'PAUSADO';
    return r.vence_en && ahora > r.vence_en ? 'VENCIDO' : 'EN_CURSO';
}
