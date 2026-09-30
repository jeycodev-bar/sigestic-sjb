// web/src/features/inventario/inventario.presentation.ts
/**
 * ESTADO_ACTIVO_CONFIG vivía duplicado en InventarioPage.tsx (con ícono,
 * para el badge de tabla y la tarjeta de estadística) y en
 * ActivoDetallePage.tsx (con `indicator` para el punto de color del
 * header, sin ícono). Con `Tone` unificado (ver tokens.ts) y el prop
 * `dot` de Badge, un solo config cubre los tres usos.
 */
import { FileBadge, FolderCog, Warehouse, BanknoteX } from 'lucide-react';
import type { StatusConfigEntry } from '../../components/ui';
import type { EstadoActivo } from './api/inventario.api';

// Los 4 estados de un activo SIEMPRE traen ícono (a diferencia de otros
// configs que comparten StatusConfigEntry, como tickets/prioridades, donde
// el ícono es legítimamente opcional) — este tipo lo hace explícito sin
// tocar el tipo compartido ni afectar a esos otros configs.
type StatusConfigConIconoObligatorio = Omit<StatusConfigEntry, 'icon'> &
    Required<Pick<StatusConfigEntry, 'icon'>>;

export const ESTADO_ACTIVO_CONFIG: Record<EstadoActivo, StatusConfigConIconoObligatorio> = {
    OPERATIVO: { label: 'Operativo', tone: 'emerald', icon: FileBadge },
    EN_MANTENIMIENTO: { label: 'En mantenimiento', tone: 'amber', icon: FolderCog },
    EN_ALMACEN: { label: 'En almacén', tone: 'neutral', icon: Warehouse },
    DE_BAJA: { label: 'De baja', tone: 'rose', icon: BanknoteX },
};