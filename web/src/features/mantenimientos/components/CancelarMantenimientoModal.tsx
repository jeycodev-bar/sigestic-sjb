// web/src/features/mantenimientos/components/CancelarMantenimientoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useCambiarEstadoMantenimiento } from '../hooks/useMantenimientos';
import { ModalShell } from '../../../components/ui/ModalShell';
// import type { Mantenimiento } from '../../../types';
import type { Mantenimiento } from '../api/mantenimiento.api';

const schema = z.object({
    observaciones: z
        .string()
        .min(10, 'Detalla el motivo de la cancelación (mínimo 10 caracteres)')
        .max(1000, 'Máximo 1000 caracteres'),
});

type FormValues = z.infer<typeof schema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    mantenimiento: Mantenimiento | null;
}

export const CancelarMantenimientoModal = ({ isOpen, onClose, mantenimiento }: Props) => {
    const cambiarEstado = useCambiarEstadoMantenimiento();

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<FormValues>({ resolver: zodResolver(schema) });

    if (!mantenimiento) return null;

    const onSubmit = (data: FormValues) => {
        cambiarEstado.mutate(
            {
                id: mantenimiento.id,
                data: {
                    estado: 'CANCELADO',
                    observaciones: data.observaciones,
                },
            },
            {
                onSuccess: () => {
                    toast.success('Mantenimiento cancelado', {
                        description: `${mantenimiento.activo.marca} ${mantenimiento.activo.modelo}`,
                    });
                    reset();
                    onClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo="Cancelar Mantenimiento" icono={XCircle}>
            <div className="p-5">
                <div className="mb-4 p-3 bg-rose-500/5 rounded-lg border border-rose-500/20">
                    <p className="text-xs font-medium text-rose-700 dark:text-rose-400 uppercase tracking-wide mb-1">Equipo</p>
                    <p className="text-sm font-semibold text-text-main">
                        {mantenimiento.activo.marca} {mantenimiento.activo.modelo}
                    </p>
                    <p className="text-xs font-mono text-text-muted">{mantenimiento.activo.codigo_patrimonial}</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label htmlFor="cancelar-mantenimiento-observaciones" className="block text-sm font-medium text-text-muted">
                            Motivo de la cancelación <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="cancelar-mantenimiento-observaciones"
                            {...register('observaciones')}
                            rows={3}
                            placeholder="Explica por qué se cancela este mantenimiento..."
                            className={`mt-1 block w-full rounded-md border ${errors.observaciones ? 'border-red-500' : 'border-ui-border'
                                } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-colors`}
                        />
                        {errors.observaciones && (
                            <p className="mt-1 text-xs text-red-500">{errors.observaciones.message}</p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={cambiarEstado.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Volver
                        </button>
                        <button
                            type="submit"
                            disabled={cambiarEstado.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-rose-600 rounded-md shadow-sm hover:brightness-110 transition-all duration-300 disabled:opacity-70"
                        >
                            {cambiarEstado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Confirmar cancelación
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};