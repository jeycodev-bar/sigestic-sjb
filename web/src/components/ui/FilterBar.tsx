// web/src/components/ui/FilterBar.tsx
import type { ReactNode } from 'react';
import { Loader2, FilterX } from 'lucide-react';

/**
 * Qué se centraliza y qué no
 * ------------------------------------------------------------------
 * Los selects de filtro son distintos por dominio (Mantenimientos:
 * estado+tipo; Inventario: solo estado; Usuarios: rol+activo; Tickets:
 * solo estado) — forzarlos a un esquema único sería acoplar features
 * que no deberían conocerse entre sí. Lo que SÍ era idéntico en
 * sustancia entre las 4 páginas era el contenedor (rounded-2xl border
 * bg-surface-main p-4/p-5 shadow-sm flex flex-wrap) y el bloque final
 * de "limpiar filtros" + "sincronizando…", con solo el texto del label
 * variando (Mantenimientos: "Limpiar" · Usuarios: "Limpiar" con fondo
 * rose · Reportes: sin este bloque). Eso es lo que se extrae aquí; los
 * controles de filtro específicos se pasan como children.
 */

interface FilterBarProps {
    children: ReactNode;
    hasActiveFilters?: boolean;
    onClearFilters?: () => void;
    clearLabel?: string;
    isFetching?: boolean;
    fetchingLabel?: string;
}

export const FilterBar = ({
    children,
    hasActiveFilters = false,
    onClearFilters,
    clearLabel = 'Limpiar filtros',
    isFetching = false,
    fetchingLabel = 'Actualizando…',
}: FilterBarProps) => (
    <section
        aria-label="Filtros de búsqueda"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-ui-border bg-surface-main p-4 shadow-sm"
    >
        {children}

        {hasActiveFilters && onClearFilters && (
            <button
                onClick={onClearFilters}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-500/10 hover:text-rose-700"
                title={clearLabel}
            >
                <FilterX className="h-4 w-4" />
                {clearLabel}
            </button>
        )}

        {isFetching && (
            <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-brand-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {fetchingLabel}
            </span>
        )}
    </section>
);
