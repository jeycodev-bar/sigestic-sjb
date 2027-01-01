// Uso: ADMIN_EMAIL=... ADMIN_NOMBRE="..." [ADMIN_PASSWORD=...] pnpm --filter api crear-admin
import 'dotenv/config';
import prisma from '#shared/config/prisma.js';
import { crearPrimerAdministrador } from '#modules/usuario/primerAdministrador.js';

try {
    const { email, passwordGenerada } = await crearPrimerAdministrador({
        email: process.env.ADMIN_EMAIL ?? '',
        nombre: process.env.ADMIN_NOMBRE ?? '',
        password: process.env.ADMIN_PASSWORD,
    });
    process.stdout.write(`Administrador creado: ${email}\n`);
    if (passwordGenerada) process.stdout.write(`Contraseña temporal (se muestra una sola vez): ${passwordGenerada}\n`);
    process.stdout.write('Deberá cambiarla en el primer acceso.\n');
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
