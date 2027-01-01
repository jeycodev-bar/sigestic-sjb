// api/src/modules/auth/auth.service.ts
import { emitirToken } from './auth.token.js';
import { contieneCorreo, hashearPassword } from '#shared/utils/password.util.js';
import { invalidarSesionesDeUsuario } from '#shared/sockets/socketEmitter.js';
import bcrypt from 'bcrypt';
import prisma from '#shared/config/prisma.js';
import { UnauthorizedError, ForbiddenError, NotFoundError, ValidationError } from '#shared/errors/index.js';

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
        const token = emitirToken(usuario);

        const { password, version_sesion, ...userSinPassword } = usuario;
        return { user: userSinPassword, token };
    }

    /** Cambia la contraseña propia, cierra las demás sesiones y devuelve un token nuevo. */
    static async cambiarPassword(usuarioId: string, actual: string, nueva: string) {
        const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
        if (!usuario) throw new NotFoundError('Usuario');
        // 422 y no 401: un error al escribirla no debe cerrar la sesión en la web
        if (!(await bcrypt.compare(actual, usuario.password))) {
            throw new ValidationError('La contraseña actual no es correcta');
        }
        if (nueva === actual) throw new ValidationError('La nueva contraseña debe ser distinta');
        if (contieneCorreo(nueva, usuario.email)) {
            throw new ValidationError('La contraseña no debe contener tu correo');
        }

        const actualizado = await prisma.usuario.update({
            where: { id: usuarioId },
            data: {
                password: await hashearPassword(nueva),
                debe_cambiar_password: false,
                version_sesion: { increment: 1 },
            },
        });
        invalidarSesionesDeUsuario(usuarioId, 'CONTRASENA_CAMBIADA');
        return { token: emitirToken(actualizado) };
    }
}
