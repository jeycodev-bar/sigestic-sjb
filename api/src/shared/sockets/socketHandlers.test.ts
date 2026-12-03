// api/src/shared/sockets/socketHandlers.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Server, Socket } from 'socket.io';
import { registrarHandlers } from './socketHandlers.js';
import { invalidarSesionesDeUsuario } from './socketEmitter.js';
import { EVENTOS_CLIENTE, EVENTOS_SERVIDOR } from './eventos.js';
import { RolUsuario } from '#generated/prisma/index.js';

vi.mock('#shared/utils/logger.util.js', () => ({
    crearLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const prismaMock = vi.hoisted(() => ({ notificacion: { updateMany: vi.fn() } }));
vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

const servidorMock = vi.hoisted(() => {
    const emit = vi.fn();
    const disconnectSockets = vi.fn();
    const io = {
        to: vi.fn(() => ({ emit })),
        in: vi.fn(() => ({ disconnectSockets })),
    };
    return { io, emit, disconnectSockets, getSocketServer: vi.fn(() => io) };
});
vi.mock('./socketServer.js', () => ({ getSocketServer: servidorMock.getSocketServer }));

const UUID = '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13';

// registrarHandlers no usa el servidor; basta un doble vacío
const SERVIDOR = {} as unknown as Server;

type Manejador = (...args: unknown[]) => void;

function crearSocket(datos: Record<string, unknown>) {
    const manejadores = new Map<string, Manejador[]>();
    const socket = {
        id: 'socket-1',
        data: datos,
        join: vi.fn(),
        emit: vi.fn(),
        disconnect: vi.fn(),
        on: vi.fn((evento: string, fn: Manejador) => {
            manejadores.set(evento, [...(manejadores.get(evento) ?? []), fn]);
            return socket;
        }),
    };
    const lanzar = (evento: string, ...args: unknown[]) => {
        for (const fn of manejadores.get(evento) ?? []) fn(...args);
    };
    return { socket: socket as unknown as Socket, mock: socket, lanzar };
}

const datosDe = (rol: RolUsuario, extra: Record<string, unknown> = {}) => ({
    usuarioId: 'u1', nombre: 'Ana', rol, area_id: null, expiraEn: null, ...extra,
});

beforeEach(() => {
    vi.resetAllMocks();
    servidorMock.io.to.mockImplementation(() => ({ emit: servidorMock.emit }));
    servidorMock.io.in.mockImplementation(() => ({ disconnectSockets: servidorMock.disconnectSockets }));
    servidorMock.getSocketServer.mockImplementation(() => servidorMock.io);
    prismaMock.notificacion.updateMany.mockResolvedValue({ count: 1 });
});

afterEach(() => {
    vi.useRealTimers();
});

describe('registrarHandlers — salas por rol', () => {
    const salasDe = (mock: { join: { mock: { calls: unknown[][] } } }) => mock.join.mock.calls.map((c) => c[0]);

    it('el SOLICITANTE solo entra a su sala personal', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.SOLICITANTE));
        registrarHandlers(SERVIDOR, socket);
        expect(salasDe(mock)).toEqual(['usuario:u1']);
    });

    it('el TÉCNICO entra a su sala y al pool del personal', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.TECNICO));
        registrarHandlers(SERVIDOR, socket);
        expect(salasDe(mock)).toEqual(['usuario:u1', 'pool:staff-operativo']);
    });

    it('el ADMINISTRADOR entra además a la sala de administradores', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.ADMINISTRADOR));
        registrarHandlers(SERVIDOR, socket);
        expect(salasDe(mock)).toEqual(['usuario:u1', 'pool:staff-operativo', 'rol:ADMINISTRADOR']);
    });

    it('confirma la conexión al cliente', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.TECNICO));
        registrarHandlers(SERVIDOR, socket);
        expect(mock.emit).toHaveBeenCalledWith(EVENTOS_SERVIDOR.CONECTADO, {
            usuarioId: 'u1',
            mensaje: 'Conectado como Ana',
        });
    });
});

