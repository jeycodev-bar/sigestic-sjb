// web/src/features/dashboard/components/DashboardHeader.tsx
import { RefreshCw, Wifi } from 'lucide-react';
import { formatearHora } from '../../../utils/formato.util';

interface Props {
    nombre: string;
    rol: 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';
    isFetching: boolean;
    dataUpdatedAt: number | undefined;
    onRefetch: () => void;
}

const DESCRIPCION_ROL: Record<Props['rol'], string> = {
    SOLICITANTE: 'Resumen de todas tus incidencias registradas',
    TECNICO: 'Tu estado de trabajo en tiempo real',
    ADMINISTRADOR: 'Panel de control — estado actual del sistema',
};

export const DashboardHeader = ({ nombre, rol, isFetching, dataUpdatedAt, onRefetch }: Props) => (
    <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
            <h1 className="text-2xl font-bold text-text-main">Bienvenido, {nombre}</h1>
            <p className="text-sm text-text-muted mt-0.5">{DESCRIPCION_ROL[rol]}</p>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
                {isFetching ? (
                    <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-brand-primary" />
                        <span className="text-brand-primary">Actualizando...</span>
                    </>
                ) : (
                    <>
                        <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Actualizado a las {dataUpdatedAt ? formatearHora(new Date(dataUpdatedAt)) : '—'}</span>
                    </>
                )}
            </div>
            <button
                onClick={onRefetch}
                disabled={isFetching}
                title="Actualizar ahora"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-muted border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
            >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Actualizar
            </button>
        </div>
    </div>
);