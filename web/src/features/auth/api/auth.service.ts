// web/src/features/auth/api/auth.services.ts
import axios from 'axios';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import type { LoginFormInputs, LoginResponse, ApiErrorPayload } from '../schemas/login.schema';

const CODIGO_DEMASIADOS_INTENTOS = 'DEMASIADOS_INTENTOS';

export class AuthError extends Error {
    segundosRestantes?: number;

    constructor(message: string, segundosRestantes?: number) {
        super(message);
        this.name = 'AuthError';
        this.segundosRestantes = segundosRestantes;
    }
}

export const authService = {
    async login(credentials: LoginFormInputs): Promise<LoginResponse> {
        try {
            const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials);

            if (!response.data.success || !response.data.data) {
                throw new Error('Respuesta inválida del servidor');
            }

            return response.data.data;
        } catch (error) {
            throw this.handleLoginError(error);
        }
    },

    handleLoginError(error: unknown): AuthError {
        if (axios.isAxiosError<ApiErrorPayload>(error)) {
            const payload = error.response?.data;
            let timeout: number | undefined;

            if (payload?.code === CODIGO_DEMASIADOS_INTENTOS) {
                const segundos = payload.details?.segundosRestantes;
                if (typeof segundos === 'number' && segundos > 0) {
                    timeout = segundos;
                }
            }

            return new AuthError(error.message, timeout);
        }

        const fallbackMessage = error instanceof Error
            ? error.message
            : 'Ocurrió un error inesperado. Revisa tu conexión.';

        return new AuthError(fallbackMessage, undefined);
    }
};