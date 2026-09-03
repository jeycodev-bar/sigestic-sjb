// // api/src/config/env.ts
// import { z } from 'zod';

// const envSchema = z.object({
//     // Base de datos
//     DATABASE_URL: z.string().url('DATABASE_URL debe ser una URL válida'),

//     // Autenticación
//     JWT_SECRET: z
//         .string()
//         .min(32, 'JWT_SECRET debe tener al menos 32 caracteres para ser seguro'),

//     // Servidor
//     PORT: z.coerce.number().int().positive().default(3000),
//     NODE_ENV: z
//         .enum(['development', 'production', 'test'])
//         .default('development'),

//     // Email (requerido solo en producción)
//     // SMTP_HOST: z.string().min(1, 'SMTP_HOST es requerido'),
//     // SMTP_PORT: z.coerce.number().int().positive().default(587),
//     // SMTP_USER: z.string().email('SMTP_USER debe ser un email válido'),
//     // SMTP_PASS: z.string().min(1, 'SMTP_PASS es requerido'),
//     // SMTP_FROM: z.string().email('SMTP_FROM debe ser un email válido'),
// });

// // Si falta alguna variable, el proceso termina inmediatamente con un mensaje claro.
// // Esto es "fail fast" — mejor que descubrir el problema en runtime con errores crípticos.
// const resultado = envSchema.safeParse(process.env);

// if (!resultado.success) {
//     console.error('Variables de entorno inválidas:');
//     resultado.error.issues.forEach((issue) => {
//         console.error(`   ${issue.path.join('.')}: ${issue.message}`);
//     });
//     process.exit(1);
// }

// export const env = resultado.data;










// api/src/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
    // Base de datos
    DATABASE_URL: z.string().url('DATABASE_URL debe ser una URL válida'),

    // Autenticación
    JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres para ser seguro'),

    // Servidor
    PORT: z.coerce.number().int().positive().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // URL del Frontend (Soluciona el error en socketServer.ts)
    FRONTEND_URL: z.string().url('FRONTEND_URL debe ser una URL válida').default('http://localhost:5173'),

    // Colas (Redis)
    REDIS_URL: z.string().url('REDIS_URL debe ser una URL válida').default('redis://localhost:6379'),

    // Email (Preparamos para el mailer)
    SMTP_HOST: z.string().default('smtp.gmail.com'),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: z.string().default('tu_correo@gmail.com'),
    SMTP_PASS: z.string().default('tu_contraseña_de_app'),
    SMTP_FROM: z.string().default('SIGETIC <tu_correo@gmail.com>'),
});

const resultado = envSchema.safeParse(process.env);

if (!resultado.success) {
    console.error('Variables de entorno inválidas:');
    resultado.error.issues.forEach((issue) => {
        console.error(`   ${issue.path.join('.')}: ${issue.message}`);
    });
    process.exit(1);
}

export const env = resultado.data;