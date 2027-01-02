// api/src/modules/ticket/ticket.service.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TicketService } from './ticket.service.js';
import { RolUsuario, EstadoTicket, EstadoActivo } from '#generated/prisma/index.js';
import { NotificacionService } from '#modules/notificacion/notificacion.service.js';
import { sincronizarRelojes } from '#modules/sla/sla.relojes.js';
import { emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';

// Los efectos secundarios (socket, notificaciones, logger) se neutralizan: este
// archivo verifica reglas de negocio, atomicidad y autorización.
vi.mock('#shared/sockets/socketEmitter.js', () => ({
    emitirTicketNuevo: vi.fn(),
    emitirTicketActualizado: vi.fn(),
}));

vi.mock('#modules/notificacion/notificacion.service.js', () => ({
    NotificacionService: { registrar: vi.fn(), despachar: vi.fn() },
}));

// Los relojes SLA tienen sus propias pruebas (unitarias y de integración)
vi.mock('#modules/sla/sla.relojes.js', () => ({
    sincronizarRelojes: vi.fn(),
    iniciarRelojes: vi.fn(),
    estadoDeReloj: vi.fn(),
}));

vi.mock('#shared/utils/logger.util.js', () => ({
    crearLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

// $transaction ejecuta el callback con el mismo mock como `tx`.
const prismaMock = vi.hoisted(() => ({
    ticket: {
        findUnique: vi.fn(),
        findUniqueOrThrow: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
    },
    usuario: { findUnique: vi.fn(), findMany: vi.fn() },
    seguimientoTicket: { create: vi.fn(), findMany: vi.fn() },
    evaluacion: { create: vi.fn() },
    activo: { findUnique: vi.fn() },
    categoriaProblema: { findUnique: vi.fn() },
    area: { findUnique: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
}));

vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

// ── Fixtures ─────────────────────────────────────────────────────────────────
const snapshot = (o: Record<string, unknown> = {}) => ({
    id: 't1',
    estado: EstadoTicket.PENDIENTE,
    tecnico_id: null,
    solicitante_id: 'sol-1',
    fecha_asignacion: null,
    fecha_inicio_atencion: null,
    ...o,
});

const ticketCompleto = (o: Record<string, unknown> = {}) => ({
    id: 't1',
    numero_ticket: 'TIC-2026-0001',
    titulo: 'Prueba',
    estado: EstadoTicket.PENDIENTE,
    prioridad: 'MEDIA',
    tecnico_id: null,
    solicitante_id: 'sol-1',
    area_id: 'area-1',
    ...o,
});

// ── Ticket en memoria para simular peticiones simultáneas ─────────────────────
interface Almacen {
    estado: EstadoTicket;
    tecnico_id: string | null;
}

/** Simula la lectura del ticket: todas las peticiones leen antes de que alguna escriba. */
function leerDe(almacen: Almacen, extra: Record<string, unknown> = {}) {
    return () => Promise.resolve(snapshot({ ...almacen, ...extra }));
}

/** Simula updateMany con comparación atómica (compare-and-set) sobre el ticket en memoria. */
function compararYActualizar(almacen: Almacen) {
    return ({ where, data }: { where: Almacen; data: Partial<Almacen> }) => {
        if (where.estado !== almacen.estado || where.tecnico_id !== almacen.tecnico_id) {
            return Promise.resolve({ count: 0 });
        }
        if (data.estado !== undefined) almacen.estado = data.estado;
        if (data.tecnico_id !== undefined) almacen.tecnico_id = data.tecnico_id;
        return Promise.resolve({ count: 1 });
    };
}

function prepararAlmacen(almacen: Almacen, extra: Record<string, unknown> = {}) {
    prismaMock.ticket.findUnique.mockImplementation(leerDe(almacen, extra));
    prismaMock.ticket.updateMany.mockImplementation(compararYActualizar(almacen));
    prismaMock.ticket.findUniqueOrThrow.mockImplementation(() => Promise.resolve(ticketCompleto({ ...almacen })));
}

beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.$transaction.mockImplementation((cb: (tx: typeof prismaMock) => unknown) => cb(prismaMock));
    prismaMock.ticket.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.seguimientoTicket.create.mockResolvedValue({});
    prismaMock.usuario.findMany.mockResolvedValue([]);
    vi.mocked(NotificacionService.registrar).mockResolvedValue({ id: 'n1' } as never);
});

afterEach(() => {
    vi.useRealTimers();
});

// ── tomarTicket ──────────────────────────────────────────────────────────────
describe('TicketService.tomarTicket', () => {
    it('lanza NotFoundError si el ticket no existe', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(null);
        await expect(TicketService.tomarTicket('x', 'tec-1')).rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('lanza InvalidStateError si el ticket no está PENDIENTE', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO }));
        await expect(TicketService.tomarTicket('t1', 'tec-1')).rejects.toMatchObject({ name: 'InvalidStateError' });
        expect(prismaMock.ticket.updateMany).not.toHaveBeenCalled();
    });

    it('un ticket ASIGNADO no se puede tomar (se inicia)', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-9' }));
        await expect(TicketService.tomarTicket('t1', 'tec-1')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('toma el ticket con comparación atómica y arranca el contador de atención', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' })
        );

        const resultado = await TicketService.tomarTicket('t1', 'tec-1');

        expect(resultado.estado).toBe(EstadoTicket.EN_PROGRESO);
        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith({
            where: { id: 't1', estado: EstadoTicket.PENDIENTE, tecnico_id: null },
            data: {
                tecnico_id: 'tec-1',
                estado: EstadoTicket.EN_PROGRESO,
                fecha_asignacion: expect.any(Date),
                fecha_inicio_atencion: expect.any(Date),
            },
        });
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledOnce();
        expect(sincronizarRelojes).toHaveBeenCalledWith(expect.anything(), 't1');
        expect(emitirTicketActualizado).toHaveBeenCalledOnce();
    });

    it('lanza ConflictError, sin seguimiento ni notificación, si otro lo tomó antes', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.ticket.updateMany.mockResolvedValue({ count: 0 });

        await expect(TicketService.tomarTicket('t1', 'tec-1')).rejects.toMatchObject({ name: 'ConflictError' });
        expect(prismaMock.seguimientoTicket.create).not.toHaveBeenCalled();
        expect(NotificacionService.registrar).not.toHaveBeenCalled();
        expect(emitirTicketActualizado).not.toHaveBeenCalled();
    });

    it('dos técnicos toman a la vez: solo uno gana y el otro recibe ConflictError', async () => {
        const almacen: Almacen = { estado: EstadoTicket.PENDIENTE, tecnico_id: null };
        prepararAlmacen(almacen);

        const resultados = await Promise.allSettled([
            TicketService.tomarTicket('t1', 'tec-A'),
            TicketService.tomarTicket('t1', 'tec-B'),
        ]);

        const exitosos = resultados.filter((r) => r.status === 'fulfilled');
        const fallidos = resultados.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
        expect(exitosos).toHaveLength(1);
        expect(fallidos).toHaveLength(1);
        expect(fallidos[0]?.reason).toMatchObject({ name: 'ConflictError' });
        expect(almacen.tecnico_id).toBe('tec-A');
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledOnce();
    });
});

