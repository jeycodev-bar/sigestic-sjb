// web/src/components/ui/LabelConTooltip.tsx
import { Tooltip } from './Tooltip';
import { Asterisk } from 'lucide-react';

interface LabelConTooltipProps {
    htmlFor?: string;
    requerido?: boolean;
    tooltip?: string;
    tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
    children: React.ReactNode;
    className?: string;
}

// Sin cambios de API: el nuevo Tooltip (Radix) conserva la firma
// (content, children, side), así que este componente no requiere ajustes.
export const LabelConTooltip = ({
    htmlFor,
    requerido = false,
    tooltip,
    tooltipSide = 'top',
    children,
    className = '',
}: LabelConTooltipProps) => (
    <label
        htmlFor={htmlFor}
        className={`flex items-center gap-1.5 text-sm font-medium text-text-main mb-1 ${className}`}
    >
        {children}
        {requerido && (
            // <span className="text-red-500" aria-hidden>
            //     *
            // </span>
            <Asterisk className="text-red-500 h-3 w-3" aria-hidden />
        )}
        {tooltip && <Tooltip content={tooltip} side={tooltipSide} />}
    </label>
);