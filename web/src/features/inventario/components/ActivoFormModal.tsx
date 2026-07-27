// web/src/features/inventario/components/ActivoFormModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X } from 'lucide-react';
import { useCrearActivo, useCategoriasActivo } from '../hooks/useInventario';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import type { Activo } from '../../../types';

// Todos los campos son string — exactamente como los trata el DOM.
// La conversión a number ocurre en onSubmit, no en el schema.
// Esto elimina la incompatibilidad entre z.coerce y TFieldValues de RHF.
const activoSchema = z.object({
    codigo_patrimonial: z.string().min(1, 'Requerido'),
    nombre: z.string().optional(),
    marca: z.string().min(1, 'Requerido'),
    modelo: z.string().min(1, 'Requerido'),
    numero_serie: z.string().optional(),
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']),
    fecha_adquisicion: z.string().optional(),
    // String vacío o string con número — la validación numérica va en el refine
    valor_compra: z
        .string()
        .optional()
        .refine(
            (val) => val === undefined || val === '' || (!isNaN(Number(val)) && Number(val) > 0),
            { message: 'Debe ser un número positivo' }
        ),
    observaciones: z.string().optional(),
    categoria_id: z.string().min(1, 'Selecciona una categoría'),
    area_id: z.string().min(1, 'Selecciona un área'),
});

// El tipo del formulario es 100% string — RHF lo infiere sin conflictos
type ActivoFormValues = z.infer<typeof activoSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    activoEditar?: Activo | null;
}

export const ActivoFormModal = ({ isOpen, onClose, activoEditar }: Props) => {
    const crearActivo = useCrearActivo();
    const { data: categorias } = useCategoriasActivo();
    const { data: areasData } = useAreas();

    const buildDefaults = (activo: Activo): ActivoFormValues => ({
        codigo_patrimonial: activo.codigo_patrimonial,
        nombre: activo.nombre ?? '',
        marca: activo.marca,
        modelo: activo.modelo,
        numero_serie: activo.numero_serie ?? '',
        estado: activo.estado,
        fecha_adquisicion: activo.fecha_adquisicion?.slice(0, 10) ?? '',
        valor_compra: activo.valor_compra != null
            ? String(activo.valor_compra)
            : '',
        observaciones: activo.observaciones ?? '',
        categoria_id: activo.categoria_id,
        area_id: activo.area_id,
    });

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<ActivoFormValues>({
            resolver: zodResolver(activoSchema), // sin 'as any' — el schema es puro string
            defaultValues: activoEditar
                ? buildDefaults(activoEditar)
                : { estado: 'OPERATIVO' },
        });

    if (!isOpen) return null;

    // onSubmit recibe ActivoFormValues (todo string).
    // Aquí hacemos las conversiones de tipo antes de llamar a la API.
    const onSubmit = (data: ActivoFormValues) => {
        crearActivo.mutate(
            {
                codigo_patrimonial: data.codigo_patrimonial,
                marca: data.marca,
                modelo: data.modelo,
                categoria_id: data.categoria_id,
                area_id: data.area_id,
                estado: data.estado,
                nombre: data.nombre || undefined,
                numero_serie: data.numero_serie || undefined,
                observaciones: data.observaciones || undefined,
                // Conversión string → number aquí, no en el schema
                valor_compra: data.valor_compra && data.valor_compra !== ''
                    ? Number(data.valor_compra)
                    : undefined,
                fecha_adquisicion: data.fecha_adquisicion && data.fecha_adquisicion !== ''
                    ? new Date(data.fecha_adquisicion).toISOString()
                    : undefined,
            },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
        } py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition-colors`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="sticky top-0 bg-white flex justify-between items-center p-5 border-b z-10">
                    <h3 className="text-lg font-semibold text-gray-900">
                        {activoEditar ? 'Editar Activo' : 'Registrar Nuevo Activo'}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">

                    {/* Código + Nombre */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Código Patrimonial <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register('codigo_patrimonial')}
                                placeholder="Ej. PC-001-2024"
                                className={inputClass(!!errors.codigo_patrimonial)}
                            />
                            {errors.codigo_patrimonial && (
                                <p className="mt-1 text-xs text-red-500">
                                    {errors.codigo_patrimonial.message}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Nombre descriptivo
                            </label>
                            <input
                                {...register('nombre')}
                                placeholder="Ej. PC Sala de Reuniones"
                                className={inputClass(false)}
                            />
                        </div>
                    </div>

                    {/* Marca + Modelo */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Marca <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register('marca')}
                                placeholder="Ej. Dell"
                                className={inputClass(!!errors.marca)}
                            />
                            {errors.marca && (
                                <p className="mt-1 text-xs text-red-500">{errors.marca.message}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Modelo <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register('modelo')}
                                placeholder="Ej. Latitude 5420"
                                className={inputClass(!!errors.modelo)}
                            />
                            {errors.modelo && (
                                <p className="mt-1 text-xs text-red-500">{errors.modelo.message}</p>
                            )}
                        </div>
                    </div>

                    {/* N° Serie + Estado */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Número de Serie
                            </label>
                            <input
                                {...register('numero_serie')}
                                placeholder="Opcional"
                                className={inputClass(false)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Estado <span className="text-red-500">*</span>
                            </label>
                            <select {...register('estado')} className={inputClass(false)}>
                                <option value="OPERATIVO">Operativo</option>
                                <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                                <option value="EN_ALMACEN">En almacén</option>
                                <option value="DE_BAJA">De baja</option>
                            </select>
                        </div>
                    </div>

                    {/* Categoría + Área */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Categoría <span className="text-red-500">*</span>
                            </label>
                            <select
                                {...register('categoria_id')}
                                className={inputClass(!!errors.categoria_id)}
                            >
                                <option value="">Seleccionar...</option>
                                {categorias?.map((c) => (
                                    <option key={c.id} value={c.id}>{c.nombre}</option>
                                ))}
                            </select>
                            {errors.categoria_id && (
                                <p className="mt-1 text-xs text-red-500">
                                    {errors.categoria_id.message}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Área asignada <span className="text-red-500">*</span>
                            </label>
                            <select
                                {...register('area_id')}
                                className={inputClass(!!errors.area_id)}
                            >
                                <option value="">Seleccionar...</option>
                                {areasData?.map((a) => (
                                    <option key={a.id} value={a.id}>{a.nombre}</option>
                                ))}
                            </select>
                            {errors.area_id && (
                                <p className="mt-1 text-xs text-red-500">
                                    {errors.area_id.message}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Fecha + Valor */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Fecha de adquisición
                            </label>
                            <input
                                type="date"
                                {...register('fecha_adquisicion')}
                                className={inputClass(false)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Valor de compra (S/.)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                {...register('valor_compra')}
                                placeholder="0.00"
                                className={inputClass(!!errors.valor_compra)}
                            />
                            {errors.valor_compra && (
                                <p className="mt-1 text-xs text-red-500">
                                    {errors.valor_compra.message}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Observaciones */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Observaciones
                        </label>
                        <textarea
                            {...register('observaciones')}
                            rows={3}
                            placeholder="Estado físico, accesorios incluidos, etc."
                            className={inputClass(false)}
                        />
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={crearActivo.isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={crearActivo.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70 transition-colors"
                        >
                            {crearActivo.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            {activoEditar ? 'Guardar cambios' : 'Registrar activo'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};