// ── asignarTecnicoPorAdmin ────────────────────────────────────────────────────
describe('TicketService.asignarTecnicoPorAdmin', () => {
    const tecnicoActivo = { id: 'tec-1', nombre: 'Ana', rol: RolUsuario.TECNICO, activo: true };

    it('lanza NotFoundError si el técnico no existe', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        await expect(TicketService.asignarTecnicoPorAdmin('t1', 'nadie', 'admin-1'))
            .rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('lanza InvalidStateError si el técnico está inactivo', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.usuario.findUnique.mockResolvedValue({ ...tecnicoActivo, activo: false });
        await expect(TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1'))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza InvalidStateError si el usuario no es técnico ni administrador', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.usuario.findUnique.mockResolvedValue({ ...tecnicoActivo, rol: RolUsuario.SOLICITANTE });
        await expect(TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1'))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza InvalidStateError si el ticket no está PENDIENTE ni ASIGNADO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-9' }));
        prismaMock.usuario.findUnique.mockResolvedValue(tecnicoActivo);
        await expect(TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1'))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('asigna un ticket PENDIENTE y lo deja ASIGNADO sin arrancar el contador de atención', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.usuario.findUnique.mockResolvedValue(tecnicoActivo);
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' })
        );

        const resultado = await TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1');

        expect(resultado.estado).toBe(EstadoTicket.ASIGNADO);
        const { data } = (prismaMock.ticket.updateMany.mock.calls[0]?.[0] ?? {}) as { data: Record<string, unknown> };
        expect(data).not.toHaveProperty('fecha_inicio_atencion');
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                comentario: 'Ticket asignado a Ana.',
                estado_anterior: EstadoTicket.PENDIENTE,
                estado_nuevo: EstadoTicket.ASIGNADO,
            }),
        });
    });

    it('reasignar un ticket ASIGNADO lo registra como reasignación', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-9' }));
        prismaMock.usuario.findUnique.mockResolvedValue(tecnicoActivo);
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' })
        );

        await TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1');

        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { id: 't1', estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-9' } })
        );
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ comentario: 'Ticket reasignado a Ana.' }),
        });
    });

    it('lanza ConflictError si el ticket cambió mientras se asignaba', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.usuario.findUnique.mockResolvedValue(tecnicoActivo);
        prismaMock.ticket.updateMany.mockResolvedValue({ count: 0 });
        await expect(TicketService.asignarTecnicoPorAdmin('t1', 'tec-1', 'admin-1'))
            .rejects.toMatchObject({ name: 'ConflictError' });
    });
});

