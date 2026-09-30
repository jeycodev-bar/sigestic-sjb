// web/src/features/auth/schemas/login.schema.ts
import { z } from 'zod';
import type { Usuario } from '../../usuarios/api/usuarios.api';

export const loginSchema = z.object({
    email: z.string()
        .min(1, 'El correo es requerido')
        // .pipe() solo evalúa z.email() si el .min(1) de arriba ya pasó —
        // preserva el mensaje "El correo es requerido" para campo vacío en
        // vez de que lo tape el mensaje de formato inválido.
        .pipe(z.email('Formato de correo electrónico inválido')),
    password: z.string()
        .min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export type LoginFormInputs = z.infer<typeof loginSchema>;

export interface LoginResponse {
    token: string;
    user: Usuario;
}

export interface ApiErrorPayload {
    success: false;
    error: string;
    code?: string;
    details?: {
        segundosRestantes?: number;
    };
}