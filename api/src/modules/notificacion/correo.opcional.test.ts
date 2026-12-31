// Requisito: el correo es opcional y nunca interrumpe la operación principal.
const { emitir, add } = vi.hoisted(() => ({ emitir: vi.fn(), add: vi.fn() }));
vi.mock('#shared/config/queue.config.js', () => ({ emailQueue: { add } }));
vi.mock('#shared/config/prisma.js', () => ({ default: {} }));
vi.mock('#shared/sockets/socketEmitter.js', () => ({ emitirNotificacion: emitir }));

const SMTP = { SMTP_HOST: 'smtp.ejemplo.pe', SMTP_PORT: '587', SMTP_USER: 'u@ejemplo.pe', SMTP_PASS: 'clave' };
const VACIO = { SMTP_HOST: '', SMTP_PORT: '', SMTP_USER: '', SMTP_PASS: '', SMTP_FROM: '' };

async function cargar(smtp: Record<string, string>) {
    vi.resetModules();
    vi.stubEnv('DATABASE_URL', 'postgresql://u:p@localhost:5432/test');
    vi.stubEnv('JWT_SECRET', 'secreto-solo-para-pruebas-0123456789abcdef');
    for (const [clave, valor] of Object.entries(smtp)) vi.stubEnv(clave, valor);
    const { NotificacionService } = await import('./notificacion.service.js');
    const create = vi.fn().mockResolvedValue({});
    const registrar = () =>
        NotificacionService.registrar({ notificacion: { create } } as never, {
            ticket_id: 't1', destinatario_id: 'u1', tipo: 'CAMBIO_ESTADO', titulo: 'T', mensaje: 'M',
        });
    return { NotificacionService, create, registrar };
}

const guardada = { id: 'n1', destinatario_id: 'u1', enviar_email: true, fecha_creacion: new Date() } as never;

beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { vi.unstubAllEnvs(); });

describe('correo opcional', () => {
    it('sin SMTP (variables vacías) arranca, guarda y avisa en la aplicación, sin encolar correo', async () => {
        const { NotificacionService, create, registrar } = await cargar(VACIO);
        await registrar();
        await NotificacionService.despachar(guardada);

        expect(create.mock.calls[0]?.[0]).toMatchObject({ data: { estado_email: 'FALLIDO' } });
        expect(emitir).toHaveBeenCalled();
        expect(add).not.toHaveBeenCalled();
    });

    it('con SMTP configurado encola el correo', async () => {
        const { NotificacionService, create, registrar } = await cargar(SMTP);
        await registrar();
        await NotificacionService.despachar(guardada);

        expect(create.mock.calls[0]?.[0]).not.toHaveProperty('data.estado_email');
        expect(add).toHaveBeenCalledTimes(1);
    });

    it('un fallo al encolar no se propaga y el aviso en la aplicación ya salió', async () => {
        const { NotificacionService } = await cargar(SMTP);
        add.mockRejectedValueOnce(new Error('Redis o SMTP no disponible'));

        await expect(NotificacionService.despachar(guardada)).resolves.toBeUndefined();
        expect(emitir).toHaveBeenCalled();
    });
});
