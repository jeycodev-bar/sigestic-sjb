// web/src/components/ui/HistorySection.tsx
/**
 * Port directo de HistorialSection — se repetía 3 veces en el mismo
 * archivo (Tickets / Mantenimientos / Traslados) con marcado idéntico.
 */
import type { ReactNode } from 'react';

interface HistorySectionProps {
    icon: ReactNode;
    title: string;
    count: number;
    emptyLabel: string;
    children: ReactNode;
}

export const HistorySection = ({ icon, title, count, emptyLabel, children }: HistorySectionProps) => (
    <section className="overflow-hidden rounded-xl border border-ui-border bg-surface-main shadow-sm">
        <div className="flex items-center gap-2 border-b border-ui-divider px-5 py-4">
            {icon}
            <h2 className="text-base font-semibold text-text-main">{title}</h2>
            <span className="ml-auto rounded-full bg-surface-muted px-2 py-0.5 text-xs text-text-muted">{count}</span>
        </div>
        {count === 0 ? (
            <p className="px-5 py-8 text-center text-sm italic text-text-placeholder">{emptyLabel}</p>
        ) : (
            <div className="divide-y divide-ui-divider">{children}</div>
        )}
    </section>
);