const { registrar, despachar, $transaction } = vi.hoisted(() => ({
    registrar: vi.fn(),
    despachar: vi.fn(),
    $transaction: vi.fn((fn: (tx: object) => unknown) => Promise.resolve(fn({}))),
}));
vi.mock('#shared/config/prisma.js', () => ({ default: { $transaction } }));
vi.mock('./notificacion.service.js', () => ({ NotificacionService: { registrar, despachar } }));

const { transaccionConAvisos } = await import('./notificacion.transaccion.js');
const aviso = { ticket_id: 't1', destinatario_id: 'u1', tipo: 'CAMBIO_ESTADO' as const, titulo: 'T', mensaje: 'M' };

beforeEach(() => {
    vi.clearAllMocks();
    registrar.mockResolvedValue({ id: 'n1' });
});

it('despacha solo después de terminar la transacción', async () => {
    await transaccionConAvisos(async (_tx, avisar) => {
        await avisar(aviso);
        expect(despachar).not.toHaveBeenCalled();
    });
    expect(despachar).toHaveBeenCalledWith({ id: 'n1' });
});

it('no despacha nada si la transacción falla', async () => {
    await expect(
        transaccionConAvisos(async (_tx, avisar) => {
            await avisar(aviso);
            throw new Error('fallo');
        })
    ).rejects.toThrow('fallo');
    expect(despachar).not.toHaveBeenCalled();
});
