// api/src/modules/ticket/ticket.estados.test.ts
import { describe, it, expect } from 'vitest';
import { EstadoTicket } from '#generated/prisma/index.js';
import {
    ACCION_TICKET,
    ESTADOS_ACTIVOS,
    ESTADOS_TERMINALES,
    TRANSICIONES,
    permiteAccion,
    type AccionTicket,
} from './ticket.estados.js';
import { calcularTiempoAtencionMinutos, type CambioEstadoTicket } from './ticket.tiempo.js';

const TODOS_LOS_ESTADOS = Object.values(EstadoTicket);
const ACCIONES = Object.keys(ACCION_TICKET) as AccionTicket[];

describe('ACCION_TICKET / permiteAccion', () => {
    it.each(ACCIONES)('%s solo es válida desde sus estados de origen', (accion) => {
        const origenes = ACCION_TICKET[accion].desde as readonly EstadoTicket[];
        for (const estado of TODOS_LOS_ESTADOS) {
            expect(permiteAccion(accion, estado)).toBe(origenes.includes(estado));
        }
    });

    it('los estados terminales (CERRADO, CANCELADO) no admiten ninguna acción', () => {
        for (const estado of ESTADOS_TERMINALES) {
            for (const accion of ACCIONES) {
                expect(permiteAccion(accion, estado)).toBe(false);
            }
        }
    });

    it('todo estado activo admite al menos una acción y todo RESUELTO solo se cierra', () => {
        for (const estado of ESTADOS_ACTIVOS) {
            expect(ACCIONES.some((a) => permiteAccion(a, estado))).toBe(true);
        }
        expect(ACCIONES.filter((a) => permiteAccion(a, EstadoTicket.RESUELTO))).toEqual(['CERRAR']);
    });

    it('tomar solo aplica a PENDIENTE: un ticket ASIGNADO se inicia, no se toma', () => {
        expect(permiteAccion('TOMAR', EstadoTicket.ASIGNADO)).toBe(false);
        expect(permiteAccion('INICIAR', EstadoTicket.ASIGNADO)).toBe(true);
    });
});

describe('TRANSICIONES (ciclo de vida documentado en el informe)', () => {
    const ordenar = (estados: readonly EstadoTicket[]) => [...estados].sort();

    it('coincide con el ciclo de vida de siete estados', () => {
        expect(ordenar(TRANSICIONES.PENDIENTE)).toEqual(ordenar(['EN_PROGRESO', 'ASIGNADO', 'CANCELADO']));
        expect(ordenar(TRANSICIONES.ASIGNADO)).toEqual(ordenar(['ASIGNADO', 'EN_PROGRESO', 'CANCELADO']));
        expect(ordenar(TRANSICIONES.EN_PROGRESO)).toEqual(ordenar(['EN_ESPERA', 'RESUELTO', 'CANCELADO']));
        expect(ordenar(TRANSICIONES.EN_ESPERA)).toEqual(ordenar(['EN_PROGRESO', 'CANCELADO']));
        expect(TRANSICIONES.RESUELTO).toEqual(['CERRADO']);
        expect(TRANSICIONES.CERRADO).toEqual([]);
        expect(TRANSICIONES.CANCELADO).toEqual([]);
    });

    it('no existe ninguna transición hacia atrás desde RESUELTO', () => {
        expect(TRANSICIONES.RESUELTO).not.toContain(EstadoTicket.EN_PROGRESO);
    });
});

// ── Tiempo neto de atención ───────────────────────────────────────────────────
const t = (hhmm: string) => new Date(`2026-05-10T${hhmm}:00.000Z`);
const aEspera = (hhmm: string): CambioEstadoTicket => ({
    estado_anterior: EstadoTicket.EN_PROGRESO, estado_nuevo: EstadoTicket.EN_ESPERA, fecha: t(hhmm),
});
const aProgreso = (hhmm: string): CambioEstadoTicket => ({
    estado_anterior: EstadoTicket.EN_ESPERA, estado_nuevo: EstadoTicket.EN_PROGRESO, fecha: t(hhmm),
});

describe('calcularTiempoAtencionMinutos', () => {
    it('sin esperas: todo el intervalo cuenta', () => {
        expect(calcularTiempoAtencionMinutos([], t('10:00'), t('10:30'))).toBe(30);
    });

    it('descuenta una espera', () => {
        expect(calcularTiempoAtencionMinutos([aEspera('10:10'), aProgreso('10:20')], t('10:00'), t('10:30'))).toBe(20);
    });

    it('descuenta varias esperas', () => {
        const cambios = [aEspera('10:05'), aProgreso('10:10'), aEspera('10:20'), aProgreso('10:25')];
        expect(calcularTiempoAtencionMinutos(cambios, t('10:00'), t('10:30'))).toBe(20);
    });

    it('ordena los cambios aunque lleguen desordenados', () => {
        const cambios = [aProgreso('10:20'), aEspera('10:10')];
        expect(calcularTiempoAtencionMinutos(cambios, t('10:00'), t('10:30'))).toBe(20);
    });

    it('solo descuenta la parte de la espera que cae dentro del intervalo', () => {
        // espera 09:50–10:10, pero la atención cuenta desde las 10:00 → se descuentan 10 min
        expect(calcularTiempoAtencionMinutos([aEspera('09:50'), aProgreso('10:10')], t('10:00'), t('10:30'))).toBe(20);
    });

    it('ignora una espera que nunca se reanudó', () => {
        expect(calcularTiempoAtencionMinutos([aEspera('10:10')], t('10:00'), t('10:30'))).toBe(30);
    });

    it('ignora cambios de estado ajenos a la espera', () => {
        const ajeno: CambioEstadoTicket = {
            estado_anterior: EstadoTicket.ASIGNADO, estado_nuevo: EstadoTicket.EN_PROGRESO, fecha: t('10:05'),
        };
        expect(calcularTiempoAtencionMinutos([ajeno], t('10:00'), t('10:30'))).toBe(30);
    });

    it('devuelve como mínimo 1 minuto', () => {
        expect(calcularTiempoAtencionMinutos([], t('10:00'), new Date(t('10:00').getTime() + 10_000))).toBe(1);
        expect(calcularTiempoAtencionMinutos([], t('10:30'), t('10:00'))).toBe(1);
    });

    it('reproduce el ticket de ejemplo del informe (asignado 16:47, espera 16:56–16:57, resuelto 17:02 → 14 min)', () => {
        expect(
            calcularTiempoAtencionMinutos([aEspera('16:56'), aProgreso('16:57')], t('16:47'), t('17:02'))
        ).toBe(14);
    });
});
