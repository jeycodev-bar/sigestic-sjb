import fs from 'fs';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import jwt from 'jsonwebtoken';

const { db } = vi.hoisted(() => {
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/test';
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-0123456789abcdef';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    const modelo = () => ({ findUnique: vi.fn(), update: vi.fn() });
    return { db: { usuario: modelo(), activo: modelo() } };
});

vi.mock('#shared/config/prisma.js', () => ({ default: db }));
vi.mock('#shared/config/queue.config.js', () => ({ emailQueue: { add: vi.fn() } }));
vi.mock('#modules/auth/auth.rate-limiter.js', () => ({
    AuthRateLimiter: {
        verificarBloqueo: vi.fn().mockResolvedValue({ bloqueado: false, segundosRestantes: 0 }),
        registrarFallo: vi.fn(),
        registrarExito: vi.fn(),
    },
}));

const { default: app } = await import('./app.js');

const ID = '3f2b8c1a-9d4e-4f6a-8b2c-1a2b3c4d5e6f';
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001', 'hex');
const ARCHIVO = 'uploads/activos/prueba-fase0.png';
const auth = { Authorization: `Bearer ${jwt.sign({ id: ID }, process.env.JWT_SECRET!)}` };

let server: Server;
let base: string;
let previos: string[];

beforeAll(async () => {
    server = app.listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    previos = fs.readdirSync('uploads/activos');
    fs.writeFileSync(ARCHIVO, PNG);
});
afterAll(() => {
    server.close();
    for (const f of fs.readdirSync('uploads/activos')) {
        if (!previos.includes(f)) fs.rmSync(`uploads/activos/${f}`);
    }
});
beforeEach(() => {
    db.usuario.findUnique.mockResolvedValue({ id: ID, nombre: 'Admin', rol: 'ADMINISTRADOR', area_id: null, activo: true });
    db.activo.findUnique.mockResolvedValue({ id: ID, imagen_url: null });
});

function subir(contenido: Buffer, nombre: string, tipo: string) {
    const form = new FormData();
    form.append('imagen', new Blob([new Uint8Array(contenido)], { type: tipo }), nombre);
    return fetch(`${base}/api/v1/activos/${ID}/imagen`, { method: 'POST', headers: auth, body: form });
}

describe('subida de archivos', () => {
    it('rechaza un HTML declarado como imagen', async () => {
        const res = await subir(Buffer.from('<script>alert(1)</script>'), 'x.html', 'image/png');
        expect(res.status).toBe(422);
    });
    it('fija la extensión según el contenido real', async () => {
        const res = await subir(PNG, 'foto.html', 'image/png');
        const cuerpo = (await res.json()) as { data: { imagen_url: string } };
        expect(res.status).toBe(200);
        expect(cuerpo.data.imagen_url.split('?')[0]).toMatch(/\.png$/);
    });
    it('responde 413 si el archivo supera 5 MB', async () => {
        const res = await subir(Buffer.alloc(6 * 1024 * 1024), 'g.png', 'image/png');
        expect(res.status).toBe(413);
    });
});

describe('descarga de archivos', () => {
    it('niega el acceso sin firma', async () => {
        const res = await fetch(`${base}/uploads/activos/prueba-fase0.png`);
        expect(res.status).toBe(403);
    });
    it('permite la URL firmada que entrega la API y rechaza una alterada', async () => {
        db.activo.findUnique.mockResolvedValue({ id: ID, imagen_url: '/uploads/activos/prueba-fase0.png' });
        const api = await fetch(`${base}/api/v1/activos/${ID}`, { headers: auth });
        const { data } = (await api.json()) as { data: { imagen_url: string } };
        const ok = await fetch(base + data.imagen_url);
        expect(data.imagen_url).toContain('firma=');
        expect(ok.status).toBe(200);
        expect(ok.headers.get('x-content-type-options')).toBe('nosniff');
        expect((await fetch(`${base}${data.imagen_url}0`)).status).toBe(403);
    });
});

describe('cabeceras y login', () => {
    it('no autoriza orígenes ajenos', async () => {
        const res = await fetch(`${base}/api/v1/health`, { headers: { Origin: 'https://sitio-ajeno.test' } });
        expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
        expect(res.headers.get('x-powered-by')).toBeNull();
    });
    it.each([{}, { email: { not: null }, password: 'x' }, { email: 'a@b.pe', password: 123 }])(
        'responde 400 al cuerpo inválido %j',
        async (cuerpo) => {
            const res = await fetch(`${base}/api/v1/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cuerpo),
            });
            expect(res.status).toBe(400);
        }
    );
});
