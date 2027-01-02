// Casos calculados a mano con el horario oficial: 07:45–13:00 y 15:00–17:45 (8 h)
import { segundosHabiles, sumarSegundosHabiles, type Calendario } from './sla.calendario.js';

const cal: Calendario = {
    franjas: [1, 2, 3, 4, 5].flatMap((dia_semana) => [
        { dia_semana, inicio_min: 465, fin_min: 780 },
        { dia_semana, inicio_min: 900, fin_min: 1065 },
    ]),
    feriados: new Set(['2027-03-25', '2027-03-26']),
};
const lima = (texto: string) => new Date(`${texto}:00-05:00`);

describe('vencimientos en horas hábiles', () => {
    it.each([
        ['30 min dentro de la mañana', '2027-01-04T08:00', 30, '2027-01-04T08:30'],
        ['salta el refrigerio', '2027-01-04T12:30', 60, '2027-01-04T15:30'],
        ['fuera de horario empieza a las 07:45', '2027-01-04T19:00', 30, '2027-01-05T08:15'],
        ['4 h desde las 16:00 del viernes', '2027-01-08T16:00', 240, '2027-01-11T10:00'],
        ['8 h = un día hábil', '2027-01-04T07:45', 480, '2027-01-04T17:45'],
        ['salta Semana Santa y el fin de semana', '2027-03-24T17:00', 60, '2027-03-29T08:00'],
        ['40 h = cinco días', '2027-01-04T07:45', 2400, '2027-01-08T17:45'],
    ])('%s', (_caso, inicio, minutos, vence) => {
        expect(sumarSegundosHabiles(lima(inicio), minutos * 60, cal)).toEqual(lima(vence));
        expect(segundosHabiles(lima(inicio), lima(vence), cal)).toBe(minutos * 60);
    });

    it('un calendario sin franjas no produce vencimiento', () => {
        expect(sumarSegundosHabiles(lima('2027-01-04T08:00'), 60, { franjas: [], feriados: new Set() })).toBeNull();
    });
});
