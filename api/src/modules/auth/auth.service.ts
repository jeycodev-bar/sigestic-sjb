// api/src/modules/auth/auth.service.ts
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '#shared/config/prisma.js';
import { env } from '#shared/config/env.js';
import { UnauthorizedError, ForbiddenError } from '#shared/errors/index.js';

// Hash bcrypt (costo 12, el mismo de las contraseñas reales) de un texto descartado.
// Se compara cuando el correo no existe para que la respuesta tarde lo mismo que con
// un usuario real: si no, el tiempo de respuesta delataría qué correos están registrados.
const HASH_FICTICIO = '$2b$12$MKAFAKe..1Y.H2mdPOe5HeaM.OT.0XnRL1FjWELOhWYoAGZ0M4P12';

export class AuthService {
    static async login(email: string, contrasenaPlana: string) {
        const usuario = await prisma.usuario.findUnique({
            where: { email },
            include: {
                area: { select: { id: true, nombre: true, codigo: true } },
            },
        });

        // Primero se verifica la contraseña, exista o no el usuario: el mismo mensaje y el mismo
        // tiempo tanto si el correo no existe como si la contraseña es incorrecta. El estado de la
        // cuenta solo se revela a quien demuestra conocer la contraseña.
        const contrasenaValida = await bcrypt.compare(contrasenaPlana, usuario?.password ?? HASH_FICTICIO);
        if (!usuario || !contrasenaValida) throw new UnauthorizedError('Credenciales inválidas');

        if (!usuario.activo) throw new ForbiddenError('Cuenta de usuario suspendida o inactiva');

        // El token identifica al usuario; el backend vuelve a leer rol, área y estado
        // de la base de datos en cada petición (AuthMiddleware.verifyToken).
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
