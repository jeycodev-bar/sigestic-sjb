// // web/src/features/tickets/hooks/useTickets.ts
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import { TicketsAPI } from '../api/tickets.api';
// import type { CreateTicketDTO, FiltrosTicketFrontend } from '../api/tickets.api';
// import type { Ticket } from '../../../types';

// const TICKETS_KEY = 'tickets' as const;

// // Polling cada 15 segundos — detecta cambios de otros usuarios sin WebSockets.
// // 15s es el balance correcto para este dominio: suficientemente frecuente
// // para detectar concurrencia, sin saturar el servidor.
// const POLLING_INTERVAL = 15_000;

// export const useTickets = (filtros: FiltrosTicketFrontend = {}) => {
//     const queryClient = useQueryClient();

//     const query = useQuery({
//         queryKey: [TICKETS_KEY, filtros],
//         queryFn: () => TicketsAPI.getAll(filtros),
//         // Polling solo cuando hay datos activos — no en páginas históricas
//         refetchInterval: filtros.estado === 'CERRADO' || filtros.estado === 'CANCELADO'
//             ? false
//             // : 1000 * 15,
//             : POLLING_INTERVAL,
//         placeholderData: (prev) => prev,
//         staleTime: 1000 * 30,
//     });

//     const refetchManual = () =>
//         queryClient.invalidateQueries({ queryKey: [TICKETS_KEY] });

//     return { ...query, refetchManual };
// };

// export const useTicketDetalle = (id: string) =>
//     useQuery({
//         queryKey: [TICKETS_KEY, 'detalle', id],
//         queryFn: () => TicketsAPI.getById(id),
//         enabled: !!id,
//         // En la página de detalle, el polling es más frecuente
//         // porque el técnico o solicitante puede estar mirándola activamente
//         refetchInterval: 10_000,
//     });

// // ── Helper interno: actualización optimista ───────────────────────────────────
// // Cuando el usuario hace una acción, actualizamos la lista localmente
// // antes de que llegue la respuesta del servidor.
// // Si el servidor falla (ej: otro técnico se adelantó), React Query
// // revierte automáticamente con onError.
// function useTicketMutation<TVariables>(
//     mutationFn: (vars: TVariables) => Promise<Ticket>,
//     ticketId?: string
// ) {
//     const queryClient = useQueryClient();

//     return useMutation({
//         mutationFn,
//         // Actualización optimista: marca el ticket como "procesando" inmediatamente
//         onMutate: async () => {
//             await queryClient.cancelQueries({ queryKey: [TICKETS_KEY] });
//             const anterior = queryClient.getQueryData<Ticket[]>([TICKETS_KEY]);
//             return { anterior };
//         },
//         onError: (_err, _vars, context) => {
//             // Revertir si el servidor rechaza
//             if (context?.anterior) {
//                 queryClient.setQueryData([TICKETS_KEY], context.anterior);
//             }
//         },
//         onSettled: () => {
//             // Siempre sincronizar con el servidor al terminar
//             queryClient.invalidateQueries({ queryKey: [TICKETS_KEY] });
//             if (ticketId) {
//                 queryClient.invalidateQueries({
//                     queryKey: [TICKETS_KEY, 'detalle', ticketId],
//                 });
//             }
//         },
//     });
// }

// export const useCreateTicket = () => {
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: (data: CreateTicketDTO) => TicketsAPI.create(data),
//         onSuccess: () => {
//             queryClient.invalidateQueries({ queryKey: [TICKETS_KEY] });
//         },
//     });
// };

// export const useTomarTicket = () =>
//     useTicketMutation((id: string) => TicketsAPI.tomarTicket(id));

// export const useAsignarTecnico = (ticketId: string) =>
//     useTicketMutation(
//         (params: { id: string; tecnico_id: string }) =>
//             TicketsAPI.asignarTecnico(params),
//         ticketId
//     );

// export const useIniciarTrabajo = (ticketId: string) =>
//     useTicketMutation((id: string) => TicketsAPI.iniciarTrabajo(id), ticketId);

// export const usePonerEnEspera = (ticketId: string) =>
//     useTicketMutation(
//         (params: { id: string; motivo: string }) => TicketsAPI.ponerEnEspera(params),
//         ticketId
//     );

// export const useReanudar = (ticketId: string) =>
//     useTicketMutation((id: string) => TicketsAPI.reanudar(id), ticketId);

