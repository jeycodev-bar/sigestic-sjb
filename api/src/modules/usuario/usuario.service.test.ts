// api/src/modules/usuario/usuario.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import { UsuarioService } from './usuario.service.js';
import { RolUsuario, EstadoTicket, EstadoMantenimiento } from '#generated/prisma/index.js';
import { invalidarSesionesDeUsuario } from '#shared/sockets/socketEmitter.js';

vi.mock('bcrypt', () => ({ default: { hash: vi.fn() } }));
vi.mock('#shared/sockets/socketEmitter.js', () => ({ invalidarSesionesDeUsuario: vi.fn() }));

const prismaMock = vi.hoisted(() => ({
    usuario: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn() },
    ticket: { count: vi.fn() },
    mantenimiento: { count: vi.fn() },
    area: { findUnique: vi.fn() },
    $transaction: vi.fn(),
    $executeRaw: vi.fn(),
}));
vi.mock('#shared/config/prisma.js', () => ({ default: prismaMock }));

const usuarioBD = (o: Record<string, unknown> = {}) => ({
    id: 'u1',
    rol: RolUsuario.TECNICO,
    area_id: 'area-1',
    activos_asignados: [],
    ...o,
});

beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.$transaction.mockImplementation((cb: (tx: typeof prismaMock) => unknown) => cb(prismaMock));
    prismaMock.$executeRaw.mockResolvedValue(1);
    prismaMock.usuario.count.mockResolvedValue(1);
    prismaMock.ticket.count.mockResolvedValue(0);
    prismaMock.mantenimiento.count.mockResolvedValue(0);
    prismaMock.usuario.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: 'u1', ...data })
    );
});

// ── cambiarEstado ────────────────────────────────────────────────────────────
describe('UsuarioService.cambiarEstado', () => {
    it('lanza NotFoundError si el usuario no existe', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        await expect(UsuarioService.cambiarEstado('x', false, 'admin-1')).rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('un administrador no puede desactivar su propia cuenta', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ id: 'admin-1', rol: RolUsuario.ADMINISTRADOR }));
        await expect(UsuarioService.cambiarEstado('admin-1', false, 'admin-1'))
            .rejects.toMatchObject({ name: 'InvalidStateError', message: 'No puedes desactivar tu propia cuenta' });
        expect(prismaMock.usuario.update).not.toHaveBeenCalled();
    });

    it('no permite desactivar al único administrador activo', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));
        prismaMock.usuario.count.mockResolvedValue(0);

        await expect(UsuarioService.cambiarEstado('u1', false, 'admin-2'))
            .rejects.toMatchObject({ name: 'InvalidStateError', message: 'No se puede desactivar el único administrador activo del sistema' });

        expect(prismaMock.usuario.count).toHaveBeenCalledWith({
            where: { rol: RolUsuario.ADMINISTRADOR, activo: true, id: { not: 'u1' } },
        });
        expect(prismaMock.usuario.update).not.toHaveBeenCalled();
    });

    it('permite desactivar a un administrador si queda otro activo', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));
        prismaMock.usuario.count.mockResolvedValue(1);

        await UsuarioService.cambiarEstado('u1', false, 'admin-2');

        expect(prismaMock.usuario.update).toHaveBeenCalledOnce();
    });

    it('no permite desactivar a quien tiene tickets o mantenimientos activos asignados', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        prismaMock.ticket.count.mockResolvedValue(2);
        prismaMock.mantenimiento.count.mockResolvedValue(1);

        const error = await UsuarioService.cambiarEstado('u1', false, 'admin-1').catch((e: unknown) => e);
        expect(error).toMatchObject({ name: 'InvalidStateError' });
        expect((error as Error).message).toMatch(/2 ticket\(s\) y 1 mantenimiento\(s\)/);
        expect(prismaMock.usuario.update).not.toHaveBeenCalled();
        expect(invalidarSesionesDeUsuario).not.toHaveBeenCalled();
    });

    it('el trabajo pendiente se mide en los estados que dejan al ticket sin responsable', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());

        await UsuarioService.cambiarEstado('u1', false, 'admin-1');

        expect(prismaMock.ticket.count).toHaveBeenCalledWith({
            where: {
                tecnico_id: 'u1',
                estado: { in: [EstadoTicket.ASIGNADO, EstadoTicket.EN_PROGRESO, EstadoTicket.EN_ESPERA] },
            },
        });
        expect(prismaMock.mantenimiento.count).toHaveBeenCalledWith({
            where: {
                tecnico_id: 'u1',
                estado: { in: [EstadoMantenimiento.PROGRAMADO, EstadoMantenimiento.EN_EJECUCION] },
            },
        });
    });

    it('desactiva, toma el candado antes de leer y corta las sesiones en tiempo real', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());

        const resultado = await UsuarioService.cambiarEstado('u1', false, 'admin-1');

        expect(resultado).toMatchObject({ activo: false });
        expect(prismaMock.usuario.update).toHaveBeenCalledWith(expect.objectContaining({ data: { activo: false } }));
        expect(invalidarSesionesDeUsuario).toHaveBeenCalledWith('u1', 'CUENTA_DESACTIVADA');

        const ordenCandado = prismaMock.$executeRaw.mock.invocationCallOrder[0] ?? Infinity;
        const ordenLectura = prismaMock.usuario.findUnique.mock.invocationCallOrder[0] ?? 0;
        expect(ordenCandado).toBeLessThan(ordenLectura);
    });

    it('si la transacción falla no se cortan las sesiones', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));
        prismaMock.usuario.count.mockResolvedValue(0);

        await expect(UsuarioService.cambiarEstado('u1', false, 'admin-2')).rejects.toBeDefined();

        expect(invalidarSesionesDeUsuario).not.toHaveBeenCalled();
    });

    it('reactivar una cuenta no toma el candado, no valida trabajo y no corta sesiones', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());

        await UsuarioService.cambiarEstado('u1', true, 'admin-1');

        expect(prismaMock.$executeRaw).not.toHaveBeenCalled();
        expect(prismaMock.ticket.count).not.toHaveBeenCalled();
        expect(invalidarSesionesDeUsuario).not.toHaveBeenCalled();
        expect(prismaMock.usuario.update).toHaveBeenCalledWith(expect.objectContaining({ data: { activo: true } }));
    });
});

