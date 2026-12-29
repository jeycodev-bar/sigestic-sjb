const { findMany, add } = vi.hoisted(() => ({ findMany: vi.fn(), add: vi.fn() }));
vi.mock('#shared/config/prisma.js', () => ({ default: { notificacion: { findMany } } }));
vi.mock('#shared/config/queue.config.js', () => ({ emailQueue: { add } }));

const { reencolarPendientes } = await import('./email.reconciliador.js');

it('reencola los pendientes con un jobId estable', async () => {
    findMany.mockResolvedValue([{ id: 'n1', destinatario_id: 'u1', titulo: 'T', mensaje: 'M' }]);
    await expect(reencolarPendientes()).resolves.toBe(1);
    expect(add).toHaveBeenCalledWith(
        'enviar-correo',
        { notificacion_id: 'n1', destinatario_id: 'u1', titulo: 'T', mensaje: 'M' },
        { jobId: 'correo-n1' }
    );
});
