// api/src/modules/dashboard/dashboard.service.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DashboardService } from './dashboard.service.js';
import { RolUsuario, EstadoTicket } from '#generated/prisma/index.js';

const prismaMock = vi.hoisted(() => ({
    ticket: { count: vi.fn(), groupBy: vi.fn(), aggregate: vi.fn(), findMany: vi.fn() },
    evaluacion: { aggregate: vi.fn() },
    activo: { count: vi.fn(), groupBy: vi.fn(), findMany: vi.fn() },
    mantenimiento: { count: vi.fn(), findMany: vi.fn() },
    categoriaProblema: { findMany: vi.fn() },
    usuario: { findMany: vi.fn() },
    $transaction: vi.fn(),
}));

vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

interface Where {
    estado?: unknown;
    tecnico_id?: unknown;
    fecha_resolucion?: unknown;
    fecha_programada?: unknown;
}
interface LlamadaConWhere { where?: Where }

/** Primer argumento de cada llamada al mock, tipado. */
function argumentos<T>(mock: { mock: { calls: unknown[][] } }): T[] {
    return mock.mock.calls.map((llamada) => llamada[0] as T);
}

const RESUELTOS = [EstadoTicket.RESUELTO, EstadoTicket.CERRADO];

// Resultados del $transaction de cada vista, en el orden en que el servicio los desestructura
const RESULTADO_ADMIN = [
    10, 2, 1, 3, 1, 4, 0, 0, // contadores de tickets
    [], [], // por estado, por prioridad
    { _avg: { tiempo_atencion_min: 14 } },
    { _avg: { calificacion: 4.46 } },
    10, 7, 1, [], // activos
];
const RESULTADO_TECNICO = [3, 2, 1, 1, 0, 2, { _avg: { tiempo_atencion_min: 9 } }, 40, []];

beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.ticket.count.mockResolvedValue(0);
    prismaMock.ticket.groupBy.mockResolvedValue([]);
    prismaMock.ticket.aggregate.mockResolvedValue({ _avg: { tiempo_atencion_min: null } });
    prismaMock.ticket.findMany.mockResolvedValue([]);
    prismaMock.mantenimiento.count.mockResolvedValue(0);
    prismaMock.mantenimiento.findMany.mockResolvedValue([]);
    prismaMock.activo.findMany.mockResolvedValue([]);
    prismaMock.categoriaProblema.findMany.mockResolvedValue([]);
    prismaMock.usuario.findMany.mockResolvedValue([]);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('DashboardService — rendimiento por técnico', () => {
    it('solo cuenta tickets RESUELTO y CERRADO: nunca CANCELADO', async () => {
        prismaMock.$transaction.mockResolvedValue(RESULTADO_ADMIN);

        await DashboardService.getStats('admin-1', RolUsuario.ADMINISTRADOR);

        const consulta = argumentos<{ by: string[]; where: Where }>(prismaMock.ticket.groupBy)
            .find((c) => c.by.includes('tecnico_id'));
        expect(consulta).toBeDefined();
        expect(consulta?.where.estado).toEqual({ in: RESUELTOS });
        expect(JSON.stringify(consulta?.where)).not.toContain('CANCELADO');
    });

    it('devuelve nombre, tickets resueltos y tiempo promedio redondeado', async () => {
        prismaMock.$transaction.mockResolvedValue(RESULTADO_ADMIN);
        prismaMock.ticket.groupBy.mockImplementation(({ by }: { by: string[] }) =>
            Promise.resolve(by.includes('tecnico_id')
                ? [{ tecnico_id: 't1', _count: { _all: 3 }, _avg: { tiempo_atencion_min: 12.4 } }]
                : [])
        );
        prismaMock.usuario.findMany.mockResolvedValue([{ id: 't1', nombre: 'Moisés López' }]);

        const stats = await DashboardService.getStats('admin-1', RolUsuario.ADMINISTRADOR);

        expect(stats).toMatchObject({
            rendimientoTecnicos: [{ nombre: 'Moisés López', ticketsResueltos: 3, tiempoPromedioMin: 12 }],
        });
    });
});

