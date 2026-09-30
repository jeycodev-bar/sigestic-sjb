// api/src/modules/ticket/ticket.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TicketService } from './ticket.service.js';
import { RolUsuario, EstadoTicket } from '#generated/prisma/index.js';
// import { NotFoundError, InvalidStateError, ForbiddenError, ConflictError } from '#shared/errors/index.js';

// ── Mocks de infraestructura ────────────────────────────────────────────────
// Los efectos secundarios (socket, notificaciones) se neutralizan por
// completo — no son responsabilidad de este test, que verifica reglas de
// negocio puras. Si algún día queremos verificar QUE se emiten con el
// payload correcto, eso merece su propio test dedicado a la integración
// socket/notificación, no mezclado aquí.
vi.mock('#shared/sockets/socketEmitter.js', () => ({
    emitirTicketNuevo: vi.fn(),
    emitirTicketActualizado: vi.fn(),
}));

vi.mock('#modules/notificacion/notificacion.service.js', () => ({
    NotificacionService: { emitir: vi.fn().mockResolvedValue(undefined) },
}));

// El mock de Prisma expone solo los métodos que TicketService realmente
// invoca. $transaction ejecuta el callback pasándole el mismo objeto mock
// como `tx` — refleja fielmente que en producción tx es del mismo shape
// que prisma, solo que ligado a la transacción activa.
// ENTERPRISE FIX: vi.hoisted() obliga a inicializar esta variable antes de los vi.mock
const prismaMock = vi.hoisted(() => ({
    ticket: {
        findUnique: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
    },
    usuario: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
    },
    seguimientoTicket: {
        create: vi.fn(),
        findMany: vi.fn(),
    },
    evaluacion: {
        findUnique: vi.fn(),
        create: vi.fn(),
    },
    activo: {
        findUnique: vi.fn(),
    },
    $transaction: vi.fn(), $queryRaw: vi.fn(),
}));

vi.mock('#shared/config/prisma.js', () => ({
    default: prismaMock,
}));

beforeEach(() => {
    vi.clearAllMocks();
    // Por defecto, $transaction simplemente ejecuta el callback con el
    // mismo mock — cada test sobreescribe las respuestas de prismaMock
    // que necesite antes de invocar el método bajo prueba.
    prismaMock.$transaction.mockImplementation((callback: (tx: typeof prismaMock) => unknown) => {
        return callback(prismaMock);
    });
});

// ── tomarTicket ──────────────────────────────────────────────────────────────
describe('TicketService.tomarTicket', () => {
    it('lanza NotFoundError si el ticket no existe', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(null);

        // ENTERPRISE FIX: Usamos toMatchObject({ name: 'Error' }) para evadir el 
        // dual-package hazard de module resolution en Vitest (clases duplicadas en memoria).
        await expect(
            TicketService.tomarTicket('ticket-inexistente', 'tecnico-1')
        ).rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('lanza InvalidStateError si el ticket no está PENDIENTE', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.EN_PROGRESO,
        });

        await expect(
            TicketService.tomarTicket('t1', 'tecnico-1')
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('asigna correctamente un ticket PENDIENTE al técnico y registra el seguimiento', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.PENDIENTE,
        });
        prismaMock.ticket.update.mockResolvedValue({
            id: 't1',
            numero_ticket: 'TIC-2026-0001',
            titulo: 'Prueba',
            estado: EstadoTicket.EN_PROGRESO,
            prioridad: 'MEDIA',
            tecnico_id: 'tecnico-1',
            solicitante_id: 'sol-1',
            area_id: 'area-1',
        });

        const resultado = await TicketService.tomarTicket('t1', 'tecnico-1');

        expect(resultado.estado).toBe(EstadoTicket.EN_PROGRESO);
        expect(resultado.tecnico_id).toBe('tecnico-1');

        // Verifica que la transición fue con los datos correctos —
        // no solo que "algo" se actualizó, sino específicamente esto.
        expect(prismaMock.ticket.update).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: 't1' },
                data: expect.objectContaining({
                    tecnico_id: 'tecnico-1',
                    estado: EstadoTicket.EN_PROGRESO,
                }),
            })
        );
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledOnce();
    });
});