// ── actualizar ───────────────────────────────────────────────────────────────
describe('UsuarioService.actualizar', () => {
    it('lanza NotFoundError si el usuario no existe', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        await expect(UsuarioService.actualizar('x', { nombre: 'Ana' })).rejects.toMatchObject({ name: 'NotFoundError' });
    });

    it('no permite quitar el rol de administrador al único administrador activo', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));
        prismaMock.usuario.count.mockResolvedValue(0);

        await expect(UsuarioService.actualizar('u1', { rol: RolUsuario.TECNICO }))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
        expect(prismaMock.usuario.update).not.toHaveBeenCalled();
    });

    it('permite quitar el rol de administrador si queda otro y cierra sus sesiones', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));
        prismaMock.usuario.count.mockResolvedValue(1);

        await UsuarioService.actualizar('u1', { rol: RolUsuario.TECNICO });

        expect(invalidarSesionesDeUsuario).toHaveBeenCalledWith('u1', 'PERMISOS_MODIFICADOS');
    });

    it('no permite pasar a SOLICITANTE a quien tiene trabajo activo asignado', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        prismaMock.ticket.count.mockResolvedValue(1);

        await expect(UsuarioService.actualizar('u1', { rol: RolUsuario.SOLICITANTE }))
            .rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('un cambio que no toca el rol no cierra las sesiones', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());

        await UsuarioService.actualizar('u1', { nombre: 'Ana María' });

        expect(invalidarSesionesDeUsuario).not.toHaveBeenCalled();
        expect(prismaMock.usuario.update).toHaveBeenCalledWith(expect.objectContaining({ data: { nombre: 'Ana María' } }));
    });

    it('repetir el mismo rol no se considera un cambio', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.ADMINISTRADOR }));

        await UsuarioService.actualizar('u1', { rol: RolUsuario.ADMINISTRADOR });

        expect(prismaMock.usuario.count).not.toHaveBeenCalled();
        expect(invalidarSesionesDeUsuario).not.toHaveBeenCalled();
    });

    it('lanza NotFoundError si la nueva área no existe e InvalidStateError si está inactiva', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());

        prismaMock.area.findUnique.mockResolvedValue(null);
        await expect(UsuarioService.actualizar('u1', { area_id: 'area-2' })).rejects.toMatchObject({ name: 'NotFoundError' });

        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-2', activo: false });
        await expect(UsuarioService.actualizar('u1', { area_id: 'area-2' })).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('conservar la misma área no la vuelve a validar', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ area_id: 'area-1' }));

        await UsuarioService.actualizar('u1', { area_id: 'area-1' });

        expect(prismaMock.area.findUnique).not.toHaveBeenCalled();
    });

    it('advierte de los activos que quedaron asignados en el área anterior', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({
            area_id: 'area-1',
            activos_asignados: [
                { id: 'a1', codigo_patrimonial: 'PAT-1', marca: 'Dell', modelo: 'OptiPlex', area_id: 'area-1' },
                { id: 'a2', codigo_patrimonial: 'PAT-2', marca: 'HP', modelo: 'EliteDesk', area_id: 'area-9' },
            ],
        }));
        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-2', activo: true });

        const resultado = await UsuarioService.actualizar('u1', { area_id: 'area-2' });

        expect(resultado.advertencia).toBe('El usuario tiene 1 activo(s) asignado(s) en su área anterior que requieren revisión.');
        expect(resultado.activosAfectados).toEqual([{ id: 'a1', codigo_patrimonial: 'PAT-1', descripcion: 'Dell OptiPlex' }]);
    });
});