// ── iniciar / espera / reanudar ───────────────────────────────────────────────
describe('TicketService.iniciarTrabajo', () => {
    it('lanza InvalidStateError si no está ASIGNADO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.PENDIENTE }));
        await expect(TicketService.iniciarTrabajo('t1', 'tec-1')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza ForbiddenError si no es el técnico asignado', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' }));
        await expect(TicketService.iniciarTrabajo('t1', 'tec-INTRUSO')).rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('lanza ConflictError si lo reasignaron mientras iniciaba', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' }));
        prismaMock.ticket.updateMany.mockResolvedValue({ count: 0 });
        await expect(TicketService.iniciarTrabajo('t1', 'tec-1')).rejects.toMatchObject({ name: 'ConflictError' });
    });

    it('inicia la atención, arranca el contador y notifica sin correo', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' }));
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' })
        );

        const resultado = await TicketService.iniciarTrabajo('t1', 'tec-1');

        expect(resultado.estado).toBe(EstadoTicket.EN_PROGRESO);
        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith(
            expect.objectContaining({
                data: { estado: EstadoTicket.EN_PROGRESO, fecha_inicio_atencion: expect.any(Date) },
            })
        );
        expect(NotificacionService.registrar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ enviar_email: false }));
    });
});

describe('TicketService.ponerEnEspera / reanudar', () => {
    it('solo se pone en espera un ticket EN_PROGRESO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.ASIGNADO, tecnico_id: 'tec-1' }));
        await expect(TicketService.ponerEnEspera('t1', 'tec-1', 'Falta repuesto')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('solo el técnico asignado puede poner en espera', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' }));
        await expect(TicketService.ponerEnEspera('t1', 'tec-X', 'Falta repuesto')).rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('dos clics simultáneos en "poner en espera" no duplican el seguimiento', async () => {
        prepararAlmacen({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' });

        const resultados = await Promise.allSettled([
            TicketService.ponerEnEspera('t1', 'tec-1', 'Esperando el pendrive'),
            TicketService.ponerEnEspera('t1', 'tec-1', 'Esperando el pendrive'),
        ]);

        expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledOnce();
    });

    it('solo se reanuda un ticket EN_ESPERA', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' }));
        await expect(TicketService.reanudar('t1', 'tec-1')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('reanuda un ticket EN_ESPERA', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_ESPERA, tecnico_id: 'tec-1' }));
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' })
        );
        const resultado = await TicketService.reanudar('t1', 'tec-1');
        expect(resultado.estado).toBe(EstadoTicket.EN_PROGRESO);
    });
});

// ── resolverTicket ───────────────────────────────────────────────────────────
describe('TicketService.resolverTicket', () => {
    const enProgreso = (o: Record<string, unknown> = {}) =>
        snapshot({
            estado: EstadoTicket.EN_PROGRESO,
            tecnico_id: 'tec-1',
            fecha_asignacion: new Date('2026-05-10T10:00:00Z'),
            fecha_inicio_atencion: new Date('2026-05-10T10:00:00Z'),
            ...o,
        });

    const cambio = (de: EstadoTicket, a: EstadoTicket, hora: string) => ({
        estado_anterior: de,
        estado_nuevo: a,
        fecha: new Date(`2026-05-10T${hora}:00Z`),
    });

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-05-10T10:30:00Z'));
        prismaMock.seguimientoTicket.findMany.mockResolvedValue([]);
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.RESUELTO, tecnico_id: 'tec-1' })
        );
    });

    it('lanza InvalidStateError si el ticket no está EN_PROGRESO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(enProgreso({ estado: EstadoTicket.ASIGNADO }));
        await expect(TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Reinicio del equipo' }))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza ForbiddenError si resuelve un técnico distinto al asignado', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(enProgreso());
        await expect(TicketService.resolverTicket('t1', 'tec-INTRUSO', { solucion_aplicada: 'Reinicio del equipo' }))
            .rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('lanza ConflictError si el ticket fue cancelado mientras se resolvía', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(enProgreso());
        prismaMock.ticket.updateMany.mockResolvedValue({ count: 0 });
        await expect(TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Reinicio del equipo' }))
            .rejects.toMatchObject({ name: 'ConflictError' });
        expect(prismaMock.ticket.update).not.toHaveBeenCalled();
    });

    it('resuelve y persiste el tiempo neto descontando las esperas', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(enProgreso());
        prismaMock.seguimientoTicket.findMany.mockResolvedValue([
            cambio(EstadoTicket.EN_PROGRESO, EstadoTicket.EN_ESPERA, '10:10'),
            cambio(EstadoTicket.EN_ESPERA, EstadoTicket.EN_PROGRESO, '10:20'),
        ]);

        const resultado = await TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Se reemplazó el cable' });

        expect(resultado.estado).toBe(EstadoTicket.RESUELTO);
        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: 't1', estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' },
                data: expect.objectContaining({ estado: EstadoTicket.RESUELTO, solucion_aplicada: 'Se reemplazó el cable' }),
            })
        );
        expect(prismaMock.ticket.update).toHaveBeenCalledWith({ where: { id: 't1' }, data: { tiempo_atencion_min: 20 } });
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ comentario: expect.stringContaining('Tiempo de atención: 20 minutos.') }),
        });
    });

    it('el tiempo cuenta desde que el técnico inicia la atención, no desde la asignación', async () => {
        // asignado 10:00, el técnico inicia 10:20, resuelve 10:30 → 10 minutos
        prismaMock.ticket.findUnique.mockResolvedValue(
            enProgreso({ fecha_inicio_atencion: new Date('2026-05-10T10:20:00Z') })
        );

        await TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Se reinstaló el programa' });

        expect(prismaMock.ticket.update).toHaveBeenCalledWith({ where: { id: 't1' }, data: { tiempo_atencion_min: 10 } });
    });

    it('un ticket anterior a la columna fecha_inicio_atencion usa la fecha de asignación', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(enProgreso({ fecha_inicio_atencion: null }));

        await TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Se reinstaló el programa' });

        expect(prismaMock.ticket.update).toHaveBeenCalledWith({ where: { id: 't1' }, data: { tiempo_atencion_min: 30 } });
    });
});

