// VITE_API_URL es el ORIGEN de la API, sin /api/v1. Vacío = mismo origen que la web.
export const API_ORIGIN: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
export const API_URL = `${API_ORIGIN}/api/v1`;
export const SOCKET_URL: string = (import.meta.env.VITE_WS_URL ?? API_ORIGIN) || window.location.origin;
