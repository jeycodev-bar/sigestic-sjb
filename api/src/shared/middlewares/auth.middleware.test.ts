// api/src/shared/middlewares/auth.middleware.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import { AuthMiddleware } from "./auth.middleware.js";
import { RolUsuario } from "#generated/prisma/index.js";

vi.mock("#shared/config/env.js", () => ({ env: { JWT_SECRET: "secreto-de-prueba" } }));

const prismaMock = vi.hoisted(() => ({ usuario: { findUnique: vi.fn() } }));
vi.mock("#shared/config/prisma.js", () => ({ default: prismaMock }));

const SECRETO = "secreto-de-prueba";
const firmar = (payload: object, opciones: jwt.SignOptions = {}) => jwt.sign(payload, SECRETO, opciones);

const RESPUESTA = {} as unknown as Response;

function peticion(authorization?: string): Request {
    return { headers: authorization === undefined ? {} : { authorization } } as unknown as Request;
}

async function ejecutar(req: Request) {
    const next = vi.fn();
    await AuthMiddleware.verifyToken(req, RESPUESTA, next);
    return next;
}

const usuarioBD = (o: Record<string, unknown> = {}) => ({
    id: "u1", nombre: "Ana", rol: RolUsuario.TECNICO, area_id: "area-1", activo: true, ...o,
});

beforeEach(() => {
    vi.resetAllMocks();
});

describe("AuthMiddleware.verifyToken", () => {
    it("rechaza una petición sin cabecera Authorization", async () => {
        const next = await ejecutar(peticion());
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
        expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it("rechaza un esquema distinto de Bearer", async () => {
        const next = await ejecutar(peticion("Basic abc"));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
    });

    it("rechaza Bearer sin token", async () => {
        const next = await ejecutar(peticion("Bearer "));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
    });

    it("rechaza un token firmado con otro secreto", async () => {
        const token = jwt.sign({ id: "u1" }, "otro-secreto");
        const next = await ejecutar(peticion(`Bearer ${token}`));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
    });

    it("rechaza un token expirado", async () => {
        const token = firmar({ id: "u1" }, { expiresIn: -10 });
        const next = await ejecutar(peticion(`Bearer ${token}`));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
    });

    it("rechaza un token válido sin id", async () => {
        const next = await ejecutar(peticion(`Bearer ${firmar({ rol: "ADMINISTRADOR" })}`));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
        expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it("rechaza con 401 a un usuario desactivado aunque su token siga vigente", async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ activo: false }));
        const req = peticion(`Bearer ${firmar({ id: "u1" })}`);

        const next = await ejecutar(req);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError", statusCode: 401 }));
        expect(req.usuario).toBeUndefined();
    });

    it("rechaza con 401 a un usuario que ya no existe", async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(null);
        const next = await ejecutar(peticion(`Bearer ${firmar({ id: "fantasma" })}`));
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ name: "UnauthorizedError" }));
    });

    it("toma el rol y el área de la base de datos, no del token", async () => {
        // El token dice ADMINISTRADOR, pero el usuario fue degradado a TECNICO
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD({ rol: RolUsuario.TECNICO, area_id: "area-nueva" }));
        const req = peticion(`Bearer ${firmar({ id: "u1", rol: "ADMINISTRADOR", area_id: "area-vieja" })}`);

        const next = await ejecutar(req);

        expect(next).toHaveBeenCalledWith();
        expect(req.usuario).toEqual({ id: "u1", nombre: "Ana", rol: RolUsuario.TECNICO, area_id: "area-nueva" });
    });

    it("consulta solo los campos necesarios, sin la contraseña", async () => {
        prismaMock.usuario.findUnique.mockResolvedValue(usuarioBD());
        await ejecutar(peticion(`Bearer ${firmar({ id: "u1" })}`));

        expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
            where: { id: "u1" },
            select: { id: true, nombre: true, rol: true, area_id: true, activo: true, debe_cambiar_password: true, version_sesion: true },
        });
    });

    it("delega en el errorHandler si la base de datos falla", async () => {
        const fallo = new Error("conexión perdida");
        prismaMock.usuario.findUnique.mockRejectedValue(fallo);
        const next = await ejecutar(peticion(`Bearer ${firmar({ id: "u1" })}`));
        expect(next).toHaveBeenCalledWith(fallo);
    });
});

describe("AuthMiddleware.requireRole", () => {
    const solicitar = (usuario: Request["usuario"], roles: RolUsuario[]) => {
        const next = vi.fn();
        AuthMiddleware.requireRole(roles)({ usuario } as unknown as Request, RESPUESTA, next);
        return next;
    };

    it("401 si no hay usuario autenticado", () => {
        expect(solicitar(undefined, [RolUsuario.ADMINISTRADOR])).toHaveBeenCalledWith(
            expect.objectContaining({ name: "UnauthorizedError" })
        );
    });

    it("403 si el rol no está permitido", () => {
        const usuario = { id: "u1", nombre: "Ana", rol: RolUsuario.SOLICITANTE, area_id: null };
        expect(solicitar(usuario, [RolUsuario.ADMINISTRADOR])).toHaveBeenCalledWith(
            expect.objectContaining({ name: "ForbiddenError" })
        );
    });

    it("continúa si el rol está permitido", () => {
        const usuario = { id: "u1", nombre: "Ana", rol: RolUsuario.TECNICO, area_id: null };
        expect(solicitar(usuario, [RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR])).toHaveBeenCalledWith();
    });
});
