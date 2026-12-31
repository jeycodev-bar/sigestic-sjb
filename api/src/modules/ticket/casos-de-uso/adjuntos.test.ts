// El solicitante no ve los archivos internos, pero su pantalla debe saber si queda cupo.
const { tx, publico, interno } = vi.hoisted(() => {
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/test';
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-0123456789abcdef';
    return {
        publico: vi.fn(),
        interno: vi.fn(),
        tx: {
            $queryRaw: vi.fn(),
            ticket: { findUnique: vi.fn() },
            seguimientoTicket: { create: vi.fn() },
            adjuntoTicket: { count: vi.fn(), create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
        },
    };
});
vi.mock('#shared/config/prisma.js', () => ({ default: { $transaction: (fn: (t: unknown) => unknown) => fn(tx) } }));
vi.mock('#modules/notificacion/notificacion.transaccion.js', () => ({
    transaccionConAvisos: (fn: (t: unknown, avisar: () => void) => unknown) => fn(tx, vi.fn()),
}));
vi.mock('#shared/sockets/socketEmitter.js', () => ({ emitirTicketActualizado: publico, emitirNotaInterna: interno }));
vi.mock('node:fs', () => ({ default: { promises: { mkdir: vi.fn(), writeFile: vi.fn(), rm: vi.fn() } } }));

const { subirAdjunto, retirarAdjunto } = await import('./adjuntos.js');

const tecnico = { id: 't1', rol: 'TECNICO' as const };
const pdf = { buffer: Buffer.from('%PDF-1.7'), originalname: 'a.pdf' };

beforeEach(() => {
    vi.clearAllMocks();
    tx.ticket.findUnique.mockResolvedValue({
        id: 'k', numero_ticket: 'TIC-1', titulo: 'T', estado: 'EN_PROGRESO', prioridad: 'MEDIA',
        area_id: 'a', solicitante_id: 's1', tecnico_id: 't1', tecnico: { activo: true },
    });
    tx.seguimientoTicket.create.mockResolvedValue({ id: 'seg' });
    tx.adjuntoTicket.create.mockResolvedValue({ es_publico: false });
    tx.adjuntoTicket.findFirst.mockResolvedValue({ nombre_archivo: 'a.pdf', es_publico: false, subido_por_id: 't1' });
    tx.adjuntoTicket.updateMany.mockResolvedValue({ count: 1 });
});

describe('refresco del cupo de adjuntos', () => {
    it.each([
        ['el archivo interno que llena el cupo', 4, () => subirAdjunto('k', tecnico, pdf, false), true],
        ['un archivo interno con cupo de sobra', 2, () => subirAdjunto('k', tecnico, pdf, false), false],
        ['retirar un interno de un ticket lleno', 5, () => retirarAdjunto('k', 'x', tecnico), true],
        ['retirar un interno con cupo de sobra', 3, () => retirarAdjunto('k', 'x', tecnico), false],
    ])('%s → ¿se avisa al solicitante? %#', async (_caso, vigentes, accion, llegaAlSolicitante) => {
        tx.adjuntoTicket.count.mockResolvedValue(vigentes);
        await accion();
        expect(publico).toHaveBeenCalledTimes(llegaAlSolicitante ? 1 : 0);
        expect(interno).toHaveBeenCalledTimes(llegaAlSolicitante ? 0 : 1);
    });
});