// ── crear ────────────────────────────────────────────────────────────────────
describe('UsuarioService.crear', () => {
    const datos = { nombre: 'Ana', email: 'ana@sjb.gob.pe', password: 'Clave-segura-1', rol: RolUsuario.SOLICITANTE };

    beforeEach(() => {
        vi.mocked(bcrypt.hash).mockResolvedValue('HASH' as never);
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        prismaMock.usuario.create.mockResolvedValue({ id: 'nuevo' });
    });

    it('rechaza un correo ya registrado', async () => {
        prismaMock.usuario.findUnique.mockResolvedValue({ id: 'otro' });
        await expect(UsuarioService.crear(datos)).rejects.toMatchObject({ name: 'ConflictError' });
        expect(prismaMock.usuario.create).not.toHaveBeenCalled();
    });

    it('rechaza un área inexistente o inactiva', async () => {
        prismaMock.area.findUnique.mockResolvedValue(null);
        await expect(UsuarioService.crear({ ...datos, area_id: 'area-x' })).rejects.toMatchObject({ name: 'NotFoundError' });

        prismaMock.area.findUnique.mockResolvedValue({ id: 'area-x', activo: false });
        await expect(UsuarioService.crear({ ...datos, area_id: 'area-x' })).rejects.toMatchObject({ name: 'InvalidStateError' });
    });

    it('guarda solo el hash (costo 12), nunca la contraseña, y no la devuelve', async () => {
        await UsuarioService.crear(datos);

        expect(bcrypt.hash).toHaveBeenCalledWith('Clave-segura-1', 12);
        const llamada = prismaMock.usuario.create.mock.calls[0]?.[0] as { data: { password: string }; select: Record<string, unknown> };
        expect(llamada.data.password).toBe('HASH');
        expect(llamada.select).not.toHaveProperty('password');
    });
});

// ── obtenerTodos ─────────────────────────────────────────────────────────────
describe('UsuarioService.obtenerTodos', () => {
    it('aplica filtros, búsqueda y paginación sin exponer la contraseña', async () => {
        prismaMock.usuario.findMany.mockResolvedValue([]);
        prismaMock.usuario.count.mockResolvedValue(25);

        const resultado = await UsuarioService.obtenerTodos({
            page: 2, limit: 10, rol: RolUsuario.TECNICO, activo: false, busqueda: ' ana ',
        });

        const llamada = prismaMock.usuario.findMany.mock.calls[0]?.[0] as {
            where: Record<string, unknown>; skip: number; take: number; select: Record<string, unknown>;
        };
        expect(llamada.where).toMatchObject({ rol: RolUsuario.TECNICO, activo: false });
        expect(JSON.stringify(llamada.where)).toContain('ana');
        expect(llamada).toMatchObject({ skip: 10, take: 10 });
        expect(llamada.select).not.toHaveProperty('password');
        expect(resultado.pagination).toMatchObject({ total: 25, page: 2, totalPages: 3 });
    });
});
