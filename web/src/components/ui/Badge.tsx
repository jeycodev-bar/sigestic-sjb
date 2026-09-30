// web/src/components/ui/Badge.tsx
import type { ElementType, ReactNode } from 'react';
import type { Tone } from './tokens';

export type BadgeTone = Tone;
export type BadgeSize = 'sm' | 'md';

const TONE_CLASSES: Record<BadgeTone, string> = {
    blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    orange: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20',
    neutral: 'bg-surface-muted text-text-muted border-ui-border',
    brand: 'bg-brand-primary/10 text-brand-primary border-brand-primary/20',
    yellow: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20',
};

const DOT_TONE_CLASSES: Record<BadgeTone, string> = {
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
    emerald: 'bg-emerald-500',
    rose: 'bg-rose-500',
    indigo: 'bg-indigo-500',
    orange: 'bg-orange-500',
    neutral: 'bg-text-muted',
    brand: 'bg-brand-primary',
    yellow: 'bg-yellow-500',
};

/**
 * `sm` = badge de tabla/lista (rounded-md, compacto) — el default de siempre.
 * `md` = badge de header de página de detalle (rounded-full, más aire) —
 * confirmado en los 3 módulos de detalle (Activo/Mantenimiento/Ticket),
 * los tres usaban exactamente `px-3 py-1.5 rounded-full` a mano.
 */
const SIZE_CLASSES: Record<BadgeSize, string> = {
    sm: 'gap-1.5 px-2.5 py-1 rounded-md text-xs',
    md: 'gap-1.5 px-3 py-1.5 rounded-full text-xs',
};

interface BadgeProps {
    tone?: BadgeTone;
    size?: BadgeSize;
    icon?: ElementType;
    dot?: boolean;
    children: ReactNode;
    className?: string;
}

export const Badge = ({ tone = 'neutral', size = 'sm', icon: IconComponent, dot = false, children, className = '' }: BadgeProps) => (
    <span
        className={`inline-flex items-center border font-semibold whitespace-nowrap ${TONE_CLASSES[tone]} ${SIZE_CLASSES[size]} ${className}`}
    >
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_TONE_CLASSES[tone]}`} aria-hidden />}
        {IconComponent && <IconComponent className="h-3.5 w-3.5" aria-hidden />}
        {children}
    </span>
);

export interface StatusConfigEntry {
    label: string;
    tone: BadgeTone;
    icon?: ElementType;
}

// interface StatusBadgeProps<T extends string> {
//     status: T;
//     config: Record<T, StatusConfigEntry>;
//     hideIcon?: boolean;
//     dot?: boolean;
//     size?: BadgeSize;
// }
interface StatusBadgeProps<T extends string> {
    status: T;
    config: Partial<Record<T, StatusConfigEntry>>;
    hideIcon?: boolean;
    dot?: boolean;
    size?: BadgeSize;
}

export function StatusBadge<T extends string>({ status, config, hideIcon = false, dot = false, size = 'sm' }: StatusBadgeProps<T>) {
    const conf = config[status];
    if (!conf) return null;
    return (
        <Badge tone={conf.tone} icon={hideIcon ? undefined : conf.icon} dot={dot} size={size}>
            {conf.label}
        </Badge>
    );
}