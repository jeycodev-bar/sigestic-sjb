// web/src/features/mantenimientos/components/FinalizarMantenimientoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, CheckCircle2 } from 'lucide-react';
import { useCambiarEstadoMantenimiento } from '../hooks/useMantenimientos';
import type { Mantenimiento } from '../../../types';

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
            defaultValues: {
                fecha_realizada: new Date().toISOString().slice(0, 16),
            },
        });

    if (!isOpen || !mantenimiento) return null;

    const onSubmit = (data: FormValues) => {
        cambiarEstado.mutate(
            {
                id: mantenimiento.id,
                data: {
                    estado: 'FINALIZADO',
                    fecha_realizada: new Date(data.fecha_realizada).toISOString(),
                    observaciones: data.observaciones || null,
                },
            },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex items-center gap-2 p-5 border-b">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Finalizar Mantenimiento</h3>
                    <button type="button" onClick={onClose} className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5">
                    <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-100">
                        <p className="text-xs font-medium text-green-700 uppercase tracking-wide mb-1">Equipo</p>
                        <p className="text-sm font-semibold text-gray-900">
                            {mantenimiento.activo.marca} {mantenimiento.activo.modelo}
                        </p>
                        <p className="text-xs font-mono text-gray-500">
                            {mantenimiento.activo.codigo_patrimonial}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Fecha y hora de realización <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="datetime-local"
                                {...register('fecha_realizada')}
                                className={`mt-1 block w-full rounded-md border ${errors.fecha_realizada ? 'border-red-500' : 'border-gray-300'} py-2 px-3 text-sm`}
                            />
                            {errors.fecha_realizada && (
                                <p className="mt-1 text-xs text-red-500">{errors.fecha_realizada.message}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Observaciones post-ejecución
                            </label>
                            <textarea
                                {...register('observaciones')}
                                rows={3}
                                placeholder="Describe el trabajo realizado, piezas cambiadas, etc."
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 text-sm"
                            />
                        </div>
                        <div className="flex justify-end gap-3 pt-2 border-t">
                            <button type="button" onClick={onClose} disabled={cambiarEstado.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50">
                                Cancelar
                            </button>
                            <button type="submit" disabled={cambiarEstado.isPending}
                                className="flex items-center px-5 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-70">
                                {cambiarEstado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Confirmar finalización
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};