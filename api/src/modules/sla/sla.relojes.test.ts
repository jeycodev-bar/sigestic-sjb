// Reglas de los relojes sobre una transacción simulada. Horario continuo para que las cuentas sean directas.
import { estadoDeReloj, sincronizarRelojes } from './sla.relojes.js';
import type { SlaTicket } from '#generated/prisma/index.js';

const T0 = new Date('2027-01-04T08:00:00-05:00'); // lunes
const en = (minutos: number) => new Date(T0.getTime() + minutos * 60_000);

const reloj = (cambios: Partial<SlaTicket>): SlaTicket => ({
    id: 'r', ticket_id: 't', metrica: 'RESOLUCION', tipo: 'INCIDENTE', prioridad: 'ALTA', objetivo_min: 240,
    consumido_seg: 0, corriendo_desde: T0, vence_en: en(240), detenido_en: null, anulado_en: null, ...cambios,
});

async function sincronizar(
    inicial: SlaTicket,
    ticket: { estado: string; prioridad?: string },
    minuto: number
): Promise<SlaTicket> {
    let fila = inicial;
    const tx = {
        slaTicket: {
            findMany: () => Promise.resolve([fila]),
            update: ({ data }: { data: Partial<SlaTicket> }) => {
                fila = { ...fila, ...data };
                return Promise.resolve(fila);
            },
        },
        ticket: { findUniqueOrThrow: () => Promise.resolve({ tipo: 'INCIDENTE', prioridad: 'ALTA', ...ticket }) },
        objetivoSla: { findUnique: () => Promise.resolve({ min_respuesta: 30, min_resolucion: 120 }) },
        franjaLaboral: {
            findMany: () => Promise.resolve([1, 2, 3, 4, 5, 6, 7].map((dia_semana) => ({ dia_semana, inicio_min: 0, fin_min: 1440 }))),
        },
        feriado: { findMany: () => Promise.resolve([]) },
    };
    await sincronizarRelojes(tx as never, 't', { ahora: en(minuto) });
    return fila;
}

describe('reclasificación', () => {
    it('conserva lo consumido y cuenta las pausas anteriores al cambiar el objetivo', async () => {
        // 60 min trabajados, pausa, y reanudado en el minuto 100
        const previo = reloj({ consumido_seg: 3600, corriendo_desde: en(100) });
        const r = await sincronizar(previo, { estado: 'EN_PROGRESO', prioridad: 'CRITICA' }, 130);

        expect(r).toMatchObject({ objetivo_min: 120, consumido_seg: 3600, corriendo_desde: en(100) });
        expect(r.vence_en).toEqual(en(160)); // 100 + (120 − 60)
    });

    it('si el nuevo objetivo ya estaba superado, queda vencido', async () => {
        const previo = reloj({ consumido_seg: 9000 });
        const r = await sincronizar(previo, { estado: 'EN_PROGRESO', prioridad: 'CRITICA' }, 10);
        expect(r.consumido_seg).toBe(9000);
        expect(estadoDeReloj(r, en(11))).toBe('VENCIDO');
    });

    it.each(['PENDIENTE', 'EN_PROGRESO'])(
        'una respuesta ya dada conserva su objetivo y su resultado (ticket %s)',
        async (estado) => {
            const dada = reloj({
                metrica: 'RESPUESTA', objetivo_min: 60, consumido_seg: 2700, corriendo_desde: null, detenido_en: en(45),
            });
            const r = await sincronizar(dada, { estado, prioridad: 'CRITICA' }, 50);
            expect(r).toMatchObject({ objetivo_min: 60, prioridad: 'ALTA', consumido_seg: 2700 });
            expect(estadoDeReloj(r)).toBe('CUMPLIDO');
        }
    );
});

describe('vuelta a un estado activo (reapertura, PR 3.5)', () => {
    const resuelto = reloj({ consumido_seg: 5400, corriendo_desde: null, detenido_en: en(90) });

    it.each(['EN_PROGRESO', 'PENDIENTE'])('reanuda desde lo consumido, sin contar el tiempo resuelto (%s)', async (estado) => {
        const r = await sincronizar(resuelto, { estado }, 1000);
        expect(r).toMatchObject({ consumido_seg: 5400, detenido_en: null, corriendo_desde: en(1000) });
        expect(r.vence_en).toEqual(en(1150)); // 1000 + (240 − 90)
    });

    it('si vuelve directamente a espera queda en pausa, no como cumplido', async () => {
        const r = await sincronizar(resuelto, { estado: 'EN_ESPERA' }, 1000);
        expect(estadoDeReloj(r)).toBe('PAUSADO');
    });
});
