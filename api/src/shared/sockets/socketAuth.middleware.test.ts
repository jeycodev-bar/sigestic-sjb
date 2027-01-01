// api/src/shared/sockets/socketAuth.middleware.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import type { Socket } from 'socket.io';
import { socketAuthMiddleware } from './socketAuth.middleware.js';
import { RolUsuario } from '#generated/prisma/index.js';

vi.mock('#shared/config/env.js', () => ({ env: { JWT_SECRET: 'secreto-de-prueba' } }));
vi.mock('#shared/utils/logger.util.js', () => ({
    crearLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const prismaMock = vi.hoisted(() => ({ usuario: { findUnique: vi.fn() } }));
vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

const SECRETO = 'secreto-de-prueba';
const ID = '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13';

const firmar = (payload: object, opciones: jwt.SignOptions = {}) => jwt.sign(payload, SECRETO, opciones);

function crearSocket(token: unknown): Socket {
    return { handshake: { auth: { token } }, data: {} } as unknown as Socket;
}

/** Ejecuta el middleware y devuelve el error que pasó a next (undefined si autenticó). */
function ejecutar(socket: Socket): Promise<Error | undefined> {
    return new Promise((resolve) => {
        socketAuthMiddleware(socket, resolve);
    });
}

const usuarioBD = (o: Record<string, unknown> = {}) => ({
    id: ID, nombre: 'Ana', rol: RolUsuario.TECNICO, area_id: 'area-1', activo: true, ...o,
});

beforeEach(() => {
    vi.resetAllMocks();
});

describe('socketAuthMiddleware', () => {
    it.each([undefined, '', 42, null])('rechaza una conexión sin token válido en el handshake (%j)', async (token) => {
        const error = await ejecutar(crearSocket(token));
        expect(error?.message).toBe('AUTH_REQUIRED');
        expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza un token firmado con otro secreto', async () => {
        const error = await ejecutar(crearSocket(jwt.sign({ id: ID }, 'otro-secreto')));
        expect(error?.message).toBe('TOKEN_INVALIDO');
    });

    it('rechaza un token expirado', async () => {
        const error = await ejecutar(crearSocket(firmar({ id: ID }, { expiresIn: -10 })));
        expect(error?.message).toBe('TOKEN_INVALIDO');
    });

    it.each([{}, { id: 'no-es-uuid' }, { id: 123 }])('rechaza un token cuyo id no es un UUID (%j)', async (payload) => {
        const error = await ejecutar(crearSocket(firmar(payload)));
        expect(error?.message).toBe('TOKEN_INVALIDO');
        expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza a un usuario desactivado aunque su token siga vigente', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ activo: false }));
        const socket = crearSocket(firmar({ id: ID }));

        const error = await ejecutar(socket);

        expect(error?.message).toBe('CUENTA_INACTIVA');
        expect(socket.data).toEqual({});
    });

    it('rechaza a un usuario que ya no existe', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        const error = await ejecutar(crearSocket(firmar({ id: ID })));
        expect(error?.message).toBe('CUENTA_INACTIVA');
    });

    it('toma el rol y el área de la base de datos, no del token', async () => {
        // El token dice ADMINISTRADOR, pero el usuario fue degradado a TECNICO
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.TECNICO, area_id: 'area-nueva' }));
        const token = firmar({ id: ID, rol: 'ADMINISTRADOR', area_id: 'area-vieja' }, { expiresIn: '8h' });
        const socket = crearSocket(token);

        const error = await ejecutar(socket);

        expect(error).toBeUndefined();
        expect(socket.data).toMatchObject({
            usuarioId: ID,
            nombre: 'Ana',
            rol: RolUsuario.TECNICO,
            area_id: 'area-nueva',
        });
    });

    it('guarda el instante de expiración del token en milisegundos', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        const token = firmar({ id: ID }, { expiresIn: '8h' });
        const decodificado = jwt.decode(token);
        const exp = typeof decodificado === 'object' && decodificado !== null ? decodificado.exp : undefined;
        const socket = crearSocket(token);

        await ejecutar(socket);

        expect((socket.data as { expiraEn: number }).expiraEn).toBe((exp ?? 0) * 1000);
    });

    it('un token sin expiración deja expiraEn en null', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        const socket = crearSocket(firmar({ id: ID }));

        await ejecutar(socket);

        expect((socket.data as { expiraEn: number | null }).expiraEn).toBeNull();
    });

    it('consulta solo los campos necesarios, sin la contraseña', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        await ejecutar(crearSocket(firmar({ id: ID })));

        expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
            where: { id: ID },
            select: { id: true, nombre: true, rol: true, area_id: true, activo: true, debe_cambiar_password: true, version_sesion: true },
        });
    });

    it('si la base de datos falla responde ERROR_INTERNO sin filtrar el detalle', async () => {
        prismaMock.usuario.findUnique.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:5432'));
        const error = await ejecutar(crearSocket(firmar({ id: ID })));
        expect(error?.message).toBe('ERROR_INTERNO');
    });
});
