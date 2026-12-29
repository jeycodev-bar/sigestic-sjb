// web/src/features/inventario/components/ActivoFormModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCrearActivo, useActualizarActivo, useCategoriasActivo } from '../hooks/useInventario';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { Activo } from '../api/inventario.api';
import { vacioAIndefinido } from '../../../utils/formulario.util';

import { useWatch } from 'react-hook-form';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';

const MAX_OBSERVACIONES = 1000;

const activoSchema = z.object({
    codigo_patrimonial: z.string().min(1, 'Requerido'),
    nombre: z.string().optional(),
    marca: z.string().min(1, 'Requerido'),
    modelo: z.string().min(1, 'Requerido'),
    numero_serie: z.string().optional(),
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']),
    fecha_adquisicion: z.string().optional(),
    valor_compra: z
        .string()
        .optional()
        .refine(
            (val) => val === undefined || val === '' || (!isNaN(Number(val)) && Number(val) > 0),
            { message: 'Debe ser un número positivo' }
        ),
    observaciones: z.string().max(MAX_OBSERVACIONES, `Máximo ${MAX_OBSERVACIONES} caracteres`).optional(),
    categoria_id: z.string().min(1, 'Selecciona una categoría'),
    area_id: z.string().min(1, 'Selecciona un área'),
});

type ActivoFormValues = z.infer<typeof activoSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    activoEditar?: Activo | null;
}

const buildDefaults = (activo: Activo): ActivoFormValues => ({
    codigo_patrimonial: activo.codigo_patrimonial,
    nombre: activo.nombre ?? '',
    marca: activo.marca,
    modelo: activo.modelo,
    numero_serie: activo.numero_serie ?? '',
    estado: activo.estado,
    fecha_adquisicion: activo.fecha_adquisicion?.slice(0, 10) ?? '',
    valor_compra: activo.valor_compra != null ? String(activo.valor_compra) : '',
    observaciones: activo.observaciones ?? '',
    categoria_id: activo.categoria_id,
    area_id: activo.area_id,
});

