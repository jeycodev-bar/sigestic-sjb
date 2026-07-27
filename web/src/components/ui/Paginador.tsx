// // web/src/components/ui/Paginador.tsx
// import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

// interface PaginadorProps {
//     paginaActual: number;
//     totalPaginas: number;
//     totalRegistros: number;
//     limite: number;
//     onCambiarPagina: (pagina: number) => void;
//     isLoading?: boolean;
// }

// export const Paginador = ({
//     paginaActual,
//     totalPaginas,
//     totalRegistros,
//     limite,
//     onCambiarPagina,
//     isLoading = false,
// }: PaginadorProps) => {
//     if (totalPaginas <= 0) return null;

//     const inicio = (paginaActual - 1) * limite + 1;
//     const fin = Math.min(paginaActual * limite, totalRegistros);

//     // Genera páginas visibles con elipsis — patrón estándar de paginación
//     const paginas = generarPaginas(paginaActual, totalPaginas);

//     return (
//         <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-3">
//             {/* Contador de registros */}
//             <p className="text-xs text-gray-500 order-2 sm:order-1">
//                 Mostrando{' '}
//                 <span className="font-semibold text-gray-700">{inicio}–{fin}</span>
//                 {' '}de{' '}
//                 <span className="font-semibold text-gray-700">
//                     {totalRegistros.toLocaleString()}
//                 </span>
//                 {' '}registros
//             </p>

//             {/* Controles de navegación */}
//             <div className="flex items-center gap-1 order-1 sm:order-2">
//                 {/* Primera página */}
//                 <BtnPagina
//                     onClick={() => onCambiarPagina(1)}
//                     disabled={paginaActual === 1 || isLoading}
//                     title="Primera página"
//                 >
//                     <ChevronsLeft className="h-3.5 w-3.5" />
//                 </BtnPagina>

//                 {/* Anterior */}
//                 <BtnPagina
//                     onClick={() => onCambiarPagina(paginaActual - 1)}
//                     disabled={paginaActual === 1 || isLoading}
//                     title="Página anterior"
//                 >
//                     <ChevronLeft className="h-3.5 w-3.5" />
//                 </BtnPagina>

//                 {/* Números de página con elipsis */}
//                 {paginas.map((p, i) =>
//                     p === '...' ? (
//                         <span
//                             key={`ellipsis-${i}`}
//                             className="px-2 py-1.5 text-xs text-gray-400 select-none"
//                         >
//                             …
//                         </span>
//                     ) : (
//                         <BtnPagina
//                             key={p}
//                             onClick={() => onCambiarPagina(p as number)}
//                             disabled={isLoading}
//                             activa={p === paginaActual}
//                         >
//                             {p}
//                         </BtnPagina>
//                     )
//                 )}

//                 {/* Siguiente */}
//                 <BtnPagina
//                     onClick={() => onCambiarPagina(paginaActual + 1)}
//                     disabled={paginaActual === totalPaginas || isLoading}
//                     title="Página siguiente"
//                 >
//                     <ChevronRight className="h-3.5 w-3.5" />
//                 </BtnPagina>

//                 {/* Última */}
//                 <BtnPagina
//                     onClick={() => onCambiarPagina(totalPaginas)}
//                     disabled={paginaActual === totalPaginas || isLoading}
//                     title="Última página"
//                 >
//                     <ChevronsRight className="h-3.5 w-3.5" />
//                 </BtnPagina>
//             </div>
//         </div>
//     );
// };

// // ── Subcomponente: botón de página ────────────────────────────────────────────
// interface BtnPaginaProps {
//     onClick: () => void;
//     disabled: boolean;
//     activa?: boolean;
//     title?: string;
//     children: React.ReactNode;
// }

// const BtnPagina = ({
//     onClick, disabled, activa = false, title, children,
// }: BtnPaginaProps) => (
//     <button
//         onClick={onClick}
//         disabled={disabled}
//         title={title}
//         className={`
//             inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5
//             text-xs font-medium rounded-md border transition-all
//             disabled:opacity-40 disabled:cursor-not-allowed
//             ${activa
//                 ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
//                 : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-400'
//             }
//         `}
//     >
//         {children}
//     </button>
// );

// // ── Helper: genera array de páginas con elipsis ───────────────────────────────
// // Ejemplo: [1, '...', 4, 5, 6, '...', 20]
// function generarPaginas(
//     actual: number,
//     total: number
// ): (number | '...')[] {
//     if (total <= 7) {
//         return Array.from({ length: total }, (_, i) => i + 1);
//     }

//     const paginas: (number | '...')[] = [];

//     // Siempre mostrar primera
//     paginas.push(1);

//     if (actual > 3) paginas.push('...');

//     // Ventana de 3 alrededor de la actual
//     const inicio = Math.max(2, actual - 1);
//     const fin = Math.min(total - 1, actual + 1);

//     for (let i = inicio; i <= fin; i++) paginas.push(i);

//     if (actual < total - 2) paginas.push('...');

//     // Siempre mostrar última
//     paginas.push(total);

//     return paginas;
// }















