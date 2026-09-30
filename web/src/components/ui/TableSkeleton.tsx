// web/src/components/ui/TableSkeleton.tsx
import type { DataTableColumn } from './DataTable';

/**
 * ADICIÓN JUSTIFICADA (no existía en ninguna de las 6 páginas)
 * ------------------------------------------------------------------
 * Las 6 páginas mostraban, en la carga inicial, un <Loader2> centrado
 * dentro de una caja de altura fija (h-48/h-64). Es el patrón más
 * simple, pero en tablas de referencia enterprise (Linear, GitHub PRs,
 * Vercel Dashboard, Notion) la carga inicial de una tabla se resuelve
 * con un "skeleton" que dibuja la forma de las filas por venir:
 *  - Comunica de inmediato la estructura de columnas (el usuario ya
 *    sabe qué va a leer antes de que llegue el dato).
 *  - Elimina el salto de layout (CLS) entre "caja de spinner de 256px"
 *    y "tabla real de N filas de alto variable".
 *  - Se percibe más rápido que un spinner aunque tarde lo mismo
 *    (efecto documentado de percepción de latencia con contenido
 *    progresivo vs. indicadores indeterminados).
 *
 * Se mantiene deliberadamente simple: barras grises con animate-pulse
 * del ancho aproximado de cada columna, usando los mismos minWidth
 * que ya declara cada página en su array de columnas — cero
 * configuración adicional para quien migre una tabla existente.
 */

interface TableSkeletonProps {
    columns: DataTableColumn[];
    rows?: number;
}

const ALIGN_JUSTIFY: Record<NonNullable<DataTableColumn['align']>, string> = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
};

export const TableSkeleton = ({ columns, rows = 6 }: TableSkeletonProps) => (
    <section className="overflow-hidden rounded-2xl border border-ui-border bg-surface-main shadow-sm">
        <div className="overflow-x-auto">
            <table className="min-w-full">
                <thead>
                    <tr className="border-b border-ui-border">
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                className={`${col.minWidth ?? ''} px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-text-muted`}
                            >
                                {col.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-ui-divider">
                    {Array.from({ length: rows }).map((_, rowIndex) => (
                        <tr key={rowIndex}>
                            {columns.map((col) => (
                                <td key={col.key} className={`${col.minWidth ?? ''} px-5 py-4`}>
                                    <div className={`flex ${ALIGN_JUSTIFY[col.align ?? 'left']}`}>
                                        <div
                                            className="h-4 animate-pulse rounded bg-surface-muted"
                                            style={{ width: `${55 + ((rowIndex * 13 + columns.indexOf(col) * 7) % 35)}%` }}
                                        />
                                    </div>
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </section>
);
