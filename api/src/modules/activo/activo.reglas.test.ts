const { db } = vi.hoisted(() => {
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/test';
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-0123456789abcdef';
    const modelo = () => ({ findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn(), count: vi.fn() });
    const db = {
        activo: modelo(), mantenimiento: modelo(), ticket: modelo(), notificacion: { create: vi.fn() },
        $transaction: vi.fn(),
    };
    db.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(db));
    return { db };
});
vi.mock('#shared/config/prisma.js', () => ({ default: db }));
vi.mock('#shared/config/queue.config.js', () => ({ emailQueue: { add: vi.fn() } }));
vi.mock('#shared/sockets/socketEmitter.js', () => ({
    emitirMantenimientoNuevo: vi.fn(), emitirMantenimientoActualizado: vi.fn(), emitirNotificacion: vi.fn(),
}));

const { actualizarActivoSchema } = await import('./activo.schema.js');
const { ActivoService } = await import('./activo.service.js');
const { MantenimientoService } = await import('#modules/mantenimiento/mantenimiento.service.js');

function conMantenimiento(estado: 'PROGRAMADO' | 'EN_EJECUCION') {
    db.mantenimiento.findUnique.mockResolvedValue({
        id: 'm1', estado, activo_id: 'a1', tecnico_id: 't1', programado_por_id: 'u1', tipo: 'CORRECTIVO',
    });
    db.mantenimiento.update.mockResolvedValue({
        id: 'm1', estado: 'CANCELADO', fecha_realizada: null, tecnico: { id: 't1', nombre: 'T' }, activo: { codigo_patrimonial: 'X' },
    });
    db.mantenimiento.count.mockResolvedValue(0);
}

beforeEach(() => {
    vi.clearAllMocks();
    db.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(db));
    db.activo.updateMany.mockResolvedValue({ count: 1 });
    db.ticket.count.mockResolvedValue(0);
    db.notificacion.create.mockResolvedValue({ id: 'n1', fecha_creacion: new Date() });
});

describe('PATCH de activos', () => {
    it.each([{ estado: 'DE_BAJA' }, { area_id: '3f2b8c1a-9d4e-4f6a-8b2c-1a2b3c4d5e6f' }, { usuario_asignado_id: null }])(
        'no acepta %j',
        (cuerpo) => {
            expect(actualizarActivoSchema.safeParse(cuerpo).success).toBe(false);
        }
    );
});

describe('estados del activo', () => {
    it.each(['TECNICO', 'ADMINISTRADOR'] as const)('%s no puede reactivar un activo de baja', async (rol) => {
        db.activo.findUnique.mockResolvedValue({ id: 'a1', estado: 'DE_BAJA', usuario_asignado_id: null });
        await expect(ActivoService.cambiarEstado('a1', { estado: 'OPERATIVO' }, rol)).rejects.toThrow(/baja/);
        expect(db.activo.update).not.toHaveBeenCalled();
    });
    it('cancelar un mantenimiento programado no cambia el activo', async () => {
        conMantenimiento('PROGRAMADO');
        await MantenimientoService.cambiarEstado('m1', { estado: 'CANCELADO', observaciones: 'Ya no corresponde' }, 'u1', 'ADMINISTRADOR');
        expect(db.activo.update).not.toHaveBeenCalled();
        expect(db.activo.updateMany).not.toHaveBeenCalled();
    });
    it('al terminar solo libera un activo que sigue EN_MANTENIMIENTO', async () => {
        conMantenimiento('EN_EJECUCION');
        await MantenimientoService.cambiarEstado('m1', { estado: 'FINALIZADO', fecha_realizada: '2026-12-28T10:00:00-05:00' }, 't1', 'TECNICO');
        expect(db.activo.updateMany).toHaveBeenCalledWith({
            where: { id: 'a1', estado: 'EN_MANTENIMIENTO' }, data: { estado: 'OPERATIVO' },
        });
        const [llamada] = db.mantenimiento.update.mock.calls[0] as [{ data: object }];
        expect(llamada.data).not.toHaveProperty('observaciones');
    });
    it('no inicia el mantenimiento de un activo de baja', async () => {
        conMantenimiento('PROGRAMADO');
        db.activo.updateMany.mockResolvedValue({ count: 0 });
        await expect(
            MantenimientoService.cambiarEstado('m1', { estado: 'EN_EJECUCION' }, 't1', 'TECNICO')
        ).rejects.toThrow(/baja/);
    });
});