describe('DashboardService — vista del administrador', () => {
    it('"resueltos hoy" incluye los ya cerrados y arranca a medianoche de Lima', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T03:00:00Z')); // 22:00 del 18 de noviembre en Lima
        prismaMock.$transaction.mockResolvedValue(RESULTADO_ADMIN);

        await DashboardService.getStats('admin-1', RolUsuario.ADMINISTRADOR);

        // Algunos count() se llaman sin argumentos
        const hoy = argumentos<LlamadaConWhere | undefined>(prismaMock.ticket.count)
            .find((c) => c?.where?.fecha_resolucion !== undefined);
        expect(hoy?.where?.estado).toEqual({ in: RESUELTOS });
        expect(hoy?.where?.fecha_resolucion).toEqual({ gte: new Date('2026-11-18T05:00:00.000Z') });
    });

    it('el tiempo promedio considera RESUELTO y CERRADO con tiempo registrado', async () => {
        prismaMock.$transaction.mockResolvedValue(RESULTADO_ADMIN);

        await DashboardService.getStats('admin-1', RolUsuario.ADMINISTRADOR);

        const promedio = argumentos<LlamadaConWhere>(prismaMock.ticket.aggregate)[0];
        expect(promedio?.where).toEqual({ estado: { in: RESUELTOS }, tiempo_atencion_min: { not: null } });
    });

    it('redondea la satisfacción a un decimal', async () => {
        prismaMock.$transaction.mockResolvedValue(RESULTADO_ADMIN);
        const stats = await DashboardService.getStats('admin-1', RolUsuario.ADMINISTRADOR);
        expect(stats).toMatchObject({ rol: 'ADMINISTRADOR', satisfaccionPromedio: 4.5, tiempoPromedioAtencion: 14 });
    });
});

describe('DashboardService — vista del técnico', () => {
    it('"resueltos hoy" y su tiempo promedio solo cuentan sus tickets RESUELTO o CERRADO', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T15:00:00Z'));
        prismaMock.$transaction.mockResolvedValue(RESULTADO_TECNICO);

        const stats = await DashboardService.getStats('tec-1', RolUsuario.TECNICO);

        // Algunos count() se llaman sin argumentos
        const hoy = argumentos<LlamadaConWhere | undefined>(prismaMock.ticket.count)
            .find((c) => c?.where?.fecha_resolucion !== undefined);
        expect(hoy?.where).toEqual({
            tecnico_id: 'tec-1',
            estado: { in: RESUELTOS },
            fecha_resolucion: { gte: new Date('2026-11-19T05:00:00.000Z') },
        });
        const promedio = argumentos<LlamadaConWhere>(prismaMock.ticket.aggregate)[0];
        expect(promedio?.where).toEqual({
            tecnico_id: 'tec-1',
            estado: { in: RESUELTOS },
            tiempo_atencion_min: { not: null },
        });
        expect(stats).toMatchObject({ rol: 'TECNICO', ticketsCerradosHoy: 2, miTiempoPromedio: 9 });
    });
});

