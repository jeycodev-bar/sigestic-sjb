// web/src/features/tickets/utils/ticketAcciones.test.ts
import { describe, it, expect } from 'vitest';
import { obtenerAccionesTicket } from './ticketAcciones';
// import type { RolFrontend } from './ticketAcciones';
import type { Ticket } from '../api/tickets.api';

// ── Factory de ticket ──────────────────────────────────────────────────────
// Construye un Ticket mínimo válido con overrides — cada test solo
// especifica los campos relevantes al caso que verifica, en vez de
// repetir el objeto completo 21 veces.
const construirTicket = (overrides: Partial<Ticket> = {}): Ticket => ({
    id: 'ticket-1',
    numero_ticket: 'TIC-2026-0001',
    titulo: 'Ticket de prueba',
    descripcion: 'Descripción de prueba',
    prioridad: 'MEDIA',
    tipo: 'INCIDENTE',
    impacto: 'MEDIO',
    urgencia: 'MEDIA',
    canal: 'WEB',
    registrado_por_id: null,
    servicio_id: null,
    estado: 'PENDIENTE',
    fecha_creacion: '2026-01-01T00:00:00.000Z',
    fecha_asignacion: null,
    fecha_resolucion: null,
    solucion_aplicada: null,
    tiempo_atencion_min: null,
    solicitante_id: 'solicitante-1',
    solicitante: { id: 'solicitante-1', nombre: 'Juan Pérez', email: 'juan@test.com' },
    tecnico_id: null,
    tecnico: null,
    categoria_id: 'cat-1',
    categoria: { id: 'cat-1', nombre: 'Hardware' },
    servicio: null,
    area_id: 'area-1',
    area: { id: 'area-1', nombre: 'Contabilidad' },
    activo_id: null,
    activo: null,
    ...overrides,
});

const TECNICO_ID = 'tecnico-1';
const OTRO_TECNICO_ID = 'tecnico-2';
const ADMIN_ID = 'admin-1';
const SOLICITANTE_ID = 'solicitante-1';

