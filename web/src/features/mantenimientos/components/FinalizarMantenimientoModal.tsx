// web/src/features/mantenimientos/components/FinalizarMantenimientoModal.tsx
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCambiarEstadoMantenimiento } from '../hooks/useMantenimientos';
import { ModalShell } from '../../../components/ui/ModalShell';
// import type { Mantenimiento } from '../../../types';
import type { Mantenimiento } from '../api/mantenimiento.api';
import { aInputDatetimeLocal } from '../../../utils/formato.util';
import { vacioANulo } from '../../../utils/formulario.util';

const schema = z.object({
    fecha_realizada: z.string().min(1, 'La fecha de realización es obligatoria'),
    observaciones: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    mantenimiento: Mantenimiento | null;
}

export const FinalizarMantenimientoModal = ({ isOpen, onClose, mantenimiento }: Props) => {
    const cambiarEstado = useCambiarEstadoMantenimiento();

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
            defaultValues: { fecha_realizada: aInputDatetimeLocal(new Date()) },
        });

    // Refresca "ahora" cada vez que se abre el modal — antes quedaba
    // congelado en el momento del primer mount del componente.
    useEffect(() => {
        if (!isOpen) return;
        reset({ fecha_realizada: aInputDatetimeLocal(new Date()) });
    }, [isOpen, reset]);

    if (!mantenimiento) return null;

    const onSubmit = (data: FormValues) => {
        cambiarEstado.mutate(
            {
                id: mantenimiento.id,
                data: {
                    estado: 'FINALIZADO',
                    fecha_realizada: new Date(data.fecha_realizada).toISOString(),
                    // observaciones: data.observaciones || null,
                    observaciones: vacioANulo(data.observaciones),
                },
            },
            {
                onSuccess: () => {
                    toast.success('Mantenimiento finalizado', { description: `${mantenimiento.activo.marca} ${mantenimiento.activo.modelo}` });
                    reset();
                    onClose();
                }
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo="Finalizar Mantenimiento" icono={CheckCircle2}>
            <div className="p-5">
                <div className="mb-4 p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/20">
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 uppercase tracking-wide mb-1">Equipo</p>
                    <p className="text-sm font-semibold text-text-main">
                        {mantenimiento.activo.marca} {mantenimiento.activo.modelo}
                    </p>
                    <p className="text-xs font-mono text-text-muted">{mantenimiento.activo.codigo_patrimonial}</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label htmlFor="mantenimiento-fecha-realizada" className="block text-sm font-medium text-text-muted">
                            Fecha y hora de realización <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="mantenimiento-fecha-realizada"
                            type="datetime-local"
                            {...register('fecha_realizada')}
                            className={`mt-1 block w-full rounded-md border ${errors.fecha_realizada ? 'border-red-500' : 'border-ui-border'
                                } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`}
                        />
                        {errors.fecha_realizada && <p className="mt-1 text-xs text-red-500">{errors.fecha_realizada.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="mantenimiento-observaciones" className="block text-sm font-medium text-text-muted">Observaciones post-ejecución</label>
                        <textarea
                            id="mantenimiento-observaciones"
                            {...register('observaciones')}
                            rows={3}
                            placeholder="Describe el trabajo realizado, piezas cambiadas, etc."
                            className="mt-1 block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={cambiarEstado.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={cambiarEstado.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md shadow-sm hover:brightness-110 transition-all duration-300 disabled:opacity-70"
                        >
                            {cambiarEstado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Confirmar finalización
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};