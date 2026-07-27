// api/src/services/auth.service.ts
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { env } from '../config/env.js';

export class AuthService {
    static async login(email: string, contrasenaPlana: string) {
        // 1. Buscamos al usuario e INCLUIMOS su área
        const usuario = await prisma.usuario.findUnique({
            where: { email },
            include: {
                area: { select: { id: true, nombre: true, codigo: true } }
            }
        });

        if (!usuario) throw new Error('Credenciales inválidas');

        // 2. NUEVA REGLA: ¿El empleado sigue activo en la municipalidad?
        if (!usuario.activo) throw new Error('Cuenta de usuario suspendida o inactiva');

        // 3. Verificamos la contraseña
        const isPasswordValid = await bcrypt.compare(contrasenaPlana, usuario.password);
        if (!isPasswordValid) throw new Error('Credenciales inválidas');

        // const secret = process.env.JWT_SECRET || 'super_secret_dev_key';

        // 4. Firmamos el token añadiendo el area_id para tener contexto rápido
        const token = jwt.sign(
            {
                id: usuario.id,
                nombre: usuario.nombre,   // ← agregar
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