// ── cerrarYEvaluar ───────────────────────────────────────────────────────────
describe('TicketService.cerrarYEvaluar', () => {
    it('lanza InvalidStateError si el ticket no está RESUELTO', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO }));
        await expect(TicketService.cerrarYEvaluar('t1', 'sol-1', 5)).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza ForbiddenError si evalúa alguien que no es el solicitante', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.RESUELTO }));
        await expect(TicketService.cerrarYEvaluar('t1', 'sol-OTRO', 5)).rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('un doble envío de la evaluación crea una sola evaluación', async () => {
        prepararAlmacen({ estado: EstadoTicket.RESUELTO, tecnico_id: null });
        prismaMock.evaluacion.create.mockResolvedValue({ id: 'e1' });

        const resultados = await Promise.allSettled([
            TicketService.cerrarYEvaluar('t1', 'sol-1', 4, 'Muy bien'),
            TicketService.cerrarYEvaluar('t1', 'sol-1', 4, 'Muy bien'),
        ]);

        expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
        expect(prismaMock.evaluacion.create).toHaveBeenCalledOnce();
    });

    it('cierra el ticket, registra la evaluación y avisa al técnico', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.RESUELTO }));
        prismaMock.evaluacion.create.mockResolvedValue({ id: 'e1', calificacion: 4 });
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.CERRADO, tecnico_id: 'tec-1' })
        );

        const { ticket, evaluacion } = await TicketService.cerrarYEvaluar('t1', 'sol-1', 4, 'Muy bien');

        expect(ticket.estado).toBe(EstadoTicket.CERRADO);
        expect(evaluacion.calificacion).toBe(4);
        expect(NotificacionService.registrar).toHaveBeenCalledWith(expect.anything(),
            expect.objectContaining({ destinatario_id: 'tec-1', mensaje: expect.stringContaining('4/5') })
        );
    });
});

