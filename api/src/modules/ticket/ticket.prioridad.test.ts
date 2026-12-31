import { clasificar } from './ticket.prioridad.js';

describe('matriz de prioridad', () => {
    it.each([
        ['ALTO', 'ALTA', 'CRITICA'], ['ALTO', 'MEDIA', 'ALTA'], ['ALTO', 'BAJA', 'MEDIA'],
        ['MEDIO', 'ALTA', 'ALTA'], ['MEDIO', 'MEDIA', 'MEDIA'], ['MEDIO', 'BAJA', 'BAJA'],
        ['BAJO', 'ALTA', 'MEDIA'], ['BAJO', 'MEDIA', 'BAJA'], ['BAJO', 'BAJA', 'BAJA'],
    ] as const)('impacto %s y urgencia %s → %s', (impacto, urgencia, prioridad) => {
        expect(clasificar({ tipo: 'INCIDENTE', impacto, urgencia }, null).prioridad).toBe(prioridad);
    });

    it('exige impacto y urgencia en incidentes', () => {
        expect(() => clasificar({ tipo: 'INCIDENTE' }, 'ALTA')).toThrow(/impacto y urgencia/);
    });

    it('una solicitud usa la prioridad del servicio y no guarda impacto ni urgencia', () => {
        expect(clasificar({ tipo: 'SOLICITUD', impacto: 'ALTO', urgencia: 'ALTA' }, 'BAJA')).toEqual({
            tipo: 'SOLICITUD', impacto: null, urgencia: null, prioridad: 'BAJA',
        });
        expect(() => clasificar({ tipo: 'SOLICITUD' }, null)).toThrow(/servicio/);
    });
});
