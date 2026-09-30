// web/src/config/axios.ts
import axios, { type AxiosError } from 'axios';
import { toast } from 'sonner';

// Forma esperada del cuerpo de error que devuelve el backend (ver
// errorHandler.middleware.ts en api): { success: false, error: string }.
interface CuerpoErrorApi {
    success: false;
    error: string;
}

// La URL base. Lo ideal es usar variables de entorno en producción.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor de Peticiones (Request)
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        // config.headers es un AxiosHeaders siempre presente en este tipo de
        // config (nunca undefined) — el chequeo extra era redundante.
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error: AxiosError) => Promise.reject(error)
);

// Interceptor de Respuestas (Response)
api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<CuerpoErrorApi>) => {
        // Obtenemos la URL de la petición que falló
        const originalRequestUrl = error.config?.url;

        // Manejo automático de sesión expirada (SOLO si NO estamos en el login)
        if (error.response?.status === 401 && originalRequestUrl !== '/auth/login') {
            toast.warning('Tu sesión expiró', { description: 'Vuelve a iniciar sesión para continuar.' });
            localStorage.removeItem('token');
            window.location.href = '/login';
        }

        // Extractor de mensajes de error de nuestro Backend Enterprise
        // Así en los componentes solo usamos `error.message` y siempre será un texto limpio.
        error.message = error.response?.data.error ?? 'Ocurrió un error inesperado de red';

        return Promise.reject(error);
    }
);