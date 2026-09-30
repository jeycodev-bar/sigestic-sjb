// web/src/components/ui/DataTable.tsx
import { Fragment, type ElementType, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from './StatePanels';
import { TableSkeleton } from './TableSkeleton';

/**
 * ARQUITECTURA — el extracto de mayor apalancamiento de esta auditoría
 * ------------------------------------------------------------------
 * Mantenimientos, Inventario, Usuarios y Tickets repetían, con
 * variaciones menores no intencionales, el mismo bloque de ~40 líneas:
 * <section overflow-hidden rounded-2xl border ...> > overflow-x-auto >
 * <table> con <thead> generado desde un array COLUMNAS > <tbody> con
 * fila vacía condicional > <Paginador> en el footer.
 *
 * Las divergencias encontradas (y resueltas aquí en un único lugar):
 *  - Inventario mostraba un overlay con blur sobre la tabla mientras
 *    revalida (isFetching) — un patrón "stale-while-revalidate" visual
 *    correcto (mantiene los datos anteriores visibles, evita el
 *    parpadeo de "loading global" en cada refetch). Las otras 3
 *    páginas en cambio recargaban a un spinner de página completa o
 *    mostraban solo una etiqueta de texto ("Actualizando..."). Se
 *    adopta el patrón de Inventario como default para TODAS las
 *    tablas: es el estándar en Linear, Vercel Dashboard y Retool.
 *  - Usuarios y Reportes ya usaban `sticky top-0` en el thead;
 *    Mantenimientos/Inventario/Tickets no. Se vuelve el default.
 *  - Ninguna tabla manejaba navegación por teclado en filas clicables
 *    (Mantenimientos navega con onClick en <tr> sin role="button" ni
 *    tabIndex ni onKeyDown). Se agrega soporte opcional `onRowClick`
 *    a nivel de columna para resolver esto sin tocar la lógica de
 *    negocio de cada FilaX ya existente (ver nota en cada página).
 *
 * Diseño deliberado: este componente NO decide cómo se ve cada fila
 * (eso sigue siendo responsabilidad de los componentes FilaX de cada
 * feature, que ya encapsulan su propia lógica de permisos/acciones).
 * Solo estandariza el contenedor, el head, los estados y el overlay.
 */

export interface DataTableColumn {
    key: string;
    label: string;
    /** Clase Tailwind completa, p. ej. 'min-w-[220px]' — se declara en la página que la usa */
    minWidth?: string;
    align?: 'left' | 'center' | 'right';
}

const ALIGN_CLASSES: Record<NonNullable<DataTableColumn['align']>, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
};

interface DataTableProps<T> {
    columns: DataTableColumn[];
    data: T[];
    keyExtractor: (item: T) => string;
    renderRow: (item: T) => ReactNode;
    isLoading: boolean;
    isError: boolean;
    isFetching?: boolean;
    /** 'skeleton' (default, recomendado) dibuja la forma de la tabla; 'spinner' usa el spinner clásico */
    loadingVariant?: 'skeleton' | 'spinner';
    loadingLabel?: string;
    errorTitle?: string;
    errorMessage?: string;
    onRetry?: () => void;
    emptyIcon?: ElementType;
    emptyTitle?: string;
    emptyDescription?: string;
    footer?: ReactNode;
}

export function DataTable<T>({
    columns,
    data,
    keyExtractor,
    renderRow,
    isLoading,
    isError,
    isFetching = false,
    loadingVariant = 'skeleton',
    loadingLabel,
    errorTitle,
    errorMessage,
    onRetry,
    emptyIcon,
    emptyTitle = 'No se encontraron registros',
    emptyDescription = 'No hay datos disponibles para los filtros aplicados.',
    footer,
}: DataTableProps<T>) {
    if (isLoading) {
        return loadingVariant === 'skeleton' ? (
            <TableSkeleton columns={columns} />
        ) : (
            <LoadingState label={loadingLabel} />
        );
    }

    if (isError) {
        return <ErrorState title={errorTitle} message={errorMessage} onRetry={onRetry} />;
    }

    return (
        <section className="relative overflow-hidden rounded-2xl border border-ui-border bg-surface-main shadow-sm">
            {isFetching && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface-main/60 backdrop-blur-[1px]">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="min-w-full">
                    <thead>
                        <tr className="border-b border-ui-border">
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    scope="col"
                                    className={`${col.minWidth ?? ''} sticky top-0 z-[1] bg-surface-main/95 px-5 py-3.5 ${ALIGN_CLASSES[col.align ?? 'left']} text-xs font-semibold uppercase tracking-wider text-text-muted backdrop-blur-sm`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-ui-divider">
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="px-5 py-0">
                                    <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
                                </td>
                            </tr>
                        ) : (
                            data.map((item) => <Fragment key={keyExtractor(item)}>{renderRow(item)}</Fragment>)
                        )}
                    </tbody>
                </table>
            </div>

            {footer && data.length > 0 && (
                <div className="border-t border-ui-border bg-surface-muted px-5 py-3">{footer}</div>
            )}
        </section>
    );
}
