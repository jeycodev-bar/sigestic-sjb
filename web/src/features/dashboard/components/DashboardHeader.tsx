// web/src/features/dashboard/components/DashboardHeader.tsx
import { LayoutDashboard } from 'lucide-react';
import { formatearHora } from '../../../utils/formato.util';
import { PageHeader, SyncStatusIndicator } from '../../../components/ui';

/**
 * FIX: el import de PageHeader apuntaba a 'components/ui/index', una
 * ruta que dejó de ser la fuente de verdad del kit compartido hace dos
 * entregas (todo vive en components/main/ desde entonces). Además, el
 * bloque Wifi/RefreshCw se reimplementaba a mano acá — es exactamente
 * SyncStatusIndicator, el mismo componente que ya usa Tickets.
 */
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
    ADMINISTRADOR: 'Panel de control, estado actual del sistema',
};

export const DashboardHeader = ({ nombre, rol, isFetching, dataUpdatedAt, onRefetch }: Props) => (
    <PageHeader
        icon={LayoutDashboard}
        title={`Bienvenido, ${nombre}`}
        description={DESCRIPCION_ROL[rol]}
        actions={
            <SyncStatusIndicator
                isFetching={isFetching}
                lastUpdatedLabel={dataUpdatedAt ? formatearHora(new Date(dataUpdatedAt)) : undefined}
                onRefresh={onRefetch}
            />
        }
    />
);