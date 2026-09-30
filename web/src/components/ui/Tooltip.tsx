// web/src/components/ui/Tooltip.tsx
/* eslint-disable react-refresh/only-export-components -- reexporta primitivas
 * de Radix (TooltipPrimitive.Provider/Root/Trigger) por reasignación; ver la
 * misma nota en Dialog.tsx. */
import * as React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { Info } from 'lucide-react';
import { cn } from './../../lib/cn';

/**
 * Tooltip sobre @radix-ui/react-tooltip.
 *
 * IMPORTANTE: requiere un único `TooltipProvider` en la raíz del árbol
 * (por ejemplo en App.tsx, envolviendo <AppRouter />). Sin el Provider,
 * cada Tooltip individual funciona igual mediante fallback, pero se pierde
 * el `delayDuration` global compartido entre todos los tooltips de la app
 * (comportamiento estándar: el primer hover tarda el delay completo, los
 * subsiguientes en la misma sesión de puntero son instantáneos).
 *
 * export const App = () => (
 *   <TooltipProvider delayDuration={200}>
 *     ...
 *   </TooltipProvider>
 * );
 */
export const TooltipProvider = TooltipPrimitive.Provider;
export const TooltipRoot = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export const TooltipContent = React.forwardRef<
    React.ComponentRef<typeof TooltipPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, children, ...props }, ref) => (
    <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
                'z-50 max-w-[260px] select-none rounded-lg bg-slate-700 px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-lg',
                'data-[state=delayed-open]:animate-fadeInScale',
                className,
            )}
            {...props}
        >
            {children}
            <TooltipPrimitive.Arrow className="fill-slate-700" />
        </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

interface TooltipProps {
    content: React.ReactNode;
    children?: React.ReactNode;
    side?: 'top' | 'bottom' | 'left' | 'right';
    /** Override puntual del delay global del Provider para este tooltip. */
    delayDuration?: number;
}

export const Tooltip = ({ content, children, side = 'top', delayDuration }: TooltipProps) => (
    <TooltipRoot delayDuration={delayDuration}>
        <TooltipTrigger asChild>
            {children ?? (
                <button
                    type="button"
                    className="inline-flex cursor-help items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-primary"
                    aria-label="Más información"
                >
                    <Info className="h-3.5 w-3.5 text-text-muted transition-colors hover:text-brand-primary" />
                </button>
            )}
        </TooltipTrigger>
        <TooltipContent side={side}>{content}</TooltipContent>
    </TooltipRoot>
);