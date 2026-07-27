// web/src/features/inventario/components/CambiarEstadoActivoModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, AlertTriangle } from 'lucide-react';
import { useCambiarEstadoActivo } from '../hooks/useInventario';
import { useAuth } from '../../../hooks/useAuth';
import type { EstadoActivo } from '../../../types';

// ── Schema ────────────────────────────────────────────────────────────────────
const schema = z.object({
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']),
    observaciones: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

// ── Constantes ────────────────────────────────────────────────────────────────
const ESTADO_OPTIONS: {
    value: EstadoActivo;
    label: string;
    descripcion: string;
    soloAdmin: boolean;
}[] = [
        {
            value: 'OPERATIVO',
            label: 'Operativo',
            descripcion: 'El equipo está en uso normal',
            soloAdmin: false,
        },
        {
            value: 'EN_MANTENIMIENTO',
            label: 'En mantenimiento',
            descripcion: 'Fuera de servicio temporalmente por mantenimiento',
            soloAdmin: false,
        },
        {
            value: 'EN_ALMACEN',
            label: 'En almacén',
            descripcion: 'Sin asignar, guardado en depósito TIC',
            soloAdmin: true,
        },
        {
            value: 'DE_BAJA',
            label: 'De baja',
            descripcion: 'Dado de baja formalmente — acción irreversible',
            soloAdmin: true,
        },
    ];

const ESTADO_COLORES: Record<EstadoActivo, string> = {
    OPERATIVO: 'border-green-300  bg-green-50   text-green-700',
    EN_MANTENIMIENTO: 'border-amber-300  bg-amber-50   text-amber-700',
    EN_ALMACEN: 'border-slate-300  bg-slate-50   text-slate-700',
    DE_BAJA: 'border-red-300    bg-red-50     text-red-700',
};

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
    isOpen: boolean;
    onClose: () => void;
    activoId: string;
    estadoActual: EstadoActivo;
    nombreActivo: string;
}

// ── Componente ────────────────────────────────────────────────────────────────
export const CambiarEstadoActivoModal = ({
    isOpen,
    onClose,
    activoId,
    estadoActual,
    nombreActivo,
}: Props) => {
    const { user } = useAuth();
    const cambiarEstado = useCambiarEstadoActivo();
    const esAdmin = user?.rol === 'ADMINISTRADOR';

    // Extraemos 'control' y quitamos 'watch'
    const { register, handleSubmit, control, formState: { errors } } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
            defaultValues: { estado: estadoActual },
        });

    // Usamos useWatch en lugar de watch()
    const estadoSeleccionado = useWatch({
        control,
        name: 'estado',
    }) as EstadoActivo;

    const esDeBaja = estadoSeleccionado === 'DE_BAJA';
    const opcionesDisponibles = ESTADO_OPTIONS.filter(
        (o) => !o.soloAdmin || esAdmin
    );

    if (!isOpen) return null;

    const onSubmit = (data: FormValues) => {
        cambiarEstado.mutate(
            {
                activoId,
                estado: data.estado as EstadoActivo,
                observaciones: data.observaciones || undefined,
            },
            { onSuccess: onClose }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">

                {/* Header */}
                <div className="flex items-center gap-2 p-5 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Cambiar estado del equipo
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">

                    {/* Info del activo */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 uppercase tracking-wide mb-0.5">
                            Equipo
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                            {nombreActivo}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Estado actual:{' '}
                            <span className={`font-medium px-1.5 py-0.5 rounded text-xs ${ESTADO_COLORES[estadoActual]}`}>
                                {ESTADO_OPTIONS.find((o) => o.value === estadoActual)?.label ?? estadoActual}
                            </span>
                        </p>
                    </div>

                    {/* Selector de estado como radio buttons */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nuevo estado <span className="text-red-500">*</span>
                        </label>
                        <div className="space-y-2">
                            {opcionesDisponibles.map((opcion) => (
                                <label
                                    key={opcion.value}
                                    className={`
                                        flex items-start gap-3 p-3 rounded-lg border cursor-pointer
                                        transition-colors hover:bg-gray-50
                                        has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50
                                        ${opcion.value === estadoActual ? 'opacity-50 cursor-not-allowed' : ''}
                                        ${opcion.value === 'DE_BAJA' ? 'hover:border-red-300 has-[:checked]:border-red-300 has-[:checked]:bg-red-50' : ''}
                                        border-gray-200
                                    `}
                                >
                                    <input
                                        type="radio"
                                        value={opcion.value}
                                        disabled={opcion.value === estadoActual}
                                        {...register('estado')}
                                        className="mt-0.5 text-blue-600 focus:ring-blue-500 flex-shrink-0"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-gray-900">
                                            {opcion.label}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {opcion.descripcion}
                                        </p>
                                    </div>
                                </label>
                            ))}
                        </div>
                        {errors.estado && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.estado.message}
                            </p>
                        )}
                    </div>

                    {/* Advertencia para DE_BAJA */}
                    {esDeBaja && (
                        <div className="flex items-start gap-2 p-3 bg-red-50 rounded-lg border border-red-200">
                            <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-red-700">
                                Dar de baja un activo es una acción permanente para efectos
                                patrimoniales. El equipo quedará inactivo y no podrá
                                recibir nuevos tickets ni mantenimientos.
                            </p>
                        </div>
                    )}

                    {/* Observaciones — obligatorio para DE_BAJA */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Observaciones{' '}
                            {esDeBaja
                                ? <span className="text-red-500">*</span>
                                : <span className="text-gray-400 font-normal">(opcional)</span>
                            }
                        </label>
                        <textarea
                            {...register('observaciones')}
                            rows={3}
                            placeholder={
                                esDeBaja
                                    ? 'Motivo de la baja (requerido)...'
                                    : 'Notas sobre el cambio de estado...'
                            }
                            className={`block w-full rounded-md border ${errors.observaciones ? 'border-red-500' : 'border-gray-300'
                                } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-colors`}
                        />
                        {errors.observaciones && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.observaciones.message}
                            </p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={cambiarEstado.isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={cambiarEstado.isPending}
                            className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md disabled:opacity-70 transition-colors ${esDeBaja
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            {cambiarEstado.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            {esDeBaja ? 'Dar de baja' : 'Confirmar cambio'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};