// web/src/components/ui/Paginador.tsx
import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginadorProps {
    paginaActual: number;
    totalPaginas: number;
    totalRegistros: number;
    limite: number;
    onCambiarPagina: (pagina: number) => void;
    isLoading?: boolean;
}

export const Paginador: React.FC<PaginadorProps> = ({
    paginaActual,
    totalPaginas,
    totalRegistros,
    limite,
    onCambiarPagina,
    isLoading = false,
}) => {
    // Cálculos matemáticos de rango delimitados de forma segura
    const inicio = totalRegistros === 0 ? 0 : (paginaActual - 1) * limite + 1;
    const fin = Math.min(paginaActual * limite, totalRegistros);

    const paginasValidadas = Math.max(1, totalPaginas);

    // Memorización del array de paginación para prevenir recalculos en renders del padre
    const listaPaginas = useMemo(
        () => generarMatrizPaginas(paginaActual, paginasValidadas),
        [paginaActual, paginasValidadas]
    );

    return (
        <div
            className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-3 min-h-[56px]"
            data-testid="tabla-paginador"
        >
            {/* Sección de Estado Textual (Manejo UX / Accesibilidad) */}
            <div
                className="text-xs text-gray-500 order-2 sm:order-1 transition-opacity duration-200"
                aria-live="polite"
            >
                {isLoading ? (
                    <span className="animate-pulse">Cargando registros...</span>
                ) : totalRegistros === 0 ? (
                    <span>No se encontraron registros.</span>
                ) : (
                    <>
                        Mostrando{' '}
                        <span className="font-semibold text-gray-700">{inicio}–{fin}</span>
                        {' '}de{' '}
                        <span className="font-semibold text-gray-700">
                            {totalRegistros.toLocaleString()}
                        </span>
                        {' '}registros
                    </>
                )}
            </div>

            {/* Controles de Navegación (con "">1" Solo visibles si se requiere paginar (actualmente con ">0" visible siempre) ) */}
            {!isLoading && totalPaginas > 0 && (
                <nav
                    aria-label="Navegación de tabla"
                    className="flex items-center gap-1 order-1 sm:order-2"
                >
                    <BtnPagina
                        onClick={() => onCambiarPagina(1)}
                        disabled={paginaActual === 1}
                        aria-label="Ir a la primera página"
                        title="Primera página"
                    >
                        <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </BtnPagina>

                    <BtnPagina
                        onClick={() => onCambiarPagina(paginaActual - 1)}
                        disabled={paginaActual === 1}
                        aria-label="Ir a la página anterior"
                        title="Página anterior"
                    >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </BtnPagina>

                    {listaPaginas.map((itemPagina, indice) => {
                        if (itemPagina === '...') {
                            return (
                                <span
                                    key={`ellipsis-${indice}`}
                                    className="px-2 py-1.5 text-xs text-gray-400 select-none"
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
                                onClick={() => onCambiarPagina(itemPagina)}
                                activa={esActiva}
                                aria-current={esActiva ? 'page' : undefined}
                                aria-label={esActiva ? `Página ${itemPagina} actual` : `Ir a la página ${itemPagina}`}
                            >
                                {itemPagina}
                            </BtnPagina>
                        );
                    })}

                    <BtnPagina
                        onClick={() => onCambiarPagina(paginaActual + 1)}
                        disabled={paginaActual === totalPaginas}
                        aria-label="Ir a la página siguiente"
                        title="Página siguiente"
                    >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </BtnPagina>

                    <BtnPagina
                        onClick={() => onCambiarPagina(totalPaginas)}
                        disabled={paginaActual === totalPaginas}
                        aria-label="Ir a la última página"
                        title="Última página"
                    >
                        <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </BtnPagina>
                </nav>
            )}
        </div>
    );
};

// ── Subcomponente Atómico: Botón de página (Optimizado con Memo) ──────────────
interface BtnPaginaProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    activa?: boolean;
}

const BtnPagina = React.memo(({
    activa = false,
    children,
    className = '',
    ...props
}: BtnPaginaProps) => {
    const clasesBase = 'inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5 text-xs font-medium rounded-md border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed';
    const clasesEstado = activa
        ? 'border-blue-500 bg-blue-600 text-white shadow-sm hover:bg-blue-700'
        : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-400';

    return (
        <button
            {...props}
            className={`${clasesBase} ${clasesEstado} ${className}`}
        >
            {children}
        </button>
    );
});

BtnPagina.displayName = 'BtnPagina';

// ── Helper Algorítmico Puro: Paginación con Elipsis Desplazable ────────────────
function generarMatrizPaginas(actual: number, total: number): (number | '...')[] {
    const umbralMaximoPaginas = 7;

    if (total <= umbralMaximoPaginas) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const paginas: (number | '...')[] = [];

    paginas.push(1);

    if (actual > 3) {
        paginas.push('...');
    }

    const rangoInicio = Math.max(2, actual - 1);
    const rangoFin = Math.min(total - 1, actual + 1);

    for (let i = rangoInicio; i <= rangoFin; i++) {
        paginas.push(i);
    }

    if (actual < total - 2) {
        paginas.push('...');
    }

    paginas.push(total);

    return paginas;
}