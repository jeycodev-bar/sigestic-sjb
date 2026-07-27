// web/src/features/inventario/TrasladoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, ArrowRightLeft } from 'lucide-react';
import { useRegistrarTraslado } from '../hooks/useInventario';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import type { Activo } from '../../../types';

const trasladoSchema = z.object({
    destino_area_id: z.string().min(1, 'Selecciona el área destino'),
    motivo: z.string().min(10, 'El motivo debe tener al menos 10 caracteres'),
});

type TrasladoFormInputs = z.infer<typeof trasladoSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    activo: Activo | null;
}

export const TrasladoModal = ({ isOpen, onClose, activo }: Props) => {
    const registrarTraslado = useRegistrarTraslado();
    const { data: areas } = useAreas();

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<TrasladoFormInputs>({ resolver: zodResolver(trasladoSchema) });

    if (!isOpen || !activo) return null;

    const onSubmit = (data: TrasladoFormInputs) => {
        registrarTraslado.mutate(
            { activoId: activo.id, data },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    const areasDestino = areas?.filter((a) => a.id !== activo.area_id) ?? [];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex justify-between items-center p-5 border-b">
                    <div className="flex items-center gap-2">
                        <ArrowRightLeft className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">Registrar Traslado</h3>
                    </div>
                    <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5">
                    {/* Info del activo */}
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-xs font-medium text-blue-700 uppercase tracking-wide mb-1">
                            Activo a trasladar
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                            [{activo.codigo_patrimonial}] {activo.marca} {activo.modelo}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Área actual: <span className="font-medium">{activo.area?.nombre ?? '—'}</span>
                        </p>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Área destino <span className="text-red-500">*</span>
                            </label>
                            <select
                                {...register('destino_area_id')}
                                className={`block w-full rounded-md border ${errors.destino_area_id ? 'border-red-500' : 'border-gray-300'} py-2 px-3 text-sm`}
                            >
                                <option value="">Seleccionar área...</option>
                                {areasDestino.map((a) => (
                                    <option key={a.id} value={a.id}>{a.nombre}</option>
                                ))}
                            </select>
                            {errors.destino_area_id && (
                                <p className="mt-1 text-xs text-red-500">{errors.destino_area_id.message}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Motivo del traslado <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                {...register('motivo')}
                                rows={3}
                                placeholder="Justificación del traslado..."
                                className={`block w-full rounded-md border ${errors.motivo ? 'border-red-500' : 'border-gray-300'} py-2 px-3 text-sm`}
                            />
                            {errors.motivo && (
                                <p className="mt-1 text-xs text-red-500">{errors.motivo.message}</p>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-2 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={registrarTraslado.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={registrarTraslado.isPending}
                                className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70"
                            >
                                {registrarTraslado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Confirmar traslado
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};