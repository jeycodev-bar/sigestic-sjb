// web/src/features/dashboard/components/DashboardSkeleton.tsx
/**
 * Reemplaza el spinner de página completa de DashboardLoadingState —
 * mismo criterio que TableSkeleton en el kit de listas: dibuja la forma
 * real del contenido en vez de un ícono girando, para no saltar de "caja
 * de 384px con un spinner" a "dashboard real de alto variable". No se
 * conoce el rol todavía en este punto (los datos no llegaron), así que
 * el skeleton es genérico: la forma que comparten las 3 vistas —
 * grid de tarjetas de métrica + tarjetas de gráfica.
 */
const Pulse = ({ className = '' }: { className?: string }) => (
    <div className={`animate-pulse rounded bg-surface-muted ${className}`} />
);

export const DashboardSkeleton = () => (
    <div className="space-y-8" aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
                <Pulse className="h-11 w-11 rounded-xl" />
                <div className="space-y-2">
                    <Pulse className="h-5 w-48" />
                    <Pulse className="h-3.5 w-64" />
                </div>
            </div>
            <Pulse className="h-8 w-40 rounded-md" />
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-start gap-4 rounded-xl border border-ui-border bg-surface-main p-5 shadow-sm">
                    <Pulse className="h-11 w-11 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                        <Pulse className="h-3 w-20" />
                        <Pulse className="h-6 w-12" />
                        <Pulse className="h-3 w-28" />
                    </div>
                </div>
            ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-ui-border bg-surface-main p-5 shadow-sm">
                    <Pulse className="mb-1 h-4 w-40" />
                    <Pulse className="mb-4 h-3 w-56" />
                    <Pulse className="h-48 w-full rounded-lg" />
                </div>
            ))}
        </div>
    </div>
);