// ── cancelarTicket ───────────────────────────────────────────────────────────
describe('TicketService.cancelarTicket', () => {
    it.each([EstadoTicket.RESUELTO, EstadoTicket.CERRADO, EstadoTicket.CANCELADO])(
        'lanza InvalidStateError si el ticket está %s',
        async (estado) => {
            prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado }));
            await expect(TicketService.cancelarTicket('t1', 'admin-1', RolUsuario.ADMINISTRADOR, 'Ya no es necesario'))
                .rejects.toMatchObject({ name: 'InvalidStateError' });
        }
    );

    it('un SOLICITANTE no puede cancelar el ticket de otro', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ solicitante_id: 'sol-DUENO' }));
        await expect(TicketService.cancelarTicket('t1', 'sol-INTRUSO', RolUsuario.SOLICITANTE, 'No lo necesito'))
            .rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('un SOLICITANTE solo cancela mientras el ticket está PENDIENTE', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' }));
        await expect(TicketService.cancelarTicket('t1', 'sol-1', RolUsuario.SOLICITANTE, 'Cambié de opinión'))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('el SOLICITANTE dueño cancela su ticket PENDIENTE', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(ticketCompleto({ estado: EstadoTicket.CANCELADO }));
        const resultado = await TicketService.cancelarTicket('t1', 'sol-1', RolUsuario.SOLICITANTE, 'Ya lo resolví');
        expect(resultado.estado).toBe(EstadoTicket.CANCELADO);
    });

    it('el ADMINISTRADOR cancela un ticket EN_PROGRESO y se avisa al técnico', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' }));
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(
            ticketCompleto({ estado: EstadoTicket.CANCELADO, tecnico_id: 'tec-1' })
        );

        const resultado = await TicketService.cancelarTicket('t1', 'admin-1', RolUsuario.ADMINISTRADOR, 'Duplicado de otro ticket');

        expect(resultado.estado).toBe(EstadoTicket.CANCELADO);
        expect(NotificacionService.registrar).toHaveBeenCalledTimes(2);
    });

    it('cancelar y resolver a la vez: solo prevalece una de las dos operaciones', async () => {
        const almacen: Almacen = { estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'tec-1' };
        prepararAlmacen(almacen, { fecha_asignacion: new Date(), fecha_inicio_atencion: new Date() });
        prismaMock.seguimientoTicket.findMany.mockResolvedValue([]);

        const resultados = await Promise.allSettled([
            TicketService.cancelarTicket('t1', 'admin-1', RolUsuario.ADMINISTRADOR, 'Duplicado de otro ticket'),
            TicketService.resolverTicket('t1', 'tec-1', { solucion_aplicada: 'Se reinstaló el programa' }),
        ]);

        expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
        expect(resultados.filter((r) => r.status === 'rejected')).toHaveLength(1);
        expect([EstadoTicket.CANCELADO, EstadoTicket.RESUELTO]).toContain(almacen.estado);
    });
});