// // export const useResolverTicket = () =>
// //     useTicketMutation(TicketsAPI.resolverTicket);
// // Actualiza el tipo del mutationFn para que ya no incluya tiempo_atencion_min
// export const useResolverTicket = () => {
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: (params: {
//             id: string;
//             solucion_aplicada: string;
//             // tiempo_atencion_min eliminado — se calcula en el backend
//         }) => TicketsAPI.resolverTicket(params),
//         onSuccess: () => {
//             queryClient.invalidateQueries({ queryKey: [TICKETS_KEY] });
//         },
//     });
// };

// export const useCerrarTicket = () => {
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: TicketsAPI.cerrarYEvaluar,
//         onSuccess: () => {
//             queryClient.invalidateQueries({ queryKey: [TICKETS_KEY] });
//         },
//     });
// };

// export const useCancelarTicket = (ticketId: string) =>
//     useTicketMutation(
//         (params: { id: string; motivo: string }) => TicketsAPI.cancelar(params),
//         ticketId
//     );

// export const useAgregarComentario = (ticketId: string) => {
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: (data: { comentario: string; es_publico: boolean }) =>
//             TicketsAPI.agregarComentario({ id: ticketId, ...data }),
//         onSuccess: () => {
//             queryClient.invalidateQueries({
//                 queryKey: [TICKETS_KEY, 'detalle', ticketId],
//             });
//         },
//     });
// };





















// web/src/features/tickets/hooks/useTickets.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TicketsAPI } from '../api/tickets.api';
import type { CreateTicketDTO, FiltrosTicketFrontend, ResultadoPaginado } from '../api/tickets.api';
import type { Ticket } from '../../../types';

const TICKETS_KEY = 'tickets' as const;
const POLLING_INTERVAL = 15_000;

// ── Hook de listado con paginación ───────────────────────────────────────────
export const useTickets = (filtros: FiltrosTicketFrontend = {}) => {
    const queryClient = useQueryClient();

    const query = useQuery<ResultadoPaginado<Ticket>>({
        // Ahora todas las listas cuelgan de ['tickets', 'lista']
        queryKey: [TICKETS_KEY, 'lista', filtros],
        queryFn: () => TicketsAPI.getAll(filtros),
        refetchInterval:
            filtros.estado === 'CERRADO' || filtros.estado === 'CANCELADO'
                ? false
                : POLLING_INTERVAL,
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30,
    });

    // Cambiado para que SOLO invalide las listas, protegiendo la caché de detalles
    const refetchManual = () =>
        queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });

    return { ...query, refetchManual };
};

export const useTicketDetalle = (id: string) =>
    useQuery({
        queryKey: [TICKETS_KEY, 'detalle', id],
        queryFn: () => TicketsAPI.getById(id),
        enabled: !!id,
        refetchInterval: 10_000,
    });

// ── Helper interno corregido de mutaciones ────────────────────────────────────
function useTicketMutation<TVariables>(
    mutationFn: (vars: TVariables) => Promise<Ticket>,
    ticketId?: string
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn,
        onSuccess: (ticketActualizado) => {
            // En lugar de una actualización optimista ciega, usamos una "Actualización Directa"
            // Inyectamos la respuesta real del servidor directo en el detalle del ticket
            if (ticketId) {
                queryClient.setQueryData([TICKETS_KEY, 'detalle', ticketId], ticketActualizado);
            }
        },
        onSettled: () => {
            // SOLO se invalidan las listas de tickets. Los detalles abiertos NO se destruyen,
            // ya que se actualizaron en el onSuccess o se mantienen intactos.
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
}

// ── Hooks de mutación de acciones (Sin romper firmas de TicketsPage) ───────────

export const useCreateTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateTicketDTO) => TicketsAPI.create(data),
        onSuccess: () => {
            // Crear un ticket nuevo solo debe invalidar los listados
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useTomarTicket = () =>
    useTicketMutation((id: string) => TicketsAPI.tomarTicket(id));

export const useAsignarTecnico = (ticketId: string) =>
    useTicketMutation(
        (params: { id: string; tecnico_id: string }) => TicketsAPI.asignarTecnico(params),
        ticketId
    );

export const useIniciarTrabajo = (ticketId: string) =>
    useTicketMutation((id: string) => TicketsAPI.iniciarTrabajo(id), ticketId);

export const usePonerEnEspera = (ticketId: string) =>
    useTicketMutation(
        (params: { id: string; motivo: string }) => TicketsAPI.ponerEnEspera(params),
        ticketId
    );

export const useReanudar = (ticketId: string) =>
    useTicketMutation((id: string) => TicketsAPI.reanudar(id), ticketId);

export const useResolverTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (params: { id: string; solucion_aplicada: string }) =>
            TicketsAPI.resolverTicket(params),
        onSuccess: (ticketActualizado) => {
            queryClient.setQueryData([TICKETS_KEY, 'detalle', ticketActualizado.id], ticketActualizado);
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

// export const useCerrarTicket = () => {
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: TicketsAPI.cerrarYEvaluar,
//         onSuccess: (ticketActualizado) => {
//             queryClient.setQueryData([TICKETS_KEY, 'detalle', ticketActualizado.id], ticketActualizado);
//             queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
//         },
//     });
// };
export const useCerrarTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        // Envolverlo en una arrow function asegura el tipado estricto de los argumentos
        mutationFn: (params: { id: string; calificacion: number; comentario?: string }) =>
            TicketsAPI.cerrarYEvaluar(params),

        onSuccess: (ticketActualizado, variables) => {
            // Estrategia Senior: Si el backend responde con el ticket, actualizamos la caché.
            // Si el backend responde un void/undefined, invalidamos quirúrgicamente ese ID.
            if (ticketActualizado) {
                queryClient.setQueryData([TICKETS_KEY, 'detalle', variables.id], ticketActualizado);
            } else {
                queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', variables.id] });
            }

            // Invalida únicamente los listados paginados de fondo
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useCancelarTicket = (ticketId: string) =>
    useTicketMutation(
        (params: { id: string; motivo: string }) => TicketsAPI.cancelar(params),
        ticketId
    );

export const useAgregarComentario = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { comentario: string; es_publico: boolean }) =>
            TicketsAPI.agregarComentario({ id: ticketId, ...data }),
        onSuccess: () => {
            // Agregar un comentario solo altera la vista de detalle de ese ticket particular
            queryClient.invalidateQueries({
                queryKey: [TICKETS_KEY, 'detalle', ticketId],
            });
        },
    });
};