// api/src/modules/usuario/primerAdministrador.ts
// Alta del primer administrador en una instalación nueva, sin claves fijas.
import { z } from 'zod';
import prisma from '#shared/config/prisma.js';
import { ConflictError, ValidationError } from '#shared/errors/index.js';
import { hashearPassword, passwordNueva, passwordTemporal } from '#shared/utils/password.util.js';
import { RolUsuario } from '#generated/prisma/index.js';

const datos = z.object({ email: z.email(), nombre: z.string().trim().min(2).max(100) });

export async function crearPrimerAdministrador(entrada: { email: string; nombre: string; password?: string | undefined }) {
    const validos = datos.safeParse(entrada);
    if (!validos.success) throw new ValidationError('Indica un correo válido y un nombre');

    const propia = entrada.password?.trim() ? entrada.password : null;
    const password = propia ?? passwordTemporal();
    if (!passwordNueva.safeParse(password).success) {
        throw new ValidationError('La contraseña no cumple la política (12 caracteres como mínimo)');
    }
    const hash = await hashearPassword(password);

    await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(7426001)`;
        const existentes = await tx.usuario.count({ where: { rol: RolUsuario.ADMINISTRADOR, activo: true } });
        if (existentes > 0) throw new ConflictError('Ya existe un administrador activo: créalo desde la web');
        await tx.usuario.create({
            data: {
                email: validos.data.email,
                nombre: validos.data.nombre,
                password: hash,
                rol: RolUsuario.ADMINISTRADOR,
                debe_cambiar_password: true,
            },
        });
    });

    return { email: validos.data.email, passwordGenerada: propia ? null : password };
}
