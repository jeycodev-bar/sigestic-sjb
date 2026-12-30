// web/src/features/tickets/hooks/useTickets.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TicketsAPI } from '../api/tickets.api';
import type {
    CreateTicketDTO,
    FiltrosTicketFrontend,
    PaginatedTicketsResult
} from '../api/tickets.api';
import type { Ticket } from '../api/tickets.api';

import type { ClasificarTicketDTO } from '@sigetic/contratos';

const TICKETS_KEY = 'tickets' as const;

// ── Hook de listado con paginación ───────────────────────────────────────────
export const useTickets = (filtros: FiltrosTicketFrontend = {}) => {
    const queryClient = useQueryClient();

    const query = useQuery<PaginatedTicketsResult>({
        queryKey: [TICKETS_KEY, 'lista', filtros],
        queryFn: () => TicketsAPI.obtenerTodos(filtros),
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
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', id] });
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
}

// ── Hooks de mutación de acciones ─────────────────────────────────────────────
export const useCreateTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateTicketDTO) => TicketsAPI.create(data),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useVincularActivo = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (activoId: string | null) =>
            TicketsAPI.vincularActivo({ ticketId, activoId }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', ticketId] });
        },
    });
};

export const useTomarTicket = () =>
    useTicketMutation((id: string) => TicketsAPI.tomarTicket(id));

export const useIniciarTrabajo = () =>
    useTicketMutation((id: string) => TicketsAPI.iniciarTrabajo(id));

export const useClasificarTicket = () =>
    useTicketMutation((p: ClasificarTicketDTO & { id: string }) => TicketsAPI.clasificar(p));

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
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', variables.id] });
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useCerrarTicket = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (params: { id: string; calificacion: number; comentario?: string }) =>
            TicketsAPI.cerrarYEvaluar(params),
        onSuccess: (_, variables) => {
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'detalle', variables.id] });
            void queryClient.invalidateQueries({ queryKey: [TICKETS_KEY, 'lista'] });
        },
    });
};

export const useAgregarComentario = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { comentario: string; es_publico: boolean }) =>
            TicketsAPI.agregarComentario({ id: ticketId, ...data }),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: [TICKETS_KEY, 'detalle', ticketId],
            });
        },
    });
};