// ── crearTicket ──────────────────────────────────────────────────────────────
describe('TicketService.crearTicket', () => {
    const datos = {
        titulo: 'Impresora sin red',
        descripcion: 'La impresora dejó de responder desde la red',
        tipo: 'INCIDENTE' as const,
        impacto: 'MEDIO' as const,
        urgencia: 'MEDIA' as const,
        categoria_id: 'cat-1',
        actor: { id: 'sol-1', rol: 'SOLICITANTE' as const },
    };

    beforeEach(() => {
        prismaMock.usuario.findUnique.mockResolvedValue({ id: 'sol-1', activo: true, area_id: 'area-1' });
        prismaMock.categoriaProblema.findUnique.mockResolvedValue({ id: 'cat-1', activo: true });
        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-1', activo: true });
        prismaMock.$queryRaw.mockResolvedValue([{ ultimo: 24 }]);
        prismaMock.ticket.create.mockResolvedValue(ticketCompleto({ numero_ticket: 'TIC-2026-0024' }));
    });

    it('lanza NotFoundError si la categoría no existe', async () => {
        prismaMock.categoriaProblema.findUnique.mockResolvedValue(null);
        await expect(TicketService.crearTicket(datos)).rejects.toMatchObject({ name: 'NotFoundError' });
        expect(prismaMock.$queryRaw).not.toHaveBeenCalled();
    });

    it('lanza InvalidStateError si la categoría o el área están inactivas', async () => {
        prismaMock.categoriaProblema.findUnique.mockResolvedValue({ id: 'cat-1', activo: false });
        await expect(TicketService.crearTicket(datos)).rejects.toMatchObject({ name: 'InvalidStateError' });

        prismaMock.categoriaProblema.findUnique.mockResolvedValue({ id: 'cat-1', activo: true });
        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-1', activo: false });
        await expect(TicketService.crearTicket(datos)).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza NotFoundError si el área o el equipo no existen', async () => {
        prismaMock.area.findUnique.mockResolvedValue(null);
        await expect(TicketService.crearTicket(datos)).rejects.toMatchObject({ name: 'NotFoundError' });

        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-1', activo: true });
        prismaMock.activo.findUnique.mockResolvedValue(null);
        await expect(TicketService.crearTicket({ ...datos, activo_id: 'act-1' }))
            .rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('rechaza vincular un equipo dado de baja al crear', async () => {
        prismaMock.activo.findUnique.mockResolvedValue({ id: 'act-1', estado: EstadoActivo.DE_BAJA, area_id: 'area-1' });
        await expect(TicketService.crearTicket({ ...datos, activo_id: 'act-1' }))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('arma el número con el contador del año y registra el seguimiento de creación', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T15:00:00Z'));

        await TicketService.crearTicket(datos);

        expect(prismaMock.ticket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                numero_ticket: 'TIC-2026-0024',
                estado: EstadoTicket.PENDIENTE,
                activo_id: null,
            }),
        });
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ estado_anterior: null, estado_nuevo: EstadoTicket.PENDIENTE }),
        });
    });

    it('la numeración se reinicia cada año: el primer ticket de 2027 es TIC-2027-0001', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2027-01-05T15:00:00Z'));
        prismaMock.$queryRaw.mockResolvedValue([{ ultimo: 1 }]);

        await TicketService.crearTicket(datos);

        const argumentosConsulta = prismaMock.$queryRaw.mock.calls[0] as unknown[];
        expect(argumentosConsulta[1]).toBe(2027);
        expect(prismaMock.ticket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ numero_ticket: 'TIC-2027-0001' }),
        });
    });

    it('el año se toma en hora de Lima: 22:00 del 31 de diciembre sigue siendo 2026', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2027-01-01T03:00:00Z'));

        await TicketService.crearTicket(datos);

        expect((prismaMock.$queryRaw.mock.calls[0] as unknown[])[1]).toBe(2026);
        expect(prismaMock.ticket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ numero_ticket: 'TIC-2026-0024' }),
        });
    });

    it('el contador se incrementa dentro de la transacción de creación', async () => {
        await TicketService.crearTicket(datos);
        expect(prismaMock.$transaction).toHaveBeenCalledOnce();
        expect(prismaMock.$queryRaw).toHaveBeenCalledOnce();
    });
});

