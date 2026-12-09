// web/src/features/inventario/components/ActivoFormModal.tsx
import type { ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCrearActivo, useActualizarActivo, useCategoriasActivo } from '../hooks/useInventario';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import type { Activo } from '../api/inventario.api';
import { vacioAIndefinido } from '../../../utils/formulario.util';

const MAX_OBSERVACIONES = 1000;

const ipv4 = z.ipv4();

const ESTADO_OPCIONES = [
    { value: 'OPERATIVO', label: 'Operativo' },
    { value: 'EN_MANTENIMIENTO', label: 'En mantenimiento' },
    { value: 'EN_ALMACEN', label: 'En almacén' },
    { value: 'DE_BAJA', label: 'De baja' },
] as const;

const activoSchema = z.object({
    codigo_patrimonial: z.string().min(1, 'Requerido'),
    nombre: z.string().optional(),
    marca: z.string().min(1, 'Requerido'),
    modelo: z.string().min(1, 'Requerido'),
    numero_serie: z.string().optional(),
    direccion_ip: z
        .string()
        .trim()
        .refine((val) => val === '' || ipv4.safeParse(val).success, 'Dirección IPv4 inválida')
        .optional(),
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
    direccion_ip: activo.direccion_ip ?? '',
    estado: activo.estado,
    fecha_adquisicion: activo.fecha_adquisicion?.slice(0, 10) ?? '',
    valor_compra: activo.valor_compra != null ? String(activo.valor_compra) : '',
    observaciones: activo.observaciones ?? '',
    categoria_id: activo.categoria_id,
    area_id: activo.area_id,
});

const inputClass = (hasError: boolean) =>
    `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
    } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`;

interface CampoProps {
    id: string;
    label: string;
    requerido?: boolean;
    error?: string | undefined;
    children: ReactNode;
}

const Campo = ({ id, label, requerido, error, children }: CampoProps) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-text-muted">
            {label}
            {requerido && <span className="ml-1 text-red-500">*</span>}
        </label>
        {children}
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
);