export const ActivoFormModal = ({ isOpen, onClose, activoEditar }: Props) => {
    const crearActivo = useCrearActivo();
    const actualizarActivo = useActualizarActivo();
    const { data: categorias } = useCategoriasActivo();
    const { data: areasData } = useAreas();

    const esEdicion = !!activoEditar;
    const isPending = esEdicion ? actualizarActivo.isPending : crearActivo.isPending;

    // const { register, handleSubmit, formState: { errors }, reset } =
    const { register, handleSubmit, formState: { errors }, control } =
        useForm<ActivoFormValues>({
            resolver: zodResolver(activoSchema),
            defaultValues: activoEditar ? buildDefaults(activoEditar) : { estado: 'OPERATIVO' },
        });

    const observacionesActual = useWatch({ control, name: 'observaciones' }) ?? '';

    const onSubmit = (data: ActivoFormValues) => {
        const payload = {
            codigo_patrimonial: data.codigo_patrimonial,
            marca: data.marca,
            modelo: data.modelo,
            categoria_id: data.categoria_id,
            area_id: data.area_id,
            estado: data.estado,
            // nombre: data.nombre || undefined,
            // numero_serie: data.numero_serie || undefined,
            // observaciones: data.observaciones || undefined,
            nombre: vacioAIndefinido(data.nombre),
            numero_serie: vacioAIndefinido(data.numero_serie),
            observaciones: vacioAIndefinido(data.observaciones),
            valor_compra: data.valor_compra && data.valor_compra !== '' ? Number(data.valor_compra) : undefined,
            fecha_adquisicion: data.fecha_adquisicion && data.fecha_adquisicion !== ''
                ? new Date(data.fecha_adquisicion).toISOString()
                : undefined,
        };

        // if (esEdicion && activoEditar) {
        if (esEdicion) {
            // Estado y área se cambian con sus propias operaciones
            const { estado: _estado, area_id: _areaId, ...editable } = payload;
            actualizarActivo.mutate(
                { id: activoEditar.id, data: editable },
                {
                    onSuccess: () => {
                        toast.success('Activo actualizado', { description: payload.codigo_patrimonial });
                        // reset();
                        onClose();
                    },
                }
            );
        } else {
            crearActivo.mutate(payload, {
                onSuccess: () => {
                    toast.success('Activo registrado', { description: payload.codigo_patrimonial });
                    // reset();
                    onClose();
                },
            });
        }
    };

    const inputClass = (hasError: boolean) =>
        `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
        } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`;

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titulo={activoEditar ? 'Editar Activo' : 'Registrar Nuevo Activo'}
            maxWidth="max-w-2xl"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="codigo-patrimonial" className="block text-sm font-medium text-text-muted">
                            Código Patrimonial <span className="text-red-500">*</span>
                        </label>
                        <input id="codigo-patrimonial" {...register('codigo_patrimonial')} placeholder="Ej. PC-001-2024" className={inputClass(!!errors.codigo_patrimonial)} />
                        {errors.codigo_patrimonial && <p className="mt-1 text-xs text-red-500">{errors.codigo_patrimonial.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="activo-nombre" className="block text-sm font-medium text-text-muted">Nombre descriptivo</label>
                        <input id="activo-nombre" {...register('nombre')} placeholder="Ej. PC Sala de Reuniones" className={inputClass(false)} />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="activo-marca" className="block text-sm font-medium text-text-muted">
                            Marca <span className="text-red-500">*</span>
                        </label>
                        <input id="activo-marca" {...register('marca')} placeholder="Ej. Dell" className={inputClass(!!errors.marca)} />
                        {errors.marca && <p className="mt-1 text-xs text-red-500">{errors.marca.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="activo-modelo" className="block text-sm font-medium text-text-muted">
                            Modelo <span className="text-red-500">*</span>
                        </label>
                        <input id="activo-modelo" {...register('modelo')} placeholder="Ej. Latitude 5420" className={inputClass(!!errors.modelo)} />
                        {errors.modelo && <p className="mt-1 text-xs text-red-500">{errors.modelo.message}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="activo-numero-serie" className="block text-sm font-medium text-text-muted">Número de Serie</label>
                        <input id="activo-numero-serie" {...register('numero_serie')} placeholder="Opcional" className={inputClass(false)} />
                    </div>
                    <div>
                        <label htmlFor="activo-estado" className="block text-sm font-medium text-text-muted">
                            Estado <span className="text-red-500">*</span>
                        </label>
                        <select id="activo-estado" {...register('estado')} disabled={esEdicion} title={esEdicion ? 'Usa «Cambiar estado»' : undefined} className={inputClass(false)}>
                            <option value="OPERATIVO">Operativo</option>
                            <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                            <option value="EN_ALMACEN">En almacén</option>
                            <option value="DE_BAJA">De baja</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="activo-categoria" className="block text-sm font-medium text-text-muted">
                            Categoría <span className="text-red-500">*</span>
                        </label>
                        <select id="activo-categoria" {...register('categoria_id')} className={inputClass(!!errors.categoria_id)}>
                            <option value="">Seleccionar...</option>
                            {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                        </select>
                        {errors.categoria_id && <p className="mt-1 text-xs text-red-500">{errors.categoria_id.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="activo-area-asignada" className="block text-sm font-medium text-text-muted">
                            Área asignada <span className="text-red-500">*</span>
                        </label>
                        <select id="activo-area-asignada" {...register('area_id')} disabled={esEdicion} title={esEdicion ? 'Usa «Registrar traslado»' : undefined} className={inputClass(!!errors.area_id)}>
                            <option value="">Seleccionar...</option>
                            {areasData?.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                        </select>
                        {errors.area_id && <p className="mt-1 text-xs text-red-500">{errors.area_id.message}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="activo-fecha-adquisicion" className="block text-sm font-medium text-text-muted">Fecha de adquisición</label>
                        <input id="activo-fecha-adquisicion" type="date" {...register('fecha_adquisicion')} className={inputClass(false)} />
                    </div>
                    <div>
                        <label htmlFor="activo-valor-compra" className="block text-sm font-medium text-text-muted">Valor de compra (S/.)</label>
                        <input id="activo-valor-compra" type="number" step="0.01" min="0" {...register('valor_compra')} placeholder="0.00" className={inputClass(!!errors.valor_compra)} />
                        {errors.valor_compra && <p className="mt-1 text-xs text-red-500">{errors.valor_compra.message}</p>}
                    </div>
                </div>

                <CampoTextoConContador
                    id="observaciones"
                    label="Observaciones"
                    maxLength={MAX_OBSERVACIONES}
                    valorActual={observacionesActual}
                    error={errors.observaciones?.message}
                    rows={3}
                    placeholder="Estado físico, accesorios incluidos, etc."
                    registration={register('observaciones')}
                />

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={isPending}
                        className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                    >
                        {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {esEdicion ? 'Guardar cambios' : 'Registrar activo'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};