// ── vincularActivo ───────────────────────────────────────────────────────────
describe('TicketService.vincularActivo', () => {
    it.each([EstadoTicket.CERRADO, EstadoTicket.CANCELADO])('rechaza modificar un ticket %s', async (estado) => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot({ estado }));
        await expect(TicketService.vincularActivo('t1', 'act-1', 'tec-1', 'ADMINISTRADOR')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('lanza NotFoundError si el equipo no existe y InvalidStateError si está de baja', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.activo.findUnique.mockResolvedValue(null);
        await expect(TicketService.vincularActivo('t1', 'act-1', 'tec-1', 'ADMINISTRADOR')).rejects.toMatchObject({ name: 'NotFoundError' });

        prismaMock.activo.findUnique.mockResolvedValue({ id: 'act-1', estado: EstadoActivo.DE_BAJA, area_id: 'area-1' });
        await expect(TicketService.vincularActivo('t1', 'act-1', 'tec-1', 'ADMINISTRADOR')).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('vincula un equipo operativo y deja un seguimiento interno', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.activo.findUnique.mockResolvedValue({ id: 'act-1', estado: EstadoActivo.OPERATIVO });
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(ticketCompleto());

        await TicketService.vincularActivo('t1', 'act-1', 'tec-1', 'ADMINISTRADOR');

        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { activo_id: 'act-1' } }));
        expect(prismaMock.seguimientoTicket.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ es_publico: false, comentario: 'Equipo vinculado al ticket por el técnico.' }),
        });
    });

    it('desvincula con null sin consultar el equipo', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue(snapshot());
        prismaMock.ticket.findUniqueOrThrow.mockResolvedValue(ticketCompleto());

        await TicketService.vincularActivo('t1', null, 'tec-1', 'ADMINISTRADOR');

        expect(prismaMock.activo.findUnique).not.toHaveBeenCalled();
        expect(prismaMock.ticket.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { activo_id: null } }));
    });
});

// ── agregarComentario ────────────────────────────────────────────────────────
describe('TicketService.agregarComentario', () => {
    it('rechaza comentar en un ticket cerrado o cancelado', async () => {
        prismaMock.ticket.findUnique.mockResolvedValue({ id: 't1', estado: EstadoTicket.CERRADO, tecnico_id: null, solicitante_id: 's1' });
        await expect(TicketService.agregarComentario('t1', { comentario: 'Hola', es_publico: false, usuario_id: 'tec-1', usuario_rol: 'ADMINISTRADOR' }))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });
});