export const ActivoFormModal = ({ isOpen, onClose, activoEditar }: Props) => {
    const crearActivo = useCrearActivo();
    const actualizarActivo = useActualizarActivo();
    const { data: categorias } = useCategoriasActivo();
    const { data: areasData } = useAreas();

    const esEdicion = !!activoEditar;
    const isPending = esEdicion ? actualizarActivo.isPending : crearActivo.isPending;

    const { register, handleSubmit, formState: { errors }, control, setError } =
        useForm<ActivoFormValues>({
            resolver: zodResolver(activoSchema),
            defaultValues: activoEditar ? buildDefaults(activoEditar) : { estado: 'OPERATIVO' },
        });

    const observacionesActual = useWatch({ control, name: 'observaciones' }) ?? '';

    const marcarConflicto = (error: unknown) => {
        if (!isAxiosError(error) || error.response?.status !== 409) return;
        const detalle = error.response.data as { error?: { details?: { campo?: string }; message?: string } };
        if (detalle.error?.details?.campo === 'direccion_ip') {
            setError(
                'direccion_ip',
                { message: detalle.error.message ?? 'Esta IP ya está en uso' },
                { shouldFocus: true }
            );
        }
    };

    const onSubmit = (data: ActivoFormValues) => {
        const payload = {
            codigo_patrimonial: data.codigo_patrimonial,
            marca: data.marca,
            modelo: data.modelo,
            categoria_id: data.categoria_id,
            area_id: data.area_id,
            estado: data.estado,
            nombre: vacioAIndefinido(data.nombre),
            numero_serie: vacioAIndefinido(data.numero_serie),
            // null (no undefined): en edición es lo que libera la IP anterior
            direccion_ip: vacioAIndefinido(data.direccion_ip) ?? null,
            observaciones: vacioAIndefinido(data.observaciones),
            valor_compra: data.valor_compra ? Number(data.valor_compra) : undefined,
            fecha_adquisicion: data.fecha_adquisicion
                ? new Date(data.fecha_adquisicion).toISOString()
                : undefined,
        };

        if (esEdicion) {
            actualizarActivo.mutate(
                { id: activoEditar.id, data: payload },
                {
                    onSuccess: () => {
                        toast.success('Activo actualizado', { description: payload.codigo_patrimonial });
                        onClose();
                    },
                    onError: marcarConflicto,
                }
            );
        } else {
            crearActivo.mutate(payload, {
                onSuccess: () => {
                    toast.success('Activo registrado', { description: payload.codigo_patrimonial });
                    onClose();
                },
                onError: marcarConflicto,
            });
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            titulo={esEdicion ? 'Editar Activo' : 'Registrar Nuevo Activo'}
            maxWidth="max-w-2xl"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                    <Campo id="codigo-patrimonial" label="Código Patrimonial" requerido error={errors.codigo_patrimonial?.message}>
                        <input id="codigo-patrimonial" {...register('codigo_patrimonial')} placeholder="Ej. PC-001-2024" className={inputClass(!!errors.codigo_patrimonial)} />
                    </Campo>
                    <Campo id="activo-nombre" label="Nombre descriptivo">
                        <input id="activo-nombre" {...register('nombre')} placeholder="Ej. PC Sala de Reuniones" className={inputClass(false)} />
                    </Campo>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <Campo id="activo-marca" label="Marca" requerido error={errors.marca?.message}>
                        <input id="activo-marca" {...register('marca')} placeholder="Ej. Dell" className={inputClass(!!errors.marca)} />
                    </Campo>
                    <Campo id="activo-modelo" label="Modelo" requerido error={errors.modelo?.message}>
                        <input id="activo-modelo" {...register('modelo')} placeholder="Ej. Latitude 5420" className={inputClass(!!errors.modelo)} />
                    </Campo>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <Campo id="activo-numero-serie" label="Número de Serie">
                        <input id="activo-numero-serie" {...register('numero_serie')} placeholder="Opcional" className={inputClass(false)} />
                    </Campo>
                    <Campo id="activo-direccion-ip" label="Dirección IP" error={errors.direccion_ip?.message}>
                        <input
                            id="activo-direccion-ip"
                            {...register('direccion_ip')}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="Ej. 192.168.1.10 (vacío si es DHCP)"
                            className={`${inputClass(!!errors.direccion_ip)} font-mono`}
                        />
                    </Campo>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <Campo id="activo-estado" label="Estado" requerido>
                        <select id="activo-estado" {...register('estado')} className={inputClass(false)}>
                            {ESTADO_OPCIONES.map(({ value, label }) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </Campo>
                    <Campo id="activo-categoria" label="Categoría" requerido error={errors.categoria_id?.message}>
                        <select id="activo-categoria" {...register('categoria_id')} className={inputClass(!!errors.categoria_id)}>
                            <option value="">Seleccionar...</option>
                            {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                        </select>
                    </Campo>
                    <Campo id="activo-area-asignada" label="Área asignada" requerido error={errors.area_id?.message}>
                        <select id="activo-area-asignada" {...register('area_id')} className={inputClass(!!errors.area_id)}>
                            <option value="">Seleccionar...</option>
                            {areasData?.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                        </select>
                    </Campo>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <Campo id="activo-fecha-adquisicion" label="Fecha de adquisición">
                        <input id="activo-fecha-adquisicion" type="date" {...register('fecha_adquisicion')} className={inputClass(false)} />
                    </Campo>
                    <Campo id="activo-valor-compra" label="Valor de compra (S/.)" error={errors.valor_compra?.message}>
                        <input id="activo-valor-compra" type="number" step="0.01" min="0" {...register('valor_compra')} placeholder="0.00" className={inputClass(!!errors.valor_compra)} />
                    </Campo>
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