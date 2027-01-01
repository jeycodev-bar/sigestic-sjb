// api/src/modules/auth/auth.schema.ts
import { passwordNueva } from '#shared/utils/password.util.js';
import { z } from 'zod';

export const loginSchema = z.object({
    email: z.email('Email inválido'),
    password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type LoginDTO = z.infer<typeof loginSchema>;

export const cambiarPasswordSchema = z.object({
    password_actual: z.string().min(1, 'Escribe tu contraseña actual').max(200),
    password_nueva: passwordNueva,
});
export type CambiarPasswordDTO = z.infer<typeof cambiarPasswordSchema>;
