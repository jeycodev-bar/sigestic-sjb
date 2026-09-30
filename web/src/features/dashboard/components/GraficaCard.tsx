// web/src/features/dashboard/components/GraficaCard.tsx
import type { ReactNode } from 'react';

interface GraficaCardProps {
    titulo: string;
    descripcion: string;
    periodo: string;
    children: ReactNode;
    colSpan?: 1 | 2;
    /** Slot junto al título — usado por TrendBadge en la tarjeta de tendencia */
    headerExtra?: ReactNode;
}

export const GraficaCard = ({ titulo, descripcion, periodo, children, colSpan = 1, headerExtra }: GraficaCardProps) => (
    <div
        className={`rounded-xl border border-ui-border bg-surface-main p-5 shadow-sm transition-shadow hover:shadow-md ${colSpan === 2 ? 'lg:col-span-2' : ''}`}
    >
        <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-text-main">{titulo}</h3>
                {headerExtra}
            </div>
            <span className="flex-shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-muted">
                {periodo}
            </span>
        </div>
        <p className="mb-4 text-xs text-text-placeholder">{descripcion}</p>
        {children}
    </div>
);