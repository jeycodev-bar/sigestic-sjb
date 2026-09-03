// // web/src/config/query.ts
// import { QueryClient } from '@tanstack/react-query';

// // Configuración Enterprise para React Query
// export const queryClient = new QueryClient({
//     defaultOptions: {
//         queries: {
//             refetchOnWindowFocus: false, // No recargar la BD cada vez que el usuario cambia de pestaña
//             retry: 1,                    // Si falla una petición, intentar 1 vez más antes de mostrar error
//             staleTime: 1000 * 60 * 5,    // Considerar los datos "frescos" por 5 minutos (Caché)
//         },
//     },
// });




// web/src/config/query.ts
import { QueryClient, MutationCache } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';

// Tipado del `meta` de mutación — permite que hooks puntuales opten por
// no mostrar el toast global cuando ya tienen su propio feedback visual
// de error (ej. un banner inline en el formulario).
declare module '@tanstack/react-query' {
    interface Register {
        mutationMeta: {
            silentError?: boolean;
        };
    }
}

const extraerMensaje = (error: unknown): string =>
    error instanceof Error ? error.message : 'Ocurrió un error inesperado';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false, // No recargar la BD cada vez que el usuario cambia de pestaña
            retry: 1,                    // Si falla una petición, intentar 1 vez más antes de mostrar error
            staleTime: 1000 * 60 * 5,    // Considerar los datos "frescos" por 5 minutos (Caché)
        },
    },
    mutationCache: new MutationCache({
        onError: (error, _variables, _context, mutation) => {
            // El interceptor de axios.ts ya avisa y redirige en un 401 —
            // evita mostrar un segundo toast superpuesto a esa alerta.
            if (axios.isAxiosError(error) && error.response?.status === 401) return;

            // Opt-out explícito para mutaciones con su propio feedback inline
            // (ej. TicketForm, ImagenActivoUploader) — evita mensaje duplicado.
            if (mutation.options.meta?.silentError) return;

            toast.error('Ocurrió un error', { description: extraerMensaje(error) });
        },
    }),
});