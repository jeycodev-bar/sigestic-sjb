// web/src/components/ui/DetailField.tsx
/**
 * Generaliza CeldaDato de ActivoDetallePage. La celda "Responsable" del
 * original NO podía usar CeldaDato porque necesitaba dos cosas que
 * CeldaDato no tenía: un slot de acción junto al label (el dropdown de
 * "Modificar responsable") y contenido de más de una línea (nombre +
 * email). Se resuelven acá con `action` y un contenedor flex en vez de
 * un <p> fijo — así una sola celda sirve para valores simples Y
 * compuestos, y "Responsable" deja de ser la única celda hecha a mano.
 */
import type { ElementType, ReactNode } from 'react';

interface DetailFieldProps {
    icon: ElementType;
    label: string;
    children: ReactNode;
    action?: ReactNode;
}

export const DetailField = ({ icon: Icon, label, children, action }: DetailFieldProps) => (
    <div className="p-4">
        <div className="mb-1 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-text-muted" aria-hidden />
                <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</p>
            </div>
            {action}
        </div>
        <div className="flex min-h-[20px] flex-col justify-center text-sm font-semibold text-text-main">
            {children}
        </div>
    </div>
);