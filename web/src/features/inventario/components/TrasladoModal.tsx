// web/src/features/inventario/TrasladoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, ArrowRightLeft } from 'lucide-react';
import { useRegistrarTraslado } from '../hooks/useInventario';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { Activo } from '../api/inventario.api';
import { toast } from 'sonner';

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
        registrarTraslado.mutate({ activoId: activo.id, data },
            {
                onSuccess: () => {
                    toast.success('Traslado registrado', { description: `${activo.marca} ${activo.modelo} → ${areasDestino.find((a) => a.id === data.destino_area_id)?.nombre ?? ''}` });
                    reset();
                    onClose();
                }
            }
        );
    };

    const areasDestino = areas?.filter((a) => a.id !== activo.area_id) ?? [];

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo="Registrar Traslado" icono={ArrowRightLeft}>
            <div className="p-5">
                <div className="mb-4 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-1">
                        Activo a trasladar
                    </p>
                    <p className="text-sm font-semibold text-text-main">
                        [{activo.codigo_patrimonial}] {activo.marca} {activo.modelo}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                        Área actual: <span className="font-medium text-text-main">{activo.area?.nombre ?? '—'}</span>
                    </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label htmlFor="traslado-destino-area" className="block text-sm font-medium text-text-muted mb-1">
                            Área destino <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="traslado-destino-area"
                            {...register('destino_area_id')}
                            className={`block w-full rounded-md border ${errors.destino_area_id ? 'border-red-500' : 'border-ui-border'
                                } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary`}
                        >
                            <option value="">Seleccionar área...</option>
                            {areasDestino.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                        </select>
                        {errors.destino_area_id && <p className="mt-1 text-xs text-red-500">{errors.destino_area_id.message}</p>}
                    </div>

                    <div>
                        <label htmlFor="traslado-motivo" className="block text-sm font-medium text-text-muted mb-1">
                            Motivo del traslado <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="traslado-motivo"
                            {...register('motivo')}
                            rows={3}
                            placeholder="Justificación del traslado..."
                            className={`block w-full rounded-md border ${errors.motivo ? 'border-red-500' : 'border-ui-border'
                                } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary`}
                        />
                        {errors.motivo && <p className="mt-1 text-xs text-red-500">{errors.motivo.message}</p>}
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={registrarTraslado.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={registrarTraslado.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                        >
                            {registrarTraslado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Confirmar traslado
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};