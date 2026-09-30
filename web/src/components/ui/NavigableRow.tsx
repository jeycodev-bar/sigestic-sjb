// web/src/components/ui/NavigableRow.tsx
/**
 * Las filas de "Historial de Tickets" y "Historial de Mantenimientos" en
 * ActivoDetallePage repetían, idéntico, el trío role="button" + tabIndex
 * + onKeyDown para hacer accesible por teclado un <div> clicable (esto
 * es de lista, no de tabla — DataTable ya resuelve el caso tabla).
 */
import type { KeyboardEvent, ReactNode } from 'react';

interface NavigableRowProps {
    onNavigate: () => void;
    ariaLabel: string;
    children: ReactNode;
    className?: string;
}

export const NavigableRow = ({ onNavigate, ariaLabel, children, className = '' }: NavigableRowProps) => {
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigate();
        }
    };

    return (
        <div
            onClick={onNavigate}
            onKeyDown={handleKeyDown}
            role="button"
            tabIndex={0}
            aria-label={ariaLabel}
            className={`cursor-pointer transition-colors hover:bg-surface-rowHover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary ${className}`}
        >
            {children}
        </div>
    );
};