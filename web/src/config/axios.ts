// web/src/config/axios.ts
import axios from 'axios';
import { toast } from 'sonner';

// La URL base. Lo ideal es usar variables de entorno en producción.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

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
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Interceptor de Respuestas (Response)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Obtenemos la URL de la petición que falló
        const originalRequestUrl = error.config?.url;

        // Manejo automático de sesión expirada
        // if (error.response?.status === 401) {

        // Manejo automático de sesión expirada (SOLO si NO estamos en el login)
        if (error.response?.status === 401 && originalRequestUrl !== '/auth/login') {
            toast.warning('Tu sesión expiró', { description: 'Vuelve a iniciar sesión para continuar.' });
            localStorage.removeItem('token');
            window.location.href = '/login';
        }

        // Extractor de mensajes de error de nuestro Backend Enterprise
        // Así en los componentes solo usamos `error.message` y siempre será un texto limpio.
        const customMessage = error.response?.data?.error || 'Ocurrió un error inesperado de red';
        error.message = customMessage;

        return Promise.reject(error);
    }
);