describe('DashboardService — tendencia mensual', () => {
    it('devuelve 6 meses en hora de Lima y rellena con 0 los meses sin tickets', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T15:00:00Z'));
        prismaMock.$transaction.mockResolvedValue(RESULTADO_TECNICO);
        prismaMock.ticket.findMany.mockResolvedValue([
            { fecha_creacion: new Date('2026-11-02T15:00:00Z') },
            { fecha_creacion: new Date('2026-11-18T10:00:00Z') },
            { fecha_creacion: new Date('2026-09-15T12:00:00Z') },
            // 04:00 UTC del 1 de octubre = 23:00 del 30 de septiembre en Lima → cuenta en septiembre
            { fecha_creacion: new Date('2026-10-01T04:00:00Z') },
        ]);

        const stats = await DashboardService.getStats('tec-1', RolUsuario.TECNICO);

        expect(stats).toMatchObject({
            tendenciaMeses: [
                { mes: 'Jun', anio: 2026, cantidad: 0 },
                { mes: 'Jul', anio: 2026, cantidad: 0 },
                { mes: 'Ago', anio: 2026, cantidad: 0 },
                { mes: 'Sep', anio: 2026, cantidad: 2 },
                { mes: 'Oct', anio: 2026, cantidad: 0 },
                { mes: 'Nov', anio: 2026, cantidad: 2 },
            ],
        });
        const consulta = argumentos<{ where: { fecha_creacion: { gte: Date } } }>(prismaMock.ticket.findMany)[0];
        expect(consulta?.where.fecha_creacion.gte.toISOString()).toBe('2026-06-01T05:00:00.000Z');
    });

    it('cruza correctamente el cambio de año', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2027-02-10T15:00:00Z'));
        prismaMock.$transaction.mockResolvedValue(RESULTADO_TECNICO);

        const stats = await DashboardService.getStats('tec-1', RolUsuario.TECNICO);

        expect(stats).toMatchObject({
            tendenciaMeses: [
                { mes: 'Sep', anio: 2026 }, { mes: 'Oct', anio: 2026 }, { mes: 'Nov', anio: 2026 },
                { mes: 'Dic', anio: 2026 }, { mes: 'Ene', anio: 2027 }, { mes: 'Feb', anio: 2027 },
            ],
        });
    });
});

describe('DashboardService — mantenimientos próximos', () => {
    it('cuenta días de calendario: un mantenimiento de mañana a las 09:30 faltan 1 día, no 2', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T15:00:00Z')); // 10:00 en Lima
        prismaMock.$transaction.mockResolvedValue(RESULTADO_TECNICO);
        prismaMock.mantenimiento.findMany.mockResolvedValue([{
            id: 'm1',
            descripcion: 'Revisión general',
            fecha_programada: new Date('2026-11-20T14:30:00Z'),
            activo: { marca: 'APC', modelo: 'Smart-UPS', codigo_patrimonial: 'PAT-1' },
            tecnico: { nombre: 'Yeico' },
        }]);

        const stats = await DashboardService.getStats('tec-1', RolUsuario.TECNICO);

        expect(stats).toMatchObject({
            proximosMantenimientos: [{ id: 'm1', equipo: 'APC Smart-UPS [PAT-1]', diasRestantes: 1 }],
        });
        const consulta = argumentos<LlamadaConWhere>(prismaMock.mantenimiento.findMany)[0];
        expect(consulta?.where?.tecnico_id).toBe('tec-1');
        expect(consulta?.where?.fecha_programada).toEqual({
            gte: new Date('2026-11-19T05:00:00.000Z'),
            lte: new Date('2026-11-27T04:59:59.999Z'),
        });
    });

    it('la alerta de mantenimientos usa el mismo rango de 7 días', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-11-19T15:00:00Z'));
        prismaMock.$transaction.mockResolvedValue(RESULTADO_TECNICO);
        prismaMock.mantenimiento.count.mockResolvedValue(2);

        const stats = await DashboardService.getStats('tec-1', RolUsuario.TECNICO);

        expect(stats).toMatchObject({
            alertas: [{ tipo: 'info', titulo: 'Mantenimientos próximos', cantidad: 2 }],
        });
    });
});

describe('DashboardService — vista del solicitante', () => {
    it('devuelve solo los contadores de sus tickets', async () => {
        prismaMock.$transaction.mockResolvedValue([5, 1, 1, 1, 2, [{ estado: 'CERRADO', _count: { _all: 2 } }], { _avg: { calificacion: 4 } }]);

        const stats = await DashboardService.getStats('sol-1', RolUsuario.SOLICITANTE);

        expect(stats).toEqual({
            rol: 'SOLICITANTE',
            misTickets: 5,
            misPendientes: 1,
            misEnProgreso: 1,
            misResueltos: 1,
            misCerrados: 2,
            satisfaccionDada: 4,
            porEstado: [{ estado: 'CERRADO', cantidad: 2 }],
        });
    });
});
