// web/src/components/ui/SyncStatusIndicator.tsx
import { Loader2, RefreshCw, Wifi } from 'lucide-react';

/**
 * ADICIÓN — generalización de un patrón que solo existía en Tickets
 * ------------------------------------------------------------------
 * TicketsPage ya resolvía esto mejor que las otras 5 páginas: un chip
 * que muestra "Sincronizando…" con spinner mientras revalida, y
 * "Actualizado HH:MM" con un ícono de wifi cuando los datos están al
 * día. Es exactamente el patrón de confianza-en-los-datos que usan
 * paneles operativos de referencia (Datadog, Grafana, Superset): la
 * persona sabe si lo que ve es reciente sin tener que refrescar a
 * ciegas. Se generaliza para que Mantenimientos, Inventario y Usuarios
 * — que hoy solo muestran "Actualizando…" sin nunca confirmar
 * frescura — lo adopten también, y se le agrega un botón de refresco
 * manual opcional (ya existía suelto en Tickets, aquí queda integrado).
 */

interface SyncStatusIndicatorProps {
    isFetching: boolean;
    /** Ya formateado por la página (formato horario/local vive en utils/formato.util, no aquí) */
    lastUpdatedLabel?: string;
    fetchingLabel?: string;
    onRefresh?: () => void;
}

export const SyncStatusIndicator = ({
    isFetching,
    lastUpdatedLabel,
    fetchingLabel = 'Sincronizando…',
    onRefresh,
}: SyncStatusIndicatorProps) => (
    <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-md bg-surface-muted px-2 py-1 text-xs font-medium text-text-muted">
            {isFetching ? (
                <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-brand-primary" />
                    <span>{fetchingLabel}</span>
                </>
            ) : (
                <>
                    <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{lastUpdatedLabel ? `Actualizado ${lastUpdatedLabel}` : 'Actualizado'}</span>
                </>
            )}
        </div>

        {onRefresh && (
            <button
                onClick={onRefresh}
                disabled={isFetching}
                title="Forzar actualización"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-ui-border text-text-muted transition-colors hover:bg-surface-hover disabled:opacity-50"
            >
                {isFetching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                )}
            </button>
        )}
    </div>
);
