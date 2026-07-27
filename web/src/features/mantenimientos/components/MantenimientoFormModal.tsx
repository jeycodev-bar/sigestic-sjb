// web/src/features/mantenimientos/components/MantenimientoFormModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, Info } from 'lucide-react';
import { useCrearMantenimiento } from '../hooks/useMantenimientos';
import {
    useAreas,
    useTecnicos,
    useActivosSelector,
    useActivosPorArea,
} from '../../catalogos/hooks/useCatalogos';

const schema = z.object({
    area_id: z.string().min(1, 'Selecciona un área'),
    activo_id: z.string().min(1, 'Selecciona un equipo'),
    tecnico_id: z.string().min(1, 'Selecciona un técnico'),
    tipo: z.enum(['PREVENTIVO', 'CORRECTIVO']),
    descripcion: z.string().min(10, 'Mínimo 10 caracteres').max(2000),
    fecha_programada: z.string().min(1, 'La fecha es obligatoria'),
    observaciones: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props { isOpen: boolean; onClose: () => void; }

export const MantenimientoFormModal = ({ isOpen, onClose }: Props) => {
    const crear = useCrearMantenimiento();

    // Una sola petición al abrir el formulario — sin cascada
    const { data: areas = [], isLoading: loadingAreas } = useAreas();
    const { data: tecnicos = [], isLoading: loadingTecnicos } = useTecnicos();
    const { data: todosLosActivos = [], isLoading: loadingActivos } = useActivosSelector();

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
        control,
        setValue,
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { tipo: 'PREVENTIVO' },
    });

    const areaSeleccionada = useWatch({ control, name: 'area_id' });

    // Filtrado en memoria — instantáneo, sin petición adicional
    const activosDelArea = useActivosPorArea(todosLosActivos, areaSeleccionada || undefined);

    if (!isOpen) return null;

    const cargandoDatosBase = loadingAreas || loadingTecnicos || loadingActivos;

    const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setValue('area_id', e.target.value, { shouldValidate: true });
        setValue('activo_id', '', { shouldValidate: false });
    };

    const onSubmit = (data: FormValues) => {
        // area_id es solo para filtrar en el formulario — no va al backend
        // const { area_id: _area, ...payload } = data;
        const { ...payload } = data;

        crear.mutate(
            {
                ...payload,
                fecha_programada: new Date(data.fecha_programada).toISOString(),
                observaciones: data.observaciones?.trim() || undefined,
            },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
        } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500
         transition-colors disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">

                <div className="sticky top-0 bg-white flex justify-between items-center p-5 border-b z-10">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Programar Mantenimiento
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {cargandoDatosBase ? (
                    <div className="flex flex-col items-center justify-center h-48 gap-3">
                        <Loader2 className="h-7 w-7 text-blue-600 animate-spin" />
                        <p className="text-sm text-gray-400">Cargando datos del formulario...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">

                        {/* ── Equipo a mantener ── */}
                        <fieldset className="space-y-4">
                            <legend className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Equipo a mantener
                            </legend>

                            {/* Área */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Área <span className="text-red-500">*</span>
                                </label>
                                <select
                                    {...register('area_id')}
                                    onChange={handleAreaChange}
                                    className={inputClass(!!errors.area_id)}
                                >
                                    <option value="">Seleccionar área...</option>
                                    {areas.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.nombre}
                                        </option>
                                    ))}
                                </select>
                                {errors.area_id && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.area_id.message}
                                    </p>
                                )}
                            </div>

                            {/* Equipo — filtrado en memoria, sin latencia */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Equipo <span className="text-red-500">*</span>
                                </label>
                                <select
                                    {...register('activo_id')}
                                    disabled={!areaSeleccionada}
                                    className={inputClass(!!errors.activo_id)}
                                >
                                    <option value="">
                                        {!areaSeleccionada
                                            ? 'Primero selecciona un área'
                                            : activosDelArea.length === 0
                                                ? 'No hay equipos operativos en esta área'
                                                : 'Seleccionar equipo...'}
                                    </option>
                                    {activosDelArea.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            [{a.codigo_patrimonial}] {a.marca} {a.modelo}
                                        </option>
                                    ))}
                                </select>
                                {errors.activo_id && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.activo_id.message}
                                    </p>
                                )}
                                {areaSeleccionada && activosDelArea.length === 0 && (
                                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600">
                                        <Info className="h-3.5 w-3.5 flex-shrink-0" />
                                        No hay activos operativos registrados en esta área
                                    </div>
                                )}
                            </div>
                        </fieldset>

                        {/* ── Asignación ── */}
                        <fieldset className="space-y-4">
                            <legend className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Asignación
                            </legend>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Técnico responsable <span className="text-red-500">*</span>
                                </label>
                                <select
                                    {...register('tecnico_id')}
                                    className={inputClass(!!errors.tecnico_id)}
                                >
                                    <option value="">Seleccionar técnico...</option>
                                    {tecnicos.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.nombre} — {t.email}
                                        </option>
                                    ))}
                                </select>
                                {errors.tecnico_id && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.tecnico_id.message}
                                    </p>
                                )}
                            </div>
                        </fieldset>

                        {/* ── Detalles ── */}
                        <fieldset className="space-y-4">
                            <legend className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Detalles del mantenimiento
                            </legend>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        Tipo <span className="text-red-500">*</span>
                                    </label>
                                    <select {...register('tipo')} className={inputClass(false)}>
                                        <option value="PREVENTIVO">Preventivo</option>
                                        <option value="CORRECTIVO">Correctivo</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        Fecha programada <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="datetime-local"
                                        {...register('fecha_programada')}
                                        className={inputClass(!!errors.fecha_programada)}
                                    />
                                    {errors.fecha_programada && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {errors.fecha_programada.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Descripción del trabajo{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    {...register('descripcion')}
                                    rows={3}
                                    placeholder="Describe el trabajo a realizar..."
                                    className={inputClass(!!errors.descripcion)}
                                />
                                {errors.descripcion && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.descripcion.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Observaciones{' '}
                                    <span className="text-gray-400 font-normal">(opcional)</span>
                                </label>
                                <textarea
                                    {...register('observaciones')}
                                    rows={2}
                                    placeholder="Notas adicionales..."
                                    className={inputClass(false)}
                                />
                            </div>
                        </fieldset>

                        <div className="flex justify-end gap-3 pt-2 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={crear.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={crear.isPending}
                                className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70 transition-colors"
                            >
                                {crear.isPending && (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                )}
                                Programar mantenimiento
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};