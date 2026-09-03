// web/src/features/tickets/hooks/useTickets.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TicketsAPI } from '../api/tickets.api';
import type {
    CreateTicketDTO,
    FiltrosTicketFrontend,
    PaginatedTicketsResult
} from '../api/tickets.api';
import type { Ticket } from '../../../types';

const TICKETS_KEY = 'tickets' as const;

// ── Hook de listado con paginación ───────────────────────────────────────────
export const useTickets = (filtros: FiltrosTicketFrontend = {}) => {
    const queryClient = useQueryClient();

    const query = useQuery<PaginatedTicketsResult>({
        // Ahora todas las listas cuelgan de ['tickets', 'lista']
        queryKey: [TICKETS_KEY, 'lista', filtros],
        queryFn: () => TicketsAPI.obtenerTodos(filtros),
        // Sin refetchInterval: el tiempo real lo cubren los websockets
        // (emitirTicketNuevo / emitirTicketActualizado invalidan este queryKey
        // desde el listener de sockets). El polling quedó obsoleto y solo
        // generaba tráfico redundante contra el servidor.
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30,
    });

    // Invalida solo las listas, protegiendo la caché de detalles
    const refetchManual = () =>
        queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });

    return { ...query, refetchManual };
};

export const useTicketDetalle = (id: string) =>
    useQuery({
        queryKey: [TICKETS_KEY, 'detalle', id],
        queryFn: () => TicketsAPI.getById(id),
        enabled: !!id,
        // Sin refetchInterval — el detalle se invalida vía websocket
        // (emitirTicketActualizado) o al volver a esta vista (staleTime).
        staleTime: 1000 * 30,
    });

// ── Helper interno de mutaciones ──────────────────────────────────────────────
function useTicketMutation<TVariables extends string | { id: string }>(
    mutationFn: (vars: TVariables) => Promise<Ticket>
) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: (_, variables) => {
            const id = typeof variables === 'string' ? variables : variables.id;
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', id] });
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
}

// ── Hooks de mutación de acciones ─────────────────────────────────────────────
export const useCreateTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateTicketDTO) => TicketsAPI.create(data),

        // TicketForm ya muestra su propio banner de error inline
        // (createTicket.isError / createTicket.error) — sin toast duplicado.
        // meta: { silentError: true },

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useTomarTicket = () =>
    useTicketMutation((id: string) => TicketsAPI.tomarTicket(id));

export const useIniciarTrabajo = () =>
    useTicketMutation((id: string) => TicketsAPI.iniciarTrabajo(id));

export const useReanudar = () =>
    useTicketMutation((id: string) => TicketsAPI.reanudar(id));

export const useAsignarTecnico = () =>
    useTicketMutation((p: { id: string; tecnico_id: string }) => TicketsAPI.asignarTecnico(p));

export const usePonerEnEspera = () =>
    useTicketMutation((p: { id: string; motivo: string }) => TicketsAPI.ponerEnEspera(p));

export const useCancelarTicket = () =>
    useTicketMutation((p: { id: string; motivo: string }) => TicketsAPI.cancelar(p));

export const useResolverTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (params: { id: string; solucion_aplicada: string }) =>
            TicketsAPI.resolverTicket(params),
        onSuccess: (_, variables) => {
            // Invalidamos en lugar de setQueryData para evitar discrepancia Ticket vs TicketDetalle
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', variables.id] });
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useCerrarTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (params: { id: string; calificacion: number; comentario?: string }) =>
            TicketsAPI.cerrarYEvaluar(params),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', variables.id] });
            queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useAgregarComentario = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { comentario: string; es_publico: boolean }) =>
            TicketsAPI.agregarComentario({ id: ticketId, ...data }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [TICKETS_KEY, 'detalle', ticketId],
            });
        },
    });
};