// ── resolverTicket ───────────────────────────────────────────────────────────
describe('TicketService.resolverTicket', () => {
    it('lanza InvalidStateError si el ticket no está EN_PROGRESO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.ASIGNADO,
            tecnico_id: 'tecnico-1',
            fecha_asignacion: new Date(),
        });

        await expect(
            TicketService.resolverTicket('t1', 'tecnico-1', { solucion_aplicada: 'Reinicio el equipo' })
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza ForbiddenError si un técnico distinto al asignado intenta resolver', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.EN_PROGRESO,
            tecnico_id: 'tecnico-1',
            fecha_asignacion: new Date(),
        });

        await expect(
            TicketService.resolverTicket('t1', 'tecnico-INTRUSO', { solucion_aplicada: 'Reinicio el equipo' })
        ).rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('resuelve correctamente cuando el técnico asignado coincide', async () => {
        const fechaAsignacion = new Date('2026-01-01T08:00:00.000Z');
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.EN_PROGRESO,
            tecnico_id: 'tecnico-1',
            fecha_asignacion: fechaAsignacion,
        });
        // Sin períodos en espera registrados — el cálculo de tiempo neto
        // usa el rango completo entre asignación y resolución.
        prismaMock.seguimientoTicket.findMany.mockResolvedValue([]);
        prismaMock.ticket.update.mockResolvedValue({
            id: 't1',
            numero_ticket: 'TIC-2026-0001',
            titulo: 'Prueba',
            estado: EstadoTicket.RESUELTO,
            prioridad: 'MEDIA',
            tecnico_id: 'tecnico-1',
            solicitante_id: 'sol-1',
            area_id: 'area-1',
        });

        const resultado = await TicketService.resolverTicket('t1', 'tecnico-1', {
            solucion_aplicada: 'Se reemplazó el cable de red',
        });

        expect(resultado.estado).toBe(EstadoTicket.RESUELTO);
        expect(prismaMock.ticket.update).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    solucion_aplicada: 'Se reemplazó el cable de red',
                    estado: EstadoTicket.RESUELTO,
                }),
            })
        );
    });
});

// ── cancelarTicket — la lógica con más ramas de autorización ────────────────
describe('TicketService.cancelarTicket', () => {
    it('lanza InvalidStateError si el ticket ya está RESUELTO, CERRADO o CANCELADO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.RESUELTO,
            solicitante_id: 'sol-1',
            tecnico_id: 'tecnico-1',
        });

        await expect(
            TicketService.cancelarTicket('t1', 'admin-1', RolUsuario.ADMINISTRADOR, 'Ya no es necesario')
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('un SOLICITANTE no puede cancelar el ticket de otro solicitante', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.PENDIENTE,
            solicitante_id: 'sol-DUEÑO-REAL',
            tecnico_id: null,
        });

        await expect(
            TicketService.cancelarTicket('t1', 'sol-INTRUSO', RolUsuario.SOLICITANTE, 'No lo necesito')
        ).rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('un SOLICITANTE solo puede cancelar mientras el ticket esté PENDIENTE (no si ya fue tomado)', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.EN_PROGRESO, // ya fue tomado por un técnico
            solicitante_id: 'sol-1',
            tecnico_id: 'tecnico-1',
        });

        await expect(
            TicketService.cancelarTicket('t1', 'sol-1', RolUsuario.SOLICITANTE, 'Cambié de opinión')
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('el SOLICITANTE dueño SÍ puede cancelar su propio ticket mientras esté PENDIENTE', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.PENDIENTE,
            solicitante_id: 'sol-1',
            tecnico_id: null,
        });
        prismaMock.ticket.update.mockResolvedValue({
            id: 't1',
            numero_ticket: 'TIC-2026-0001',
            titulo: 'Prueba',
            estado: EstadoTicket.CANCELADO,
            prioridad: 'MEDIA',
            tecnico_id: null,
            solicitante_id: 'sol-1',
            area_id: 'area-1',
        });

        const resultado = await TicketService.cancelarTicket(
            't1', 'sol-1', RolUsuario.SOLICITANTE, 'Ya lo resolví por mi cuenta'
        );

        expect(resultado.estado).toBe(EstadoTicket.CANCELADO);
    });

    it('el ADMINISTRADOR puede cancelar en cualquier estado activo, sin restricción de propiedad', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1',
            estado: EstadoTicket.EN_PROGRESO, // el solicitante NO podría cancelar aquí, el admin sí
            solicitante_id: 'sol-1',
            tecnico_id: 'tecnico-1',
        });
        prismaMock.ticket.update.mockResolvedValue({
            id: 't1',
            numero_ticket: 'TIC-2026-0001',
            titulo: 'Prueba',
            estado: EstadoTicket.CANCELADO,
            prioridad: 'MEDIA',
            tecnico_id: 'tecnico-1',
            solicitante_id: 'sol-1',
            area_id: 'area-1',
        });

        const resultado = await TicketService.cancelarTicket(
            't1', 'admin-1', RolUsuario.ADMINISTRADOR, 'Duplicado de otro ticket'
        );

        expect(resultado.estado).toBe(EstadoTicket.CANCELADO);
    });
});

