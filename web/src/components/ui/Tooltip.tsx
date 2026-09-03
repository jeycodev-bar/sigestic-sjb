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
    React.ElementRef<typeof TooltipPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, children, ...props }, ref) => (
    <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
                // Fondo fijo slate-700/white independiente del tema — intencional
                // (mismo patrón que GitHub/Linear): el tooltip debe leerse siempre
                // igual sobre cualquier contenido, sin heredar tokens de superficie.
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

/**
 * API de conveniencia — mantiene la misma firma (content, children, side)
 * que la versión anterior CSS-first, para no romper los usos existentes
 * (ej. LabelConTooltip). Internamente ahora es Radix: teclado (focus/blur),
 * touch (long-press en móvil vía Radix), posicionamiento con colisión
 * automática contra los bordes del viewport, y una sola instancia de
 * portal por tooltip en vez de posicionamiento absolute manual.
 */
export const Tooltip = ({ content, children, side = 'top', delayDuration }: TooltipProps) => (
    <TooltipRoot delayDuration={delayDuration}>
        <TooltipTrigger asChild>
            {children ?? (
                <span className="inline-flex cursor-help" tabIndex={0} aria-label="Más información">
                    <Info className="h-3.5 w-3.5 text-text-muted transition-colors hover:text-brand-primary" />
                </span>
            )}
        </TooltipTrigger>
        <TooltipContent side={side}>{content}</TooltipContent>
    </TooltipRoot>
);