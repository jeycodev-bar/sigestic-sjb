// web/src/features/tickets/components/VincularActivoModal.tsx
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { TicketsAPI } from '../api/tickets.api';
import { useActivosSelector, useActivosPorArea } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';

const useVincularActivo = (ticketId: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (activoId: string | null) => TicketsAPI.vincularActivo({ ticketId, activoId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tickets', 'detalle', ticketId] });
        },
    });
};

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticketId: string;
    areaId: string;
}

export const VincularActivoModal = ({ isOpen, onClose, ticketId, areaId }: Props) => {
    const vincular = useVincularActivo(ticketId);
    const { data: todosLosActivos = [], isLoading } = useActivosSelector(isOpen);
    const activosDelArea = useActivosPorArea(todosLosActivos, areaId);

    const [activoId, setActivoId] = useState<string>('');

    const handleClose = () => {
        setActivoId('');
        onClose();
    };

    const handleConfirmar = () => {
        vincular.mutate(activoId || null, {
            onSuccess: () => { toast.success(activoId ? 'Equipo vinculado al ticket' : 'Equipo desvinculado'); handleClose(); },
        });
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo="Vincular equipo al ticket" icono={Monitor}>
            <div className="p-5 space-y-4">
                <p className="text-sm text-text-muted">
                    Selecciona el equipo que está involucrado en esta incidencia. Se muestran los equipos operativos del área que originó el ticket.
                </p>

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-text-muted">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span className="text-sm">Cargando equipos...</span>
                    </div>
                ) : (
                    <div>
                        <label className="block text-sm font-medium text-text-muted mb-1">Equipo</label>
                        <select
                            value={activoId}
                            onChange={(e) => setActivoId(e.target.value)}
                            className="block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary"
                        >
                            <option value="">Sin equipo específico</option>
                            {activosDelArea.map((a) => (
                                <option key={a.id} value={a.id}>[{a.codigo_patrimonial}] {a.marca} {a.modelo}</option>
                            ))}
                        </select>
                        {activosDelArea.length === 0 && (
                            <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                                No hay equipos operativos registrados en el área de este ticket.
                            </p>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={vincular.isPending}
                        className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmar}
                        disabled={vincular.isPending}
                        className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                    >
                        {vincular.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Confirmar
                    </button>
                </div>
            </div>
        </ModalShell>
    );
};