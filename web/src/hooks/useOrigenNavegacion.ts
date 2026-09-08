// web/src/hooks/useOrigenNavegacion.ts
import { useLocation, useNavigate } from 'react-router-dom';
import type { OrigenNavegacion } from '../types/navegacion';

/**
 * Resuelve de dónde vino el usuario y expone un handler "volver" consistente
 * para cualquier página de detalle. Prioridad de resolución:
 *   1. `location.state` explícito (pasado por quien navegó hacia acá)
 *   2. Historial del navegador, si existe una entrada previa real
 *   3. El `fallback` fijo que cada página de detalle define para sí misma
 */
export function useOrigenNavegacion(fallback: OrigenNavegacion) {
    const location = useLocation();
    const navigate = useNavigate();

    const origenState = location.state as Partial<OrigenNavegacion> | null;
    const origenLabel = origenState?.fromLabel ?? fallback.fromLabel;

    const handleVolver = () => {
        if (origenState?.from) {
            navigate(origenState.from);
            return;
        }
        if (location.key !== 'default') {
            navigate(-1);
            return;
        }
        navigate(fallback.from);
    };

    return { origenLabel, handleVolver };
}