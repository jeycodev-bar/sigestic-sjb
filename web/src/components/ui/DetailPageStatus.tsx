// web/src/components/ui/DetailPageStatus.tsx
import { AlertCircle, Loader2 } from 'lucide-react';
import { BackLink } from './BackLink';

/**
 * El guard de carga/error de arriba de una página de detalle — confirmado
 * carácter por carácter igual en Activo/Mantenimiento/Ticket (spinner
 * h-8 sin caja, o AlertCircle h-12 + mensaje + volver). Distinto del
 * ErrorState/LoadingState del kit de listas: ahí sí hay una tarjeta con
 * borde porque conviven con una tabla; acá es toda la página, sin marco.
 */
interface DetailPageStatusProps {
    isLoading: boolean;
    isError: boolean;
    errorMessage: string;
    backLabel: string;
    onBack: () => void;
}

export const DetailPageStatus = ({ isLoading, errorMessage, backLabel, onBack }: DetailPageStatusProps) => {
    if (isLoading) {
        return (
            <div role="status" aria-label="Cargando" className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
            </div>
        );
    }

    return (
        <div role="alert" className="flex h-64 flex-col items-center justify-center gap-4">
            <AlertCircle className="h-12 w-12 text-rose-400" />
            <p className="text-text-muted">{errorMessage}</p>
            <BackLink label={backLabel} onClick={onBack} />
        </div>
    );
};