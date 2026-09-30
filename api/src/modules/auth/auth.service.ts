// api/src/modules/auth/auth.service.ts
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '#shared/config/prisma.js';
import { env } from '#shared/config/env.js';
import { UnauthorizedError, ForbiddenError } from '#shared/errors/index.js';

export class AuthService {
    static async login(email: string, contrasenaPlana: string) {
        // 1. Buscamos al usuario e incluimos su área
        const usuario = await prisma.usuario.findUnique({
            where: { email },
            include: {
                area: { select: { id: true, nombre: true, codigo: true } },
            },
        });

        // Mismo mensaje genérico tanto si el usuario no existe como si la
        // contraseña es incorrecta — evita que un atacante pueda enumerar
        // qué correos existen en el sistema probando distintos emails.
        if (!usuario) throw new UnauthorizedError('Credenciales inválidas');

        if (!usuario.activo) throw new ForbiddenError('Cuenta de usuario suspendida o inactiva');

        const isPasswordValid = await bcrypt.compare(contrasenaPlana, usuario.password);
        if (!isPasswordValid) throw new UnauthorizedError('Credenciales inválidas');

        const token = jwt.sign(
            {
                id: usuario.id,
                nombre: usuario.nombre,
                rol: usuario.rol,
                area_id: usuario.area_id,
            },
            env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        const { password, ...userSinPassword } = usuario;
        return { user: userSinPassword, token };
    }
}