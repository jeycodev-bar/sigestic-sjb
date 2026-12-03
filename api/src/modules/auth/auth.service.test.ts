// api/src/modules/auth/auth.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthService } from './auth.service.js';
import { RolUsuario } from '#generated/prisma/index.js';

vi.mock('bcrypt', () => ({ default: { compare: vi.fn() } }));
vi.mock('#shared/config/env.js', () => ({ env: { JWT_SECRET: 'secreto-de-prueba' } }));

const prismaMock = vi.hoisted(() => ({ usuario: { findUnique: vi.fn() } }));
vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

const usuarioBD = (o: Record<string, unknown> = {}) => ({
    id: '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13',
    nombre: 'Ana',
    email: 'ana@sjb.gob.pe',
    password: 'HASH-REAL',
    rol: RolUsuario.TECNICO,
    activo: true,
    area_id: 'area-1',
    area: { id: 'area-1', nombre: 'Oficina TIC', codigo: 'OTIC-01' },
    ...o,
});

const compararBcrypt = vi.mocked(bcrypt.compare) as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
    vi.resetAllMocks();
});

describe('AuthService.login', () => {
    it('un correo inexistente responde Credenciales inválidas y compara contra un hash ficticio', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        compararBcrypt.mockResolvedValue(false);

        await expect(AuthService.login('nadie@sjb.gob.pe', 'cualquiera'))
            .rejects.toMatchObject({ name: 'UnauthorizedError', message: 'Credenciales inválidas' });

        // Se hace el mismo trabajo costoso que con un usuario real (igualar el tiempo de respuesta)
        expect(compararBcrypt).toHaveBeenCalledOnce();
        expect(compararBcrypt).toHaveBeenCalledWith('cualquiera', expect.stringMatching(/^\$2[aby]\$12\$/));
    });

    it('una contraseña incorrecta responde el mismo mensaje y no emite token', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        compararBcrypt.mockResolvedValue(false);

        await expect(AuthService.login('ana@sjb.gob.pe', 'mala'))
            .rejects.toMatchObject({ name: 'UnauthorizedError', message: 'Credenciales inválidas' });
        expect(compararBcrypt).toHaveBeenCalledWith('mala', 'HASH-REAL');
    });

    it('una cuenta inactiva con contraseña incorrecta NO revela que está inactiva', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ activo: false }));
        compararBcrypt.mockResolvedValue(false);

        await expect(AuthService.login('ana@sjb.gob.pe', 'mala'))
            .rejects.toMatchObject({ name: 'UnauthorizedError', message: 'Credenciales inválidas' });
    });

    it('una cuenta inactiva con la contraseña correcta recibe el aviso de suspensión', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ activo: false }));
        compararBcrypt.mockResolvedValue(true);

        await expect(AuthService.login('ana@sjb.gob.pe', 'correcta'))
            .rejects.toMatchObject({ name: 'ForbiddenError' });
    });

    it('con credenciales válidas devuelve el usuario sin la contraseña y un token de 8 horas', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        compararBcrypt.mockResolvedValue(true);

        const { user, token } = await AuthService.login('ana@sjb.gob.pe', 'correcta');

        expect(user).not.toHaveProperty('password');
        expect(user).toMatchObject({ nombre: 'Ana', rol: RolUsuario.TECNICO });

        const payload = jwt.verify(token, 'secreto-de-prueba');
        expect(payload).toMatchObject({
            id: '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13',
            nombre: 'Ana',
            rol: RolUsuario.TECNICO,
            area_id: 'area-1',
        });
        const { iat, exp } = payload as { iat: number; exp: number };
        expect(exp - iat).toBe(8 * 60 * 60);
    });

    it('en todos los caminos hace exactamente una comparación bcrypt', async () => {
        compararBcrypt.mockResolvedValue(true);

        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        await AuthService.login('ana@sjb.gob.pe', 'x');
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ activo: false }));
        await AuthService.login('ana@sjb.gob.pe', 'x').catch(() => undefined);
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        await AuthService.login('nadie@sjb.gob.pe', 'x').catch(() => undefined);

        expect(compararBcrypt).toHaveBeenCalledTimes(3);
    });
});
