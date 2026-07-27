import { Tooltip } from './Tooltip';

interface LabelConTooltipProps {
    htmlFor?: string;
    requerido?: boolean;
    tooltip?: string;
    tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
    children: React.ReactNode;
    className?: string;
}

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
        className={`flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1 ${className}`}
    >
        {children}
        {requerido && <span className="text-red-500" aria-hidden>*</span>}
        {tooltip && (
            <Tooltip content={tooltip} side={tooltipSide} />
        )}
    </label>
);