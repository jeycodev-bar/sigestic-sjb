// web/src/hooks/useFiltrosPaginados.ts
import { useState, useCallback, useMemo, useRef } from 'react';
import { usePagination } from './usePagination';

interface OpcionesFiltrosPaginados {
    initialLimit?: number;
}

/**
 * Hook genérico y reutilizable para CUALQUIER listado paginado + filtrado
 * (tickets, activos, mantenimientos, usuarios, etc...). Es la pieza que "universaliza"
 * la paginación a nivel de UI: encapsula la regla de negocio de que
 * "cambiar un filtro siempre reinicia a la página 1" (evita listados vacíos
 * por quedarte en page=5 con un filtro que solo tiene 2 páginas).
 *
 * No conoce nada de tickets, activos, ni de la API — es 100% genérico sobre F.
 *
 * Uso:
 *   const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
 *     useFiltrosPaginados<Omit<FiltrosTicketFrontend, 'page' | 'limit'>>({}, { initialLimit: 20 });
 *
 *   useTickets(filtros); // filtros ya incluye page + limit mezclados
 */
// export function useFiltrosPaginados<F extends Record<string, unknown>>( //(ANTES->LUEGO|.>)
export function useFiltrosPaginados<F extends object>(
    filtrosBase: F,
    opciones?: OpcionesFiltrosPaginados
) {
    // Se captura una sola vez: permite pasar un objeto literal `{}` sin
    // que el caller tenga que memoizarlo con useMemo.
    const baseRef = useRef(filtrosBase);

    const [filtrosPropios, setFiltrosPropios] = useState<F>(filtrosBase);
    const pagination = usePagination({ initialLimit: opciones?.initialLimit });

    const actualizarFiltros = useCallback(
        (parcial: Partial<F> | ((prev: F) => Partial<F>)) => {
            setFiltrosPropios((prev) => ({
                ...prev,
                ...(typeof parcial === 'function' ? parcial(prev) : parcial),
            }));
            pagination.resetPage();
        },
        [pagination]
    );

    const limpiarFiltros = useCallback(() => {
        setFiltrosPropios(baseRef.current);
        pagination.resetPage();
    }, [pagination]);

    // Objeto final que se envía al hook de datos (useTickets, useActivos, etc.)
    const filtros = useMemo(
        () => ({
            ...filtrosPropios,
            page: pagination.page,
            limit: pagination.limit,
        }),
        [filtrosPropios, pagination.page, pagination.limit]
    );

    return { filtros, actualizarFiltros, limpiarFiltros, pagination };
}