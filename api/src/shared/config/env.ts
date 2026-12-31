// api/src/shared/config/env.ts
import { z } from 'zod';

// El correo es opcional: una variable vacía (p. ej. "SMTP_PORT=") equivale a no definirla
function opcional<T extends z.ZodType>(esquema: T) {
    return z.preprocess((valor) => (valor === '' ? undefined : valor), esquema.optional());
}

const envSchema = z.object({
    // Base de datos
    DATABASE_URL: z.url('DATABASE_URL debe ser una URL válida'),

    // Autenticación
    JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres para ser seguro'),

    // Servidor
    PORT: z.coerce.number().int().positive().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // URL del Frontend (Soluciona el error en socketServer.ts)
    FRONTEND_URL: z.url('FRONTEND_URL debe ser una URL válida').default('http://localhost:5173'),

    // Proxies inversos delante de la API (nginx, balanceador)
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    // Colas (Redis)
    REDIS_URL: z.url('REDIS_URL debe ser una URL válida').default('redis://localhost:6379'),

    // Email (Preparamos para el mailer)
    // Email — genuinamente opcional. Sin valores placeholder que aparenten
    // una configuración real: si no están presentes en .env, quedan
    // `undefined`, y el sistema debe tratar eso como "SMTP no configurado",
    // no simular una conexión válida hacia un correo/host que no existe.
    SMTP_HOST: opcional(z.string()),
    SMTP_PORT: opcional(z.coerce.number().int().positive()),
    SMTP_USER: opcional(z.string()),
    SMTP_PASS: opcional(z.string()),
    SMTP_FROM: opcional(z.string()),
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

/** Única definición de "hay correo". Sin ella, los avisos quedan solo en la aplicación. */
export const correoHabilitado = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
