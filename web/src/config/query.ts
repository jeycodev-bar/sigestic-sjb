// web/src/config/query.ts
import { QueryClient } from '@tanstack/react-query';

// Configuración Enterprise para React Query
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false, // No recargar la BD cada vez que el usuario cambia de pestaña
            retry: 1,                    // Si falla una petición, intentar 1 vez más antes de mostrar error
            staleTime: 1000 * 60 * 5,    // Considerar los datos "frescos" por 5 minutos (Caché)
        },
    },
});