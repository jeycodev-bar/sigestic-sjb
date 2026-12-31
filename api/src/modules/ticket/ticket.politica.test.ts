import { puedeAccederTicket, puedeGestionarTicket, puedeLeerTicket, veSoloLoPublico } from './ticket.politica.js';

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

describe('participación como solicitante', () => {
    const propio = { solicitante_id: 't9', tecnico_id: 't1', estado: 'EN_PROGRESO' as const };

    it('un técnico que es el solicitante participa, sin gestionar y viendo solo lo público', () => {
        expect(puedeAccederTicket(propio, 't9', 'TECNICO')).toBe(true);
        expect(puedeGestionarTicket(propio, 't9', 'TECNICO')).toBe(false);
        expect(veSoloLoPublico(propio, 't9', 'TECNICO')).toBe(true);
    });
    it('el técnico asignado y la lectura desde un activo ven todo', () => {
        expect(veSoloLoPublico(propio, 't1', 'TECNICO')).toBe(false);
        expect(veSoloLoPublico(propio, 't2', 'TECNICO')).toBe(false);
        expect(puedeGestionarTicket(propio, 't2', 'TECNICO')).toBe(false);
    });
});
