// web/src/components/ui/DetailHeaderCard.tsx
import type { ReactNode } from 'react';

/**
 * Extraído tras confirmar la misma estructura en las 3 páginas de detalle
 * (Activo, Mantenimiento, Ticket): caja gris superior con icono/avatar a
 * la izquierda (con meta arriba del título y subtítulo abajo, ambos
 * opcionales porque no todas las páginas usan los tres) y una zona de
 * estado a la derecha (badges, dropdown de acciones, o ambos).
 * El contenido de cada slot lo arma la página — este componente solo
 * fija el layout que las 3 ya compartían.
 */
interface DetailHeaderCardProps {
    icon: ReactNode;
    title: ReactNode;
    meta?: ReactNode;
    subtitle?: ReactNode;
    status: ReactNode;
}

export const DetailHeaderCard = ({ icon, title, meta, subtitle, status }: DetailHeaderCardProps) => (
    <div className="border-b border-ui-divider bg-surface-muted p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
                {icon}
                <div>
                    {meta}
                    <h1 className="text-xl font-bold leading-tight text-text-main">{title}</h1>
                    {subtitle}
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">{status}</div>
        </div>
    </div>
);