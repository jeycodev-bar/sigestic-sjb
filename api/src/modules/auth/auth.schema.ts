// api/src/modules/auth/auth.schema.ts
import { z } from 'zod';

export const loginSchema = z.object({
    email: z.email('Email inválido'),
    password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type LoginDTO = z.infer<typeof loginSchema>;