describe('obtenerAccionesTicket', () => {
    // ── Estados finales — universales, sin importar el rol ────────────────
    describe('estados finales', () => {
        it('CERRADO no ofrece ninguna acción y marca esEstadoFinal', () => {
            const ticket = construirTicket({ estado: 'CERRADO' });
            const resultado = obtenerAccionesTicket(ticket, SOLICITANTE_ID, 'SOLICITANTE');

            expect(resultado.primaria).toBeNull();
            expect(resultado.secundarias).toEqual([]);
            expect(resultado.esEstadoFinal).toBe(true);
        });

        it('CANCELADO no ofrece ninguna acción y NO marca esEstadoFinal (solo CERRADO lo hace)', () => {
            const ticket = construirTicket({ estado: 'CANCELADO' });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toBeNull();
            expect(resultado.secundarias).toEqual([]);
            expect(resultado.esEstadoFinal).toBe(false);
        });
    });

    // ── Flujo TÉCNICO ────────────────────────────────────────────────────────
    describe('rol TECNICO', () => {
        it('PENDIENTE sin técnico asignado → botón "Atender" (tomar), con confirmación', () => {
            const ticket = construirTicket({ estado: 'PENDIENTE', tecnico_id: null });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toMatchObject({
                tipo: 'tomar',
                label: 'Atender',
                requiereConfirmacion: true,
            });
            expect(resultado.secundarias).toEqual([]);
        });

        it('ASIGNADO a este técnico → botón "Atender" (iniciar), con confirmación', () => {
            const ticket = construirTicket({ estado: 'ASIGNADO', tecnico_id: TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toMatchObject({
                tipo: 'iniciar',
                requiereConfirmacion: true,
            });
        });

        it('ASIGNADO a OTRO técnico → sin acciones (no es su ticket)', () => {
            const ticket = construirTicket({ estado: 'ASIGNADO', tecnico_id: OTRO_TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toBeNull();
            expect(resultado.secundarias).toEqual([]);
        });

        it('EN_PROGRESO de este técnico → primaria "Resolver" + secundaria "Poner en espera"', () => {
            const ticket = construirTicket({ estado: 'EN_PROGRESO', tecnico_id: TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toMatchObject({ tipo: 'resolver' });
            expect(resultado.secundarias).toEqual([
                expect.objectContaining({ tipo: 'poner-espera' }),
            ]);
        });

        it('EN_ESPERA de este técnico → botón "Reanudar", con confirmación, sin secundarias', () => {
            const ticket = construirTicket({ estado: 'EN_ESPERA', tecnico_id: TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toMatchObject({
                tipo: 'reanudar',
                requiereConfirmacion: true,
            });
            expect(resultado.secundarias).toEqual([]);
        });

        it('RESUELTO → sin acciones para el técnico (espera evaluación del solicitante)', () => {
            const ticket = construirTicket({ estado: 'RESUELTO', tecnico_id: TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria).toBeNull();
            expect(resultado.secundarias).toEqual([]);
        });
    });

    // ── Flujo ADMINISTRADOR ──────────────────────────────────────────────────
    describe('rol ADMINISTRADOR', () => {
        it('PENDIENTE → primaria "Asignar" + secundarias "Atender ticket" y "Cancelar"', () => {
            const ticket = construirTicket({ estado: 'PENDIENTE' });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toMatchObject({ tipo: 'asignar' });
            expect(resultado.secundarias).toEqual([
                expect.objectContaining({ tipo: 'tomar', requiereConfirmacion: true }),
                expect.objectContaining({ tipo: 'cancelar', variante: 'danger' }),
            ]);
        });

        it('ASIGNADO (a otro técnico) → primaria "Reasignar" + secundaria "Cancelar"', () => {
            const ticket = construirTicket({ estado: 'ASIGNADO', tecnico_id: OTRO_TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toMatchObject({ tipo: 'reasignar' });
            expect(resultado.secundarias).toEqual([
                expect.objectContaining({ tipo: 'cancelar' }),
            ]);
        });

        it('EN_PROGRESO gestionado por OTRO técnico → solo primaria "Cancelar"', () => {
            const ticket = construirTicket({ estado: 'EN_PROGRESO', tecnico_id: OTRO_TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toMatchObject({ tipo: 'cancelar', variante: 'danger' });
            expect(resultado.secundarias).toEqual([]);
        });

        it('EN_ESPERA gestionado por OTRO técnico → solo primaria "Cancelar"', () => {
            const ticket = construirTicket({ estado: 'EN_ESPERA', tecnico_id: OTRO_TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toMatchObject({ tipo: 'cancelar' });
        });

        it('RESUELTO → sin acciones para el admin', () => {
            const ticket = construirTicket({ estado: 'RESUELTO', tecnico_id: OTRO_TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toBeNull();
            expect(resultado.secundarias).toEqual([]);
        });

        it('cuando el ticket es SUYO (admin como técnico asignado), sigue el flujo de TÉCNICO', () => {
            // Regla especial: rol === 'ADMINISTRADOR' && esMiTicketAsignado
            // usa el mismo bloque de lógica que TECNICO.
            const ticket = construirTicket({ estado: 'EN_PROGRESO', tecnico_id: ADMIN_ID });
            const resultado = obtenerAccionesTicket(ticket, ADMIN_ID, 'ADMINISTRADOR');

            expect(resultado.primaria).toMatchObject({ tipo: 'resolver' });
            expect(resultado.secundarias).toEqual([
                expect.objectContaining({ tipo: 'poner-espera' }),
            ]);
        });
    });

    // ── Flujo SOLICITANTE ────────────────────────────────────────────────────
    describe('rol SOLICITANTE', () => {
        it('PENDIENTE → botón "Cancelar" (danger, sin confirmación adicional en este nivel)', () => {
            const ticket = construirTicket({ estado: 'PENDIENTE' });
            const resultado = obtenerAccionesTicket(ticket, SOLICITANTE_ID, 'SOLICITANTE');

            expect(resultado.primaria).toMatchObject({ tipo: 'cancelar', variante: 'danger' });
            expect(resultado.secundarias).toEqual([]);
        });

        it('RESUELTO → botón "Evaluar"', () => {
            const ticket = construirTicket({ estado: 'RESUELTO' });
            const resultado = obtenerAccionesTicket(ticket, SOLICITANTE_ID, 'SOLICITANTE');

            expect(resultado.primaria).toMatchObject({ tipo: 'evaluar', variante: 'primary' });
        });

        it.each(['ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA'] as const)(
            'estado %s → sin acciones (solo puede esperar, no puede cancelar ni evaluar todavía)',
            (estado) => {
                const ticket = construirTicket({ estado, tecnico_id: TECNICO_ID });
                const resultado = obtenerAccionesTicket(ticket, SOLICITANTE_ID, 'SOLICITANTE');

                expect(resultado.primaria).toBeNull();
                expect(resultado.secundarias).toEqual([]);
            }
        );
    });

    // ── Regresión: el bug real que motivó ConfirmActionModal ──────────────────
    describe('regla de confirmación obligatoria en transiciones de estado', () => {
        it.each([
            ['tomar', 'PENDIENTE', null],
            ['iniciar', 'ASIGNADO', TECNICO_ID],
            ['reanudar', 'EN_ESPERA', TECNICO_ID],
        ] as const)(
            'la acción "%s" siempre exige confirmación explícita (previene mis-clics accidentales)',
            (tipoEsperado, estado, tecnicoId) => {
                const ticket = construirTicket({ estado, tecnico_id: tecnicoId });
                const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

                expect(resultado.primaria?.tipo).toBe(tipoEsperado);
                expect(resultado.primaria?.requiereConfirmacion).toBe(true);
                expect(resultado.primaria?.mensajeConfirmacion).toBeTruthy();
            }
        );

        it('"resolver" NO exige confirmación de este nivel (tiene su propio modal con campo obligatorio)', () => {
            const ticket = construirTicket({ estado: 'EN_PROGRESO', tecnico_id: TECNICO_ID });
            const resultado = obtenerAccionesTicket(ticket, TECNICO_ID, 'TECNICO');

            expect(resultado.primaria?.requiereConfirmacion).toBeFalsy();
        });
    });
});