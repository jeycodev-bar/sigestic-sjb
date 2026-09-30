// web/src/features/mantenimientos/mantenimiento.presentation.ts
/**
 * ESTADO_CONFIG y TIPO_CONFIG de Mantenimiento vivían duplicados, con
 * los mismos labels y colores, en MantenimientosPage.tsx y en
 * ActivoDetallePage.tsx (inventario). Fuente única acá — ambos módulos
 * importan de este archivo en vez de redeclarar el Record.
 */
import type { StatusConfigEntry } from '../../components/ui';
import type { EstadoMantenimiento, TipoMantenimiento } from './api/mantenimiento.api';

export const ESTADO_MANTENIMIENTO_CONFIG: Record<EstadoMantenimiento, StatusConfigEntry> = {
    PROGRAMADO: { label: 'Programado', tone: 'blue' },
    EN_EJECUCION: { label: 'En ejecución', tone: 'amber' },
    FINALIZADO: { label: 'Finalizado', tone: 'emerald' },
    CANCELADO: { label: 'Cancelado', tone: 'rose' },
};

export const TIPO_MANTENIMIENTO_CONFIG: Record<TipoMantenimiento, StatusConfigEntry> = {
    PREVENTIVO: { label: 'Preventivo', tone: 'indigo' },
    CORRECTIVO: { label: 'Correctivo', tone: 'orange' },
};