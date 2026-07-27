// web/src/features/configuracion/components/AreaFormModal.tsx
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X } from 'lucide-react';
import { useCrearArea, useActualizarArea, useAreas } from '../hooks/useConfiguracion';
import type { Area } from '../api/configuracion.api';

const schema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    codigo: z.string().max(20).optional(),
    descripcion: z.string().max(500).optional(),
    ubicacion: z.string().max(200).optional(),
    area_padre_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    areaEditar?: Area | null;
}

export const AreaFormModal = ({ isOpen, onClose, areaEditar }: Props) => {
    const crear = useCrearArea();
    const actualizar = useActualizarArea();
    const { data: todasLasAreas = [] } = useAreas();

    const esEdicion = !!areaEditar;
    const mutation = esEdicion ? actualizar : crear;

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
            defaultValues: areaEditar
                ? {
                    nombre: areaEditar.nombre,
                    codigo: areaEditar.codigo ?? '',
                    descripcion: areaEditar.descripcion ?? '',
                    ubicacion: areaEditar.ubicacion ?? '',
                    area_padre_id: areaEditar.area_padre?.id ?? '',
                }
                : {},
        });

    // Sincronizar defaultValues cuando cambia el área a editar
    useEffect(() => {
        if (areaEditar) {
            reset({
                nombre: areaEditar.nombre,
                codigo: areaEditar.codigo ?? '',
                descripcion: areaEditar.descripcion ?? '',
                ubicacion: areaEditar.ubicacion ?? '',
                area_padre_id: areaEditar.area_padre?.id ?? '',
            });
        } else {
            reset({});
        }
    }, [areaEditar, reset]);

    if (!isOpen) return null;

    const onSubmit = (data: FormValues) => {
        const payload = {
            nombre: data.nombre,
            codigo: data.codigo || undefined,
            descripcion: data.descripcion || undefined,
            ubicacion: data.ubicacion || undefined,
            area_padre_id: data.area_padre_id || undefined,
        };

        if (esEdicion) {
            (actualizar as ReturnType<typeof useActualizarArea>).mutate(
                { id: areaEditar!.id, data: payload },
                { onSuccess: () => { reset(); onClose(); } }
            );
        } else {
            (crear as ReturnType<typeof useCrearArea>).mutate(
                payload,
                { onSuccess: () => { reset(); onClose(); } }
            );
        }
    };

    // Excluir el área actual y sus sub-áreas del selector de padre
    const areasDisponibles = todasLasAreas.filter(
        (a) => a.id !== areaEditar?.id && a.activo
    );

    const isPending = mutation.isPending;

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
        } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">
                        {esEdicion ? 'Editar Área' : 'Nueva Área'}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700">
                                Nombre <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register('nombre')}
                                placeholder="Ej. Gerencia Municipal"
                                className={inputClass(!!errors.nombre)}
                            />
                            {errors.nombre && (
                                <p className="mt-1 text-xs text-red-500">{errors.nombre.message}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Código
                            </label>
                            <input
                                {...register('codigo')}
                                placeholder="Ej. GM-001"
                                className={inputClass(false)}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Ubicación
                            </label>
                            <input
                                {...register('ubicacion')}
                                placeholder="Ej. Piso 2, Oficina 204"
                                className={inputClass(false)}
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700">
                                Área padre{' '}
                                <span className="text-gray-400 font-normal">(jerarquía)</span>
                            </label>
                            <select
                                {...register('area_padre_id')}
                                className={inputClass(false)}
                            >
                                <option value="">Ninguna (área raíz)</option>
                                {areasDisponibles.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.nombre}
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-gray-400">
                                Selecciona si esta área depende de otra (ej. Subgerencia → Gerencia)
                            </p>
                        </div>

                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700">
                                Descripción
                            </label>
                            <textarea
                                {...register('descripcion')}
                                rows={2}
                                placeholder="Funciones o descripción del área..."
                                className={inputClass(false)}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70"
                        >
                            {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            {esEdicion ? 'Guardar cambios' : 'Crear área'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};