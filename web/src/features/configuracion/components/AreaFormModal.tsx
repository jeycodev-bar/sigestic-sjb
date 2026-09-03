// web/src/features/configuracion/components/AreaFormModal.tsx
// import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { useCrearArea, useActualizarArea, useAreas } from '../hooks/useConfiguracion';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { Area } from '../api/configuracion.api';


import { useWatch } from 'react-hook-form';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';

const MAX_DESCRIPCION = 500;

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

/** IDs de un área y todos sus descendientes — evita que el selector de
 *  "área padre" permita crear referencias circulares en la jerarquía. */
const getIdsExcluidos = (areaId: string, todasLasAreas: Area[]): Set<string> => {
    const excluidos = new Set<string>([areaId]);
    let cambiado = true;

    while (cambiado) {
        cambiado = false;
        for (const a of todasLasAreas) {
            const padreId = a.area_padre?.id;
            if (padreId && excluidos.has(padreId) && !excluidos.has(a.id)) {
                excluidos.add(a.id);
                cambiado = true;
            }
        }
    }

    return excluidos;
};

export const AreaFormModal = ({ isOpen, onClose, areaEditar }: Props) => {
    const crear = useCrearArea();
    const actualizar = useActualizarArea();
    const { data: todasLasAreas = [] } = useAreas();

    const esEdicion = !!areaEditar;
    const isPending = esEdicion ? actualizar.isPending : crear.isPending;

    // const { register, handleSubmit, formState: { errors }, reset } =
    const { register, handleSubmit, formState: { errors }, control } = //la limpieza de estado corre por cuenta de la key en el call site, no por un reset() manual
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

    const descripcionActual = useWatch({ control, name: 'descripcion' }) ?? '';

    const onSubmit = (data: FormValues) => {
        const payload = {
            nombre: data.nombre,
            codigo: data.codigo || undefined,
            descripcion: data.descripcion || undefined,
            ubicacion: data.ubicacion || undefined,
            area_padre_id: data.area_padre_id || undefined,
        };

        if (esEdicion && areaEditar) {
            actualizar.mutate(
                { id: areaEditar.id, data: payload },
                {
                    onSuccess: () => {
                        toast.success('Área actualizada', { description: payload.nombre });
                        // reset(); //la limpieza de estado corre por cuenta de la key en el call site, no por un reset() manual
                        onClose();
                    },
                }
            );
        } else {
            crear.mutate(payload, {
                onSuccess: () => {
                    toast.success('Área creada', { description: payload.nombre });
                    // reset();  //la limpieza de estado corre por cuenta de la key en el call site, no por un reset() manual
                    onClose();
                },
            });
        }
    };

    // Excluye el área actual y TODOS sus descendientes — previene ciclos
    const idsExcluidos = areaEditar ? getIdsExcluidos(areaEditar.id, todasLasAreas) : new Set<string>();
    const areasDisponibles = todasLasAreas.filter((a) => !idsExcluidos.has(a.id) && a.activo);

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
        } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`;

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titulo={esEdicion ? 'Editar Área' : 'Nueva Área'}
            maxWidth="max-w-lg"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-text-muted">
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
                        <label className="block text-sm font-medium text-text-muted">Código</label>
                        <input {...register('codigo')} placeholder="Ej. GM-001" className={inputClass(false)} />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-muted">Ubicación</label>
                        <input {...register('ubicacion')} placeholder="Ej. Piso 2, Oficina 204" className={inputClass(false)} />
                    </div>

                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-text-muted">
                            Área padre <span className="text-text-placeholder font-normal">(jerarquía)</span>
                        </label>
                        <select {...register('area_padre_id')} className={inputClass(false)}>
                            <option value="">Ninguna (área raíz)</option>
                            {areasDisponibles.map((a) => (
                                <option key={a.id} value={a.id}>{a.nombre}</option>
                            ))}
                        </select>
                        <p className="mt-1 text-xs text-text-placeholder">
                            Selecciona si esta área depende de otra (ej. Subgerencia → Gerencia)
                        </p>
                    </div>

                    {/* <div className="col-span-2">
                        <label className="block text-sm font-medium text-text-muted">Descripción</label>
                        <textarea
                            {...register('descripcion')}
                            rows={2}
                            placeholder="Funciones o descripción del área..."
                            className={inputClass(false)}
                        />
                    </div> */}
                    <div className="col-span-2">
                        <CampoTextoConContador
                            id="descripcion"
                            label="Descripción"
                            maxLength={MAX_DESCRIPCION}
                            valorActual={descripcionActual}
                            error={errors.descripcion?.message}
                            rows={2}
                            placeholder="Funciones o descripción del área..."
                            registration={register('descripcion')}
                        />
                    </div>
                </div>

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
                        {esEdicion ? 'Guardar cambios' : 'Crear área'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};