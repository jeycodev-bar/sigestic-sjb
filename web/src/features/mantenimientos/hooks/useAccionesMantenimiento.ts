// web/src/features/mantenimientos/hooks/useAccionesMantenimiento.ts
import { useState } from 'react';
import { toast } from 'sonner';
import { useCambiarEstadoMantenimiento } from './useMantenimientos';

interface MantenimientoIniciable {
    id: string;
}

/**
 * Centraliza la transición "Iniciar" (PROGRAMADO → EN_EJECUCION).
 *
 * Es una acción de un solo paso (sin motivo ni fecha adicional), pero
 * igual que "tomar"/"reanudar" en tickets, exige confirmación explícita
 * antes de ejecutarse — mismo criterio: evitar que un clic accidental
 * sobre la fila dispare una transición de estado real. Antes vivía
 * duplicada, sin confirmación, en MantenimientosPage y en
 * MantenimientoDetallePage; ahora es una sola fuente de verdad para
 * ambas pantallas.
 *
 * Cancelar y Finalizar no pasan por acá — ya tienen su propio modal con
 * campos obligatorios (motivo, fecha de realización) que cumplen el
 * mismo rol de "paso de confirmación" antes de ejecutar la mutación.
 */
export function useAccionesMantenimiento() {
    const cambiarEstado = useCambiarEstadoMantenimiento();
    const [mantenimientoAIniciar, setMantenimientoAIniciar] = useState<MantenimientoIniciable | null>(null);

    const solicitarIniciar = (mantenimiento: MantenimientoIniciable) => {
        setMantenimientoAIniciar(mantenimiento);
    };

    const cancelarSolicitudIniciar = () => { setMantenimientoAIniciar(null); };

    const confirmarIniciar = () => {
        if (!mantenimientoAIniciar) return;
        cambiarEstado.mutate(
            { id: mantenimientoAIniciar.id, data: { estado: 'EN_EJECUCION' } },
            {
                onSuccess: () => {
                    toast.success('Mantenimiento iniciado');
                    setMantenimientoAIniciar(null);
                },
            }
        );
    };

    return {
        /** No-null mientras el modal de confirmación de "Iniciar" está abierto. */
        mantenimientoAIniciar,
        solicitarIniciar,
        cancelarSolicitudIniciar,
        confirmarIniciar,
        isPending: cambiarEstado.isPending,
    };
}