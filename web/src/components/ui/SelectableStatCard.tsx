// web/src/components/ui/SelectableStatCard.tsx
import type { ElementType, ReactNode } from 'react';
import { TONE_ICON_BOX, type Tone } from './tokens';

/**
 * Vuelve a su forma original: tarjeta SELECCIONABLE (Inventario filtra
 * por estado, Reportes elige tipo de reporte). `subtitle`/`badge`/`alert`
 * que le había agregado en el turno pasado eran necesidades exclusivas
 * del dashboard, que nunca selecciona ni clickea esta tarjeta — vivían acá
 * por conveniencia, no por pertenecer. Ahora viven en StatCard, que es su
 * dueño real.
 */
export type StatCardTone = Tone;

const TONE_BORDER_SELECTED: Record<StatCardTone, string> = {
    brand: 'border-brand-primary ring-brand-primary/15',
    neutral: 'border-ui-border ring-ui-border/30',
    emerald: 'border-emerald-500 ring-emerald-500/15',
    amber: 'border-amber-500 ring-amber-500/15',
    rose: 'border-rose-500 ring-rose-500/15',
    indigo: 'border-indigo-500 ring-indigo-500/15',
    blue: 'border-blue-500 ring-blue-500/15',
    orange: 'border-orange-500 ring-orange-500/15',
    yellow: 'border-yellow-500 ring-yellow-500/15',
};

interface SelectableStatCardProps {
    icon: ElementType;
    label: string;
    tone?: StatCardTone;
    selected?: boolean;
    onClick?: () => void;
    variant?: 'metric' | 'descriptive';
    value?: ReactNode;
    description?: string;
    className?: string;
}

export const SelectableStatCard = ({
    icon: Icon,
    label,
    tone = 'brand',
    selected = false,
    onClick,
    variant = 'metric',
    value,
    description,
    className = '',
}: SelectableStatCardProps) => {
    const interactive = !!onClick;

    const containerClassName = `
        flex items-start gap-3 rounded-2xl border-2 p-4 text-left shadow-sm transition-all
        bg-surface-main
        ${selected ? `${TONE_BORDER_SELECTED[tone]} ring-4` : 'border-transparent hover:border-ui-border hover:shadow-md'}
        ${interactive ? 'cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary' : ''}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    const content = (
        <>
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONE_ICON_BOX[tone]}`}>
                <Icon className="h-6 w-6" aria-hidden />
            </div>

            {variant === 'metric' ? (
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">{label}</p>
                    <p className="text-3xl font-bold tabular-nums text-text-main">{value}</p>
                </div>
            ) : (
                <div className="min-w-0">
                    <p className="mb-1 text-base font-bold text-text-main">{label}</p>
                    {description && <p className="text-xs leading-relaxed text-text-muted">{description}</p>}
                </div>
            )}
        </>
    );

    if (interactive) {
        return (
            <button type="button" onClick={onClick} aria-pressed={selected} className={containerClassName}>
                {content}
            </button>
        );
    }

    return <div className={containerClassName}>{content}</div>;
};