// web/src/hooks/usePagination.ts
import { useState, useCallback } from 'react';
import type { PaginationMeta } from '../types/index';

interface UsePaginationOptions {
    initialPage?: number;
    initialLimit?: number;
}

export interface PaginationControls {
    page: number;
    limit: number;
    setPage: (page: number) => void;
    /** Navega a una página, clampeada contra totalPages si se conoce (evita overshoot). */
    goToPage: (targetPage: number, totalPages?: number) => void;
    /** Reinicia a página 1. Se llama automáticamente al cambiar filtros o límite. */
    resetPage: () => void;
    /** Cambia el límite de registros por página y reinicia a página 1 (regla enterprise: evita desbordes). */
    changeLimit: (newLimit: number) => void;
}

/**
 * Hook puro de control de paginación (UI state).
 *
 * IMPORTANTE: este hook NO almacena `meta` (total, totalPages, hasNextPage...).
 * Esa información es "server state" y ya vive en el caché de React Query
 * (la respuesta de tu endpoint). Duplicarla aquí con un `useState` obliga a
 * sincronizarla manualmente con un useEffect, lo cual causa metadata
 * desactualizada durante refetch/placeholderData. La metadata SIEMPRE
 * se lee directo de `resultado.pagination` en el componente que consume
 * el hook de datos (useTickets, useUsuarios, etc.).
 */
export const usePagination = ({
    initialPage = 1,
    initialLimit = 10,
}: UsePaginationOptions = {}): PaginationControls => {
    const [page, setPage] = useState(initialPage);
    const [limit, setLimit] = useState(initialLimit);

    const goToPage = useCallback((targetPage: number, totalPages?: number) => {
        setPage((prev) => {
            const max = totalPages && totalPages > 0 ? totalPages : Number.MAX_SAFE_INTEGER;
            const clamped = Math.min(Math.max(1, targetPage), max);
            return clamped === prev ? prev : clamped;
        });
    }, []);

    const resetPage = useCallback(() => { setPage(1); }, []);

    const changeLimit = useCallback((newLimit: number) => {
        setLimit(newLimit);
        setPage(1);
    }, []);

    return { page, limit, setPage, goToPage, resetPage, changeLimit };
};

/**
 * Utilidad pura: genera el texto "Mostrando X–Y de Z registros" a partir
 * de la meta real del backend. No es un hook — no hay estado que sincronizar.
 */
export function getPaginationSummary(meta?: PaginationMeta | null): string {
    if (!meta || meta.total === 0) return 'No se encontraron registros.';
    const inicio = (meta.page - 1) * meta.limit + 1;
    const fin = Math.min(meta.page * meta.limit, meta.total);
    return `Mostrando ${inicio.toLocaleString()}–${fin.toLocaleString()} de ${meta.total.toLocaleString()} registros`;
}