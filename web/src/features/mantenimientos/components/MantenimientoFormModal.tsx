// web/src/features/mantenimientos/components/MantenimientoFormModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useCrearMantenimiento } from '../hooks/useMantenimientos';
import { useAreas, useTecnicos, useActivosSelector, useActivosPorArea } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';

const MAX_DESCRIPCION = 2000;
const MAX_OBSERVACIONES = 1000;

const schema = z.object({
    area_id: z.string().min(1, 'Selecciona un área'),
    activo_id: z.string().min(1, 'Selecciona un equipo'),
    tecnico_id: z.string().min(1, 'Selecciona un técnico'),
    tipo: z.enum(['PREVENTIVO', 'CORRECTIVO']),
    // descripcion: z.string().min(10, 'Mínimo 10 caracteres').max(2000),
    descripcion: z.string().min(10, 'Mínimo 10 caracteres').max(MAX_DESCRIPCION, `Máximo ${MAX_DESCRIPCION} caracteres`),
    fecha_programada: z.string().min(1, 'La fecha es obligatoria'),
    // observaciones: z.string().max(1000).optional(),
    observaciones: z.string().max(MAX_OBSERVACIONES, `Máximo ${MAX_OBSERVACIONES} caracteres`).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props { isOpen: boolean; onClose: () => void; }

export const MantenimientoFormModal = ({ isOpen, onClose }: Props) => {
    const crear = useCrearMantenimiento();

    const { data: areas = [], isLoading: loadingAreas } = useAreas();
    const { data: tecnicos = [], isLoading: loadingTecnicos } = useTecnicos();
    const { data: todosLosActivos = [], isLoading: loadingActivos } = useActivosSelector();

    const { register, handleSubmit, formState: { errors }, reset, control, setValue } =
        useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { tipo: 'PREVENTIVO' } });

    const areaSeleccionada = useWatch({ control, name: 'area_id' });

    const descripcionActual = useWatch({ control, name: 'descripcion' }) ?? '';
    const observacionesActual = useWatch({ control, name: 'observaciones' }) ?? '';

    const activosDelArea = useActivosPorArea(todosLosActivos, areaSeleccionada || undefined);

    const cargandoDatosBase = loadingAreas || loadingTecnicos || loadingActivos;

    const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setValue('area_id', e.target.value, { shouldValidate: true });
        setValue('activo_id', '', { shouldValidate: false });
    };

    const onSubmit = (data: FormValues) => {
        // area_id es solo para filtrar el selector de equipos en el formulario
        // — se excluye explícitamente, no va al backend.
        const { area_id: _area, ...payload } = data;
        void _area;

        crear.mutate(
            {
                ...payload,
                fecha_programada: new Date(data.fecha_programada).toISOString(),
                observaciones: data.observaciones?.trim() || undefined,
            },
            {
                onSuccess: () => {
                    toast.success('Mantenimiento programado');
                    reset();
                    onClose();
                },
            }
        );
    };

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
        } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary
        transition-colors disabled:bg-surface-muted disabled:text-text-placeholder disabled:cursor-not-allowed`;

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo="Programar Mantenimiento" maxWidth="max-w-lg">
            {cargandoDatosBase ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3">
                    <Loader2 className="h-7 w-7 text-brand-primary animate-spin" />
                    <p className="text-sm text-text-muted">Cargando datos del formulario...</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
                    <fieldset className="space-y-4">
                        <legend className="text-xs font-semibold text-text-muted uppercase tracking-wide">Equipo a mantener</legend>

                        <div>
                            <label className="block text-sm font-medium text-text-muted">
                                Área <span className="text-red-500">*</span>
                            </label>
                            <select {...register('area_id')} onChange={handleAreaChange} className={inputClass(!!errors.area_id)}>
                                <option value="">Seleccionar área...</option>
                                {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                            </select>
                            {errors.area_id && <p className="mt-1 text-xs text-red-500">{errors.area_id.message}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-text-muted">
                                Equipo <span className="text-red-500">*</span>
                            </label>
                            <select {...register('activo_id')} disabled={!areaSeleccionada} className={inputClass(!!errors.activo_id)}>
                                <option value="">
                                    {!areaSeleccionada
                                        ? 'Primero selecciona un área'
                                        : activosDelArea.length === 0
                                            ? 'No hay equipos operativos en esta área'
                                            : 'Seleccionar equipo...'}
                                </option>
                                {activosDelArea.map((a) => (
                                    <option key={a.id} value={a.id}>[{a.codigo_patrimonial}] {a.marca} {a.modelo}</option>
                                ))}
                            </select>
                            {errors.activo_id && <p className="mt-1 text-xs text-red-500">{errors.activo_id.message}</p>}
                            {areaSeleccionada && activosDelArea.length === 0 && (
                                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                                    <Info className="h-3.5 w-3.5 flex-shrink-0" />
                                    No hay activos operativos registrados en esta área
                                </div>
                            )}
                        </div>
                    </fieldset>

                    <fieldset className="space-y-4">
                        <legend className="text-xs font-semibold text-text-muted uppercase tracking-wide">Asignación</legend>
                        <div>
                            <label className="block text-sm font-medium text-text-muted">
                                Técnico responsable <span className="text-red-500">*</span>
                            </label>
                            <select {...register('tecnico_id')} className={inputClass(!!errors.tecnico_id)}>
                                <option value="">Seleccionar técnico...</option>
                                {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre} — {t.email}</option>)}
                            </select>
                            {errors.tecnico_id && <p className="mt-1 text-xs text-red-500">{errors.tecnico_id.message}</p>}
                        </div>
                    </fieldset>

                    <fieldset className="space-y-4">
                        <legend className="text-xs font-semibold text-text-muted uppercase tracking-wide">Detalles del mantenimiento</legend>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-text-muted">
                                    Tipo <span className="text-red-500">*</span>
                                </label>
                                <select {...register('tipo')} className={inputClass(false)}>
                                    <option value="PREVENTIVO">Preventivo</option>
                                    <option value="CORRECTIVO">Correctivo</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-muted">
                                    Fecha programada <span className="text-red-500">*</span>
                                </label>
                                <input type="datetime-local" {...register('fecha_programada')} className={inputClass(!!errors.fecha_programada)} />
                                {errors.fecha_programada && <p className="mt-1 text-xs text-red-500">{errors.fecha_programada.message}</p>}
                            </div>
                        </div>

                        {/* <div>
                            <label className="block text-sm font-medium text-text-muted">
                                Descripción del trabajo <span className="text-red-500">*</span>
                            </label>
                            <textarea {...register('descripcion')} rows={3} placeholder="Describe el trabajo a realizar..." className={inputClass(!!errors.descripcion)} />
                            {errors.descripcion && <p className="mt-1 text-xs text-red-500">{errors.descripcion.message}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-text-muted">
                                Observaciones <span className="text-text-placeholder font-normal">(opcional)</span>
                            </label>
                            <textarea {...register('observaciones')} rows={2} placeholder="Notas adicionales..." className={inputClass(false)} />
                        </div> */}

                        <CampoTextoConContador
                            id="descripcion"
                            label="Descripción del trabajo"
                            requerido
                            maxLength={MAX_DESCRIPCION}
                            valorActual={descripcionActual}
                            error={errors.descripcion?.message}
                            rows={3}
                            placeholder="Describe el trabajo a realizar..."
                            registration={register('descripcion')}
                        />

                        <CampoTextoConContador
                            id="observaciones"
                            label="Observaciones (opcional)"
                            maxLength={MAX_OBSERVACIONES}
                            valorActual={observacionesActual}
                            error={errors.observaciones?.message}
                            rows={2}
                            placeholder="Notas adicionales..."
                            registration={register('observaciones')}
                        />

                    </fieldset>

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={crear.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={crear.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                        >
                            {crear.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Programar mantenimiento
                        </button>
                    </div>
                </form>
            )}
        </ModalShell>
    );
};