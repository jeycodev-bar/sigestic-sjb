// web/src/components/ui/BackLink.tsx
/**
 * Extraído de ActivoDetallePage ("Volver al inventario"). Patrón universal
 * de navegación hacia atrás en páginas de detalle — se usa con el label
 * dinámico que ya viaja en el estado de navegación (`fromLabel` en
 * OrigenNavegacion/TicketOrigenNavegacion), así que sirve tal cual para
 * cualquier futura página de detalle que reciba ese mismo estado.
 */
import { ArrowLeft } from 'lucide-react';

interface BackLinkProps {
    label: string;
    onClick: () => void;
}

export const BackLink = ({ label, onClick }: BackLinkProps) => (
    <button
        onClick={onClick}
        className="group flex items-center gap-1.5 text-sm text-text-muted transition-colors hover:text-text-main"
    >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        {label}
    </button>
);