describe('registrarHandlers — marcar notificación como leída', () => {
    it('ignora un id que no es UUID y no consulta la base de datos', () => {
        const { socket, lanzar } = crearSocket(datosDe(RolUsuario.TECNICO));
        registrarHandlers(SERVIDOR, socket);

        for (const invalido of ['abc', '', 42, null, undefined, { id: UUID }]) {
            lanzar(EVENTOS_CLIENTE.MARCAR_LEIDA, invalido);
        }

        expect(prismaMock.notificacion.updateMany).not.toHaveBeenCalled();
    });

    it('solo marca notificaciones propias y aún no leídas', () => {
        const { socket, lanzar } = crearSocket(datosDe(RolUsuario.TECNICO));
        registrarHandlers(SERVIDOR, socket);

        lanzar(EVENTOS_CLIENTE.MARCAR_LEIDA, UUID);

        const consulta = prismaMock.notificacion.updateMany.mock.calls[0]?.[0] as {
            where: unknown;
            data: { leida: boolean; fecha_lectura: unknown };
        };
        expect(consulta.where).toEqual({ id: UUID, destinatario_id: 'u1', leida: false });
        expect(consulta.data.leida).toBe(true);
        expect(consulta.data.fecha_lectura).toBeInstanceOf(Date);
    });

    it('un fallo de la base de datos no tumba la conexión', async () => {
        prismaMock.notificacion.updateMany.mockRejectedValue(new Error('caída de la base de datos'));
        const { socket, lanzar } = crearSocket(datosDe(RolUsuario.TECNICO));
        registrarHandlers(SERVIDOR, socket);

        expect(() => {
            lanzar(EVENTOS_CLIENTE.MARCAR_LEIDA, UUID);
        }).not.toThrow();
        await Promise.resolve();
    });
});

describe('registrarHandlers — cierre por expiración del token', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-27T10:00:00Z'));
    });

    it('cuando vence el token avisa al cliente y cierra la conexión', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.TECNICO, { expiraEn: Date.now() + 8 * 60 * 60 * 1000 }));
        registrarHandlers(SERVIDOR, socket);

        vi.advanceTimersByTime(8 * 60 * 60 * 1000 - 1);
        expect(mock.disconnect).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(mock.emit).toHaveBeenCalledWith(EVENTOS_SERVIDOR.SESION_INVALIDADA, { motivo: 'TOKEN_EXPIRADO' });
        expect(mock.disconnect).toHaveBeenCalledWith(true);
    });

    it('si el cliente se desconecta antes, no queda el temporizador pendiente', () => {
        const { socket, mock, lanzar } = crearSocket(datosDe(RolUsuario.TECNICO, { expiraEn: Date.now() + 1000 }));
        registrarHandlers(SERVIDOR, socket);

        lanzar('disconnect', 'transport close');
        vi.advanceTimersByTime(5000);

        expect(mock.disconnect).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('un token ya vencido al conectar se cierra de inmediato', () => {
        const { socket, mock } = crearSocket(datosDe(RolUsuario.TECNICO, { expiraEn: Date.now() - 1000 }));
        registrarHandlers(SERVIDOR, socket);

        vi.advanceTimersByTime(0);

        expect(mock.disconnect).toHaveBeenCalledWith(true);
    });

    it('un token sin expiración no programa ningún temporizador', () => {
        const { socket } = crearSocket(datosDe(RolUsuario.TECNICO, { expiraEn: null }));
        registrarHandlers(SERVIDOR, socket);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe('invalidarSesionesDeUsuario', () => {
    it('avisa al usuario del motivo y después corta todas sus conexiones', () => {
        invalidarSesionesDeUsuario('u1', 'CUENTA_DESACTIVADA');

        expect(servidorMock.io.to).toHaveBeenCalledWith('usuario:u1');
        expect(servidorMock.emit).toHaveBeenCalledWith(EVENTOS_SERVIDOR.SESION_INVALIDADA, { motivo: 'CUENTA_DESACTIVADA' });
        expect(servidorMock.io.in).toHaveBeenCalledWith('usuario:u1');
        expect(servidorMock.disconnectSockets).toHaveBeenCalledWith(true);

        const ordenAviso = servidorMock.emit.mock.invocationCallOrder[0] ?? 0;
        const ordenCorte = servidorMock.disconnectSockets.mock.invocationCallOrder[0] ?? 0;
        expect(ordenAviso).toBeLessThan(ordenCorte);
    });

    it('si el servidor de sockets no está inicializado no lanza el error', () => {
        const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        servidorMock.getSocketServer.mockImplementation(() => {
            throw new Error('Socket.io no inicializado');
        });

        expect(() => {
            invalidarSesionesDeUsuario('u1', 'PERMISOS_MODIFICADOS');
        }).not.toThrow();
        expect(consola).toHaveBeenCalled();
        consola.mockRestore();
    });
});
