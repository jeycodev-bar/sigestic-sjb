// web/src/components/ui/Paginador.tsx
import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { PaginationMeta } from '../../types/index';

interface PaginadorProps {
    /**
     * Metadata cruda tal como la devuelve el backend (resultado.pagination).
     * Se pasa directo, sin transformar — así el componente nunca queda
     * desincronizado del contrato real de la API.
     */
    meta: PaginationMeta | null | undefined;
    onCambiarPagina: (pagina: number) => void;
    isLoading?: boolean;
    summaryText?: string;
}

export const Paginador: React.FC<PaginadorProps> = ({
    meta,
    onCambiarPagina,
    isLoading = false,
    summaryText,
}) => {
    const paginaActual = meta?.page ?? 1;
    const limite = meta?.limit ?? 10;
    const totalRegistros = meta?.total ?? 0;
    const hasNextPage = meta?.hasNextPage ?? false;
    const hasPrevPage = meta?.hasPrevPage ?? false;
    const paginasValidadas = Math.max(1, meta?.totalPages ?? 0);

    const inicio = totalRegistros === 0 ? 0 : (paginaActual - 1) * limite + 1;
    const fin = Math.min(paginaActual * limite, totalRegistros);

    const listaPaginas = useMemo(
        () => generarMatrizPaginas(paginaActual, paginasValidadas),
        [paginaActual, paginasValidadas]
    );

    return (
        <div
            className="flex flex-col sm:flex-row items-center justify-between gap-3 min-h-[40px] w-full"
            data-testid="tabla-paginador"
        >
            {/* Sección de Estado Textual */}
            <div className="text-sm text-text-muted order-2 sm:order-1 transition-opacity duration-200 font-medium" aria-live="polite">
                {isLoading ? (
                    <span className="flex items-center gap-2 animate-pulse">
                        <div className="h-4 w-32 bg-surface-hover rounded"></div>
                    </span>
                ) : totalRegistros === 0 ? (
                    <span>No se encontraron registros.</span>
                ) : summaryText ? (
                    <span>{summaryText}</span>
                ) : (
                    <>
                        Mostrando <span className="font-semibold text-text-main">{inicio}–{fin}</span> de <span className="font-semibold text-text-main">{totalRegistros.toLocaleString()}</span> registros
                    </>
                )}
            </div>

            {/* Controles de Navegación */}
            {!isLoading && (meta?.totalPages ?? 0) > 0 && (
                <nav
                    aria-label="Navegación de tabla"
                    className="flex items-center gap-1 order-1 sm:order-2 bg-surface-main rounded-lg border border-ui-border p-1 shadow-sm"                >
                    <BtnPagina
                        onClick={() => { onCambiarPagina(1); }}
                        disabled={!hasPrevPage}
                        aria-label="Ir a la primera página"
                        title="Primera página"
                    >
                        <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                    </BtnPagina>

                    <BtnPagina
                        onClick={() => { onCambiarPagina(paginaActual - 1); }}
                        disabled={!hasPrevPage}
                        aria-label="Ir a la página anterior"
                        title="Página anterior"
                    >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </BtnPagina>

                    <div className="hidden sm:flex items-center gap-1 px-1">
                        {listaPaginas.map((itemPagina, indice) => {
                            if (itemPagina === '...') {
                                return (
                                    <span
                                        key={`ellipsis-${indice}`}
                                        className="px-2 py-1 text-sm text-text-placeholder select-none"
                                        aria-hidden="true"
                                    >
                                        …
                                    </span>
                                );
                            }

                            const esActiva = itemPagina === paginaActual;

                            return (
                                <BtnPagina
                                    key={`page-${itemPagina}`}
                                    onClick={() => { onCambiarPagina(itemPagina); }}
                                    activa={esActiva}
                                    aria-current={esActiva ? 'page' : undefined}
                                    aria-label={esActiva ? `Página ${itemPagina} actual` : `Ir a la página ${itemPagina}`}
                                >
                                    {itemPagina}
                                </BtnPagina>
                            );
                        })}
                    </div>

                    <BtnPagina
                        onClick={() => { onCambiarPagina(paginaActual + 1); }}
                        disabled={!hasNextPage}
                        aria-label="Ir a la página siguiente"
                        title="Página siguiente"
                    >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </BtnPagina>

                    <BtnPagina
                        onClick={() => { onCambiarPagina(paginasValidadas); }}
                        disabled={!hasNextPage}
                        aria-label="Ir a la última página"
                        title="Última página"
                    >
                        <ChevronsRight className="h-4 w-4" aria-hidden="true" />
                    </BtnPagina>
                </nav>
            )}
        </div>
    );
};

// ── Subcomponentes y Helpers se mantienen intactos ─────────────────────────────
interface BtnPaginaProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    activa?: boolean;
}

const BtnPagina = React.memo(({ activa = false, children, className = '', ...props }: BtnPaginaProps) => {
    const clasesBase = 'inline-flex items-center justify-center min-w-[32px] h-[32px] px-2 text-sm font-medium rounded-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed';
    const clasesEstado = activa
        ? 'bg-brand-primary/10 text-brand-primary font-bold border border-brand-primary/30'
        : 'bg-transparent text-text-muted hover:bg-surface-hover hover:text-text-main border border-transparent';

    return (
        <button {...props} className={`${clasesBase} ${clasesEstado} ${className}`}>
            {children}
        </button>
    );
});
BtnPagina.displayName = 'BtnPagina';

function generarMatrizPaginas(actual: number, total: number): (number | '...')[] {
    const umbralMaximoPaginas = 7;
    if (total <= umbralMaximoPaginas) return Array.from({ length: total }, (_, i) => i + 1);

    const paginas: (number | '...')[] = [1];
    if (actual > 3) paginas.push('...');

    const rangoInicio = Math.max(2, actual - 1);
    const rangoFin = Math.min(total - 1, actual + 1);
    for (let i = rangoInicio; i <= rangoFin; i++) paginas.push(i);

    if (actual < total - 2) paginas.push('...');
    paginas.push(total);

    return paginas;
}