// ── obtenerTodosLosTickets: visibilidad por rol ───────────────────────────────
describe('TicketService.obtenerTodosLosTickets', () => {
    const base = { page: 1, limit: 20 };

    const whereUsado = (): { AND: Record<string, unknown>[] } => {
        const llamada = prismaMock.ticket.findMany.mock.calls[0]?.[0] as { where: { AND: Record<string, unknown>[] } };
        return llamada.where;
    };

    beforeEach(() => {
        prismaMock.ticket.findMany.mockResolvedValue([]);
        prismaMock.ticket.count.mockResolvedValue(0);
    });

    it('el SOLICITANTE solo ve sus propios tickets', async () => {
        await TicketService.obtenerTodosLosTickets(base, 'sol-1', RolUsuario.SOLICITANTE);
        expect(whereUsado().AND[0]).toEqual({ solicitante_id: 'sol-1' });
    });

    it('el ADMINISTRADOR no tiene restricción de visibilidad y puede filtrar por técnico', async () => {
        await TicketService.obtenerTodosLosTickets({ ...base, tecnico_id: 'tec-X' }, 'admin-1', RolUsuario.ADMINISTRADOR);
        expect(whereUsado().AND[0]).toEqual({});
        expect(whereUsado().AND[1]).toMatchObject({ tecnico_id: 'tec-X' });
    });

    it('el TÉCNICO ve los asignados, los que solicitó y el pool de pendientes', async () => {
        await TicketService.obtenerTodosLosTickets(base, 'tec-1', RolUsuario.TECNICO);
        expect(whereUsado().AND[0]).toEqual({
            OR: [
                { tecnico_id: 'tec-1' },
                { solicitante_id: 'tec-1' },
                { estado: EstadoTicket.PENDIENTE, tecnico_id: null },
            ],
        });
    });

    it('el TÉCNICO no puede ver tickets de otro técnico usando estado + tecnico_id', async () => {
        await TicketService.obtenerTodosLosTickets(
            { ...base, estado: EstadoTicket.EN_PROGRESO, tecnico_id: 'otro-tecnico' },
            'tec-1',
            RolUsuario.TECNICO
        );
        expect(JSON.stringify(whereUsado())).not.toContain('otro-tecnico');
        expect(whereUsado().AND[0]).toHaveProperty('OR');
    });

    it('el TÉCNICO que filtra por PENDIENTE sigue viendo el pool disponible', async () => {
        await TicketService.obtenerTodosLosTickets({ ...base, estado: EstadoTicket.PENDIENTE }, 'tec-1', RolUsuario.TECNICO);
        const { AND } = whereUsado();
        expect(AND[0]).toEqual({
            OR: [
                { tecnico_id: 'tec-1' },
                { solicitante_id: 'tec-1' },
                { estado: EstadoTicket.PENDIENTE, tecnico_id: null },
            ],
        });
        expect(AND[1]).toMatchObject({ estado: EstadoTicket.PENDIENTE });
        expect(AND[1]).not.toHaveProperty('tecnico_id');
    });

    it('la búsqueda se combina con la visibilidad sin anularla', async () => {
        await TicketService.obtenerTodosLosTickets({ ...base, busqueda: ' CIVIL ' }, 'tec-1', RolUsuario.TECNICO);
        const { AND } = whereUsado();
        expect(AND).toHaveLength(3);
        expect(AND[0]).toHaveProperty('OR');
        expect((AND[2] as { OR: unknown[] }).OR).toHaveLength(3);
        expect(JSON.stringify(AND[2])).toContain('CIVIL');
    });

    it('convierte el rango de fechas en un filtro sobre fecha_creacion', async () => {
        await TicketService.obtenerTodosLosTickets(
            { ...base, fecha_desde: '2026-05-01T00:00:00Z', fecha_hasta: '2026-05-31T23:59:59Z' },
            'admin-1',
            RolUsuario.ADMINISTRADOR
        );
        expect(whereUsado().AND[1]).toMatchObject({
            fecha_creacion: { gte: new Date('2026-05-01T00:00:00Z'), lte: new Date('2026-05-31T23:59:59Z') },
        });
    });

    it('sin fechas no agrega filtro de fecha_creacion', async () => {
        await TicketService.obtenerTodosLosTickets(base, 'admin-1', RolUsuario.ADMINISTRADOR);
        expect(whereUsado().AND[1]).not.toHaveProperty('fecha_creacion');
    });

    it('devuelve la respuesta paginada', async () => {
        prismaMock.ticket.count.mockResolvedValue(45);
        const resultado = await TicketService.obtenerTodosLosTickets(base, 'admin-1', RolUsuario.ADMINISTRADOR);
        expect(resultado.pagination).toMatchObject({ total: 45, page: 1, limit: 20, totalPages: 3, hasNextPage: true });
    });
});
