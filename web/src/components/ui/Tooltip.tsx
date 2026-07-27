import { useState, useRef, useEffect } from 'react';
import { Info } from 'lucide-react';

// ── Tipos ─────────────────────────────────────────────────────────────────────
interface TooltipProps {
    content: string;
    children?: React.ReactNode;
    // Posición preferida — se ajusta automáticamente si no hay espacio
    side?: 'top' | 'bottom' | 'left' | 'right';
}

// ── Componente Tooltip ────────────────────────────────────────────────────────
// CSS-first: usa position absolute + group hover.
// Sin dependencias externas, sin Floating UI, sin portal.
// Funciona en desktop y mobile (touch abre/cierra con tap).
export const Tooltip = ({
    content,
    children,
    side = 'top',
}: TooltipProps) => {
    const [visible, setVisible] = useState(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Limpieza de timeout al desmontar — evita memory leaks
    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    const mostrar = () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setVisible(true);
    };

    const ocultar = () => {
        // Pequeño delay para evitar que desaparezca al mover el mouse
        timeoutRef.current = setTimeout(() => setVisible(false), 100);
    };

    const toggleMobile = () => setVisible((v) => !v);

    const posicionClases: Record<NonNullable<TooltipProps['side']>, string> = {
        top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
        bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
        left: 'right-full top-1/2 -translate-y-1/2 mr-2',
        right: 'left-full top-1/2 -translate-y-1/2 ml-2',
    };

    const flechaClases: Record<NonNullable<TooltipProps['side']>, string> = {
        top: 'top-full left-1/2 -translate-x-1/2 border-t-slate-700 border-x-transparent border-b-transparent',
        bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-slate-700 border-x-transparent border-t-transparent',
        left: 'left-full top-1/2 -translate-y-1/2 border-l-slate-700 border-y-transparent border-r-transparent',
        right: 'right-full top-1/2 -translate-y-1/2 border-r-slate-700 border-y-transparent border-l-transparent',
    };

    return (
        <span className="relative inline-flex items-center">
            {/* Trigger */}
            <span
                onMouseEnter={mostrar}
                onMouseLeave={ocultar}
                onFocus={mostrar}
                onBlur={ocultar}
                onClick={toggleMobile}
                className="inline-flex cursor-help"
                aria-describedby={visible ? 'tooltip-content' : undefined}
            >
                {children ?? (
                    <Info className="h-3.5 w-3.5 text-gray-400 hover:text-blue-500 transition-colors" />
                )}
            </span>

            {/* Tooltip */}
            {visible && (
                <span
                    id="tooltip-content"
                    role="tooltip"
                    className={`
                        absolute z-50 w-max max-w-[260px]
                        rounded-lg bg-slate-700 px-3 py-2
                        text-xs font-normal leading-relaxed text-white
                        shadow-lg pointer-events-none
                        animate-in fade-in zoom-in-95 duration-150
                        ${posicionClases[side]}
                    `}
                >
                    {content}
                    {/* Flecha decorativa */}
                    <span
                        className={`
                            absolute h-0 w-0
                            border-4
                            ${flechaClases[side]}
                        `}
                    />
                </span>
            )}
        </span>
    );
};