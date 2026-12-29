import { puedeAccederTicket, puedeLeerTicket } from './ticket.politica.js';

const ajeno = { solicitante_id: 's1', tecnico_id: 't1', estado: 'EN_PROGRESO' as const };
const libre = { solicitante_id: 's1', tecnico_id: null, estado: 'PENDIENTE' as const };

describe('acceso a tickets', () => {
    it.each([
        [ajeno, 't1', 'TECNICO', true],
        [ajeno, 't2', 'TECNICO', false],
        [libre, 't2', 'TECNICO', true],
        [ajeno, 's1', 'SOLICITANTE', true],
        [ajeno, 's2', 'SOLICITANTE', false],
        [ajeno, 'a1', 'ADMINISTRADOR', true],
    ] as const)('%j, usuario %s (%s) → %s', (ticket, usuario, rol, esperado) => {
        expect(puedeAccederTicket(ticket, usuario, rol)).toBe(esperado);
    });
});

describe('lectura desde el historial de un activo', () => {
    const conActivo = { ...ajeno, activo_id: 'eq1' };

    it('el técnico puede leer pero no actuar', () => {
        expect(puedeLeerTicket(conActivo, 't2', 'TECNICO')).toBe(true);
        expect(puedeAccederTicket(conActivo, 't2', 'TECNICO')).toBe(false);
    });
    it('no amplía el acceso sin activo ni a otros solicitantes', () => {
        expect(puedeLeerTicket({ ...ajeno, activo_id: null }, 't2', 'TECNICO')).toBe(false);
        expect(puedeLeerTicket(conActivo, 's2', 'SOLICITANTE')).toBe(false);
    });
});