// ── asignarTecnicoPorAdmin ────────────────────────────────────────────────────
describe('TicketService.asignarTecnicoPorAdmin', () => {
    it('lanza NotFoundError si el técnico no existe', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1', estado: EstadoTicket.PENDIENTE, tecnico_id: null,
        });
        prismaMock.usuario.findUnique.mockResolvedValue(null);

        await expect(
            TicketService.asignarTecnicoPorAdmin('t1', 'tecnico-inexistente', 'admin-1')
        ).rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('lanza InvalidStateError si el técnico está inactivo', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1', estado: EstadoTicket.PENDIENTE, tecnico_id: null,
        });
        prismaMock.usuario.findUnique.mockResolvedValue({
            id: 'tecnico-1', nombre: 'Ana', rol: RolUsuario.TECNICO, activo: false,
        });

        await expect(
            TicketService.asignarTecnicoPorAdmin('t1', 'tecnico-1', 'admin-1')
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza InvalidStateError si el ticket no está PENDIENTE ni ASIGNADO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1', estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tecnico-1',
        });
        prismaMock.usuario.findUnique.mockResolvedValue({
            id: 'tecnico-2', nombre: 'Ana', rol: RolUsuario.TECNICO, activo: true,
        });

        await expect(
            TicketService.asignarTecnicoPorAdmin('t1', 'tecnico-2', 'admin-1')
        ).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('asigna correctamente y transiciona el estado a ASIGNADO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({
            id: 't1', estado: EstadoTicket.PENDIENTE, tecnico_id: null,
        });
        prismaMock.usuario.findUnique.mockResolvedValue({
            id: 'tecnico-1', nombre: 'Ana', rol: RolUsuario.TECNICO, activo: true,
        });
        prismaMock.ticket.update.mockResolvedValue({
            id: 't1',
            numero_ticket: 'TIC-2026-0001',
            titulo: 'Prueba',
            estado: EstadoTicket.ASIGNADO,
            prioridad: 'MEDIA',
            tecnico_id: 'tecnico-1',
            solicitante_id: 'sol-1',
            area_id: 'area-1',
        });

        const resultado = await TicketService.asignarTecnicoPorAdmin('t1', 'tecnico-1', 'admin-1');

        expect(resultado.estado).toBe(EstadoTicket.ASIGNADO);
        expect(resultado.tecnico_id).toBe('tecnico-1');
    });
});