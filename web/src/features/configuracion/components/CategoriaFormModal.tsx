// web/src/features/configuracion/components/CategoriaFormModal.tsx
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X } from 'lucide-react';
import type { CategoriaActivo, CategoriaProblema } from '../api/configuracion.api';

// Schema unificado — prioridad_sugerida solo aplica a categorías de problema
const schema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    descripcion: z.string().max(500).optional(),
    prioridad_sugerida: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
});

type FormValues = z.infer<typeof schema>;

type Variante = 'activo' | 'problema';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    variante: Variante;
    categoriaEditar?: CategoriaActivo | CategoriaProblema | null;
    onSubmit: (data: FormValues) => void;
    isPending: boolean;
}

const TITULO: Record<Variante, { crear: string; editar: string }> = {
    activo: { crear: 'Nueva Categoría de Activo', editar: 'Editar Categoría de Activo' },
    problema: { crear: 'Nueva Categoría de Problema', editar: 'Editar Categoría de Problema' },
};

export const CategoriaFormModal = ({
    isOpen,
    onClose,
    variante,
    categoriaEditar,
    onSubmit,
    isPending,
}: Props) => {
    const esEdicion = !!categoriaEditar;

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
        });

    useEffect(() => {
        // Garantiza el reset con los valores correctos o vacíos al abrir el modal
        if (isOpen) {
            reset({
                nombre: categoriaEditar?.nombre ?? '',
                descripcion: categoriaEditar?.descripcion ?? '',
                prioridad_sugerida: (categoriaEditar as CategoriaProblema | undefined)
                    ?.prioridad_sugerida ?? undefined,
            });
        }
    }, [isOpen, categoriaEditar, reset]);

    if (!isOpen) return null;

    const titulo = esEdicion
        ? TITULO[variante].editar
        : TITULO[variante].crear;

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
        } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 transition-colors`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">{titulo}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit((data) => onSubmit(data))}
                    className="p-5 space-y-4"
                >
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register('nombre')}
                            placeholder="Ej. Computadoras de escritorio"
                            className={inputClass(!!errors.nombre)}
                        />
                        {errors.nombre && (
                            <p className="mt-1 text-xs text-red-500">{errors.nombre.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Descripción{' '}
                            <span className="text-gray-400 font-normal">(opcional)</span>
                        </label>
                        <textarea
                            {...register('descripcion')}
                            rows={2}
                            placeholder="Descripción breve..."
                            className={inputClass(false)}
                        />
                    </div>

                    {/* Solo visible para categorías de problema */}
                    {variante === 'problema' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Prioridad sugerida{' '}
                                <span className="text-gray-400 font-normal">(opcional)</span>
                            </label>
                            <select
                                {...register('prioridad_sugerida')}
                                className={inputClass(false)}
                            >
                                <option value="">Sin sugerencia</option>
                                <option value="BAJA">Baja</option>
                                <option value="MEDIA">Media</option>
                                <option value="ALTA">Alta</option>
                                <option value="CRITICA">Crítica</option>
                            </select>
                            <p className="mt-1 text-xs text-gray-400">
                                Se pre-seleccionará al crear un ticket de esta categoría
                            </p>
                        </div>
                    )}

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
                            {esEdicion ? 'Guardar cambios' : 'Crear'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};