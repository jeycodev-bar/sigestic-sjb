// web/src/features/configuracion/components/CategoriaFormModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { CategoriaActivo, CategoriaProblema } from '../api/configuracion.api';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import { useWatch } from 'react-hook-form';

const MAX_DESCRIPCION = 500;

const schema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    // descripcion: z.string().max(500).optional(),
    descripcion: z.string().max(MAX_DESCRIPCION, `Máximo ${MAX_DESCRIPCION} caracteres`).optional(),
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
    isOpen, onClose, variante, categoriaEditar, onSubmit, isPending,
}: Props) => {
    const esEdicion = !!categoriaEditar;

    const { register, handleSubmit, formState: { errors }, control } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
            defaultValues: {
                nombre: categoriaEditar?.nombre ?? '',
                descripcion: categoriaEditar?.descripcion ?? '',
            },
        });

    const descripcionActual = useWatch({ control, name: 'descripcion' }) ?? '';

    const titulo = esEdicion ? TITULO[variante].editar : TITULO[variante].crear;

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
        } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary transition-colors`;

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo={titulo}>
            <form onSubmit={handleSubmit((data) => { onSubmit(data); })} className="p-5 space-y-4">
                <div>
                    <label htmlFor={`categoria-${variante}-nombre`} className="block text-sm font-medium text-text-muted">
                        Nombre <span className="text-red-500">*</span>
                    </label>
                    <input
                        id={`categoria-${variante}-nombre`}
                        {...register('nombre')}
                        placeholder="Ej. Computadoras de escritorio"
                        className={inputClass(!!errors.nombre)}
                    />
                    {errors.nombre && <p className="mt-1 text-xs text-red-500">{errors.nombre.message}</p>}
                </div>

                <CampoTextoConContador
                    id="descripcion"
                    label="Descripción (opcional)"
                    maxLength={MAX_DESCRIPCION}
                    valorActual={descripcionActual}
                    error={errors.descripcion?.message}
                    rows={2}
                    placeholder="Descripción breve..."
                    registration={register('descripcion')}
                />

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={isPending}
                        className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md hover:opacity-90 disabled:opacity-70"
                    >
                        {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {esEdicion ? 'Guardar cambios' : 'Crear'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};