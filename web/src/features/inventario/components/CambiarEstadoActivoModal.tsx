// web/src/features/inventario/components/CambiarEstadoActivoModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useCambiarEstadoActivo } from '../hooks/useInventario';
import { useAuth } from '../../../hooks/useAuth';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { EstadoActivo } from '../api/inventario.api';
import { toast } from 'sonner';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import { vacioAIndefinido } from '../../../utils/formulario.util';

const MAX_OBSERVACIONES = 500;

const schema = z.object({
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']),
    // observaciones: z.string().max(500).optional(),
    observaciones: z.string().max(MAX_OBSERVACIONES, `Máximo ${MAX_OBSERVACIONES} caracteres`).optional(),
}).superRefine((data, ctx) => {
    // Dar de baja es irreversible — exigimos que quede registrado el motivo.
    if (data.estado === 'DE_BAJA' && !data.observaciones?.trim()) {
        ctx.addIssue({
            code: 'custom',
            path: ['observaciones'],
            message: 'Debes indicar el motivo de la baja',
        });
    }
});


type FormValues = z.infer<typeof schema>;

const ESTADO_OPTIONS: { value: EstadoActivo; label: string; descripcion: string; soloAdmin: boolean }[] = [
    { value: 'OPERATIVO', label: 'Operativo', descripcion: 'El equipo está en uso normal', soloAdmin: false },
    { value: 'EN_MANTENIMIENTO', label: 'En mantenimiento', descripcion: 'Fuera de servicio temporalmente por mantenimiento', soloAdmin: false },
    { value: 'EN_ALMACEN', label: 'En almacén', descripcion: 'Sin asignar, guardado en depósito TIC', soloAdmin: true },
    { value: 'DE_BAJA', label: 'De baja', descripcion: 'Dado de baja formalmente — acción irreversible', soloAdmin: true },
];

// NOTA: este filtro es solo de UI. Verificá que el endpoint de cambio de estado
// también rechace EN_ALMACEN/DE_BAJA para roles no-admin del lado del servidor —
// un cliente modificado podría saltarse este filtro.
const ESTADO_COLORES: Record<EstadoActivo, string> = {
    OPERATIVO: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400',
    EN_MANTENIMIENTO: 'border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400',
    EN_ALMACEN: 'border-ui-border bg-surface-muted text-text-muted',
    DE_BAJA: 'border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-400',
};

interface Props {
    isOpen: boolean;
    onClose: () => void;
    activoId: string;
    estadoActual: EstadoActivo;
    nombreActivo: string;
}

export const CambiarEstadoActivoModal = ({ isOpen, onClose, activoId, estadoActual, nombreActivo }: Props) => {
    const { user } = useAuth();
    const cambiarEstado = useCambiarEstadoActivo();
    const esAdmin = user?.rol === 'ADMINISTRADOR';

    const { register, handleSubmit, control, formState: { errors } } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { estado: estadoActual },
    });

    const estadoSeleccionado = useWatch({ control, name: 'estado' });

    const observacionesActual = useWatch({ control, name: 'observaciones' }) ?? '';

    const esDeBaja = estadoSeleccionado === 'DE_BAJA';
    const opcionesDisponibles = ESTADO_OPTIONS.filter((o) => !o.soloAdmin || esAdmin);

    const onSubmit = (data: FormValues) => {
        cambiarEstado.mutate(
            // { activoId, estado: data.estado, observaciones: data.observaciones || undefined },
            { activoId, estado: data.estado, observaciones: vacioAIndefinido(data.observaciones) },
            {
                onSuccess: () => {
                    toast.success(
                        esDeBaja ? 'Equipo dado de baja' : 'Estado actualizado',
                        { description: nombreActivo }
                    );
                    onClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo="Cambiar estado del equipo">
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
                <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
                    <p className="text-xs text-text-muted uppercase tracking-wide mb-0.5">Equipo</p>
                    <p className="text-sm font-semibold text-text-main">{nombreActivo}</p>
                    <p className="text-xs text-text-muted mt-0.5">
                        Estado actual:{' '}
                        <span className={`font-medium px-1.5 py-0.5 rounded text-xs border ${ESTADO_COLORES[estadoActual]}`}>
                            {ESTADO_OPTIONS.find((o) => o.value === estadoActual)?.label ?? estadoActual}
                        </span>
                    </p>
                </div>

                {/* <div>
                    <label className="block text-sm font-medium text-text-muted mb-2">
                        Nuevo estado <span className="text-red-500">*</span>
                    </label>
                    <div className="space-y-2">
                        {opcionesDisponibles.map((opcion) => (
                            <label
                                key={opcion.value}
                                className={`
                                    flex items-start gap-3 p-3 rounded-lg border cursor-pointer
                                    transition-colors hover:bg-surface-muted
                                    has-[:checked]:border-brand-primary/40 has-[:checked]:bg-brand-primary/5
                                    ${opcion.value === estadoActual ? 'opacity-50 cursor-not-allowed' : ''}
                                    ${opcion.value === 'DE_BAJA' ? 'hover:border-rose-500/40 has-[:checked]:border-rose-500/40 has-[:checked]:bg-rose-500/5' : ''}
                                    border-ui-border
                                `}
                            >
                                <input
                                    type="radio"
                                    value={opcion.value}
                                    disabled={opcion.value === estadoActual}
                                    {...register('estado')}
                                    className="mt-0.5 accent-brand-primary focus:ring-brand-primary flex-shrink-0"
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-text-main">{opcion.label}</p>
                                    <p className="text-xs text-text-muted mt-0.5">{opcion.descripcion}</p>
                                </div>
                            </label>
                        ))}
                    </div>
                    {errors.estado && <p className="mt-1 text-xs text-red-500">{errors.estado.message}</p>}
                </div> */}
                <fieldset>
                    <legend className="block text-sm font-medium text-text-muted mb-2">
                        Nuevo estado <span className="text-red-500">*</span>
                    </legend>
                    <div className="space-y-2">
                        {opcionesDisponibles.map((opcion) => (
                            <label
                                key={opcion.value}
                                className={`
                                flex items-start gap-3 p-3 rounded-lg border cursor-pointer
                                transition-colors hover:bg-surface-muted
                                has-[:checked]:border-brand-primary/40 has-[:checked]:bg-brand-primary/5
                                ${opcion.value === estadoActual ? 'opacity-50 cursor-not-allowed' : ''}
                                ${opcion.value === 'DE_BAJA' ? 'hover:border-rose-500/40 has-[:checked]:border-rose-500/40 has-[:checked]:bg-rose-500/5' : ''}
                                border-ui-border
                                `}
                            >
                                <input
                                    type="radio"
                                    value={opcion.value}
                                    disabled={opcion.value === estadoActual}
                                    {...register('estado')}
                                    className="mt-0.5 accent-brand-primary focus:ring-brand-primary flex-shrink-0"
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-text-main">{opcion.label}</p>
                                    <p className="text-xs text-text-muted mt-0.5">{opcion.descripcion}</p>
                                </div>
                            </label>
                        ))}
                    </div>
                    {errors.estado && <p className="mt-1 text-xs text-red-500">{errors.estado.message}</p>}
                </fieldset>

                {esDeBaja && (
                    <div className="flex items-start gap-2 p-3 bg-rose-500/5 rounded-lg border border-rose-500/20">
                        <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-rose-700 dark:text-rose-400">
                            Dar de baja un activo es una acción permanente para efectos patrimoniales. El equipo quedará
                            inactivo y no podrá recibir nuevos tickets ni mantenimientos.
                        </p>
                    </div>
                )}

                <CampoTextoConContador
                    id="observaciones"
                    label={esDeBaja ? 'Observaciones' : 'Observaciones (opcional)'}
                    requerido={esDeBaja}
                    maxLength={MAX_OBSERVACIONES}
                    valorActual={observacionesActual}
                    error={errors.observaciones?.message}
                    rows={3}
                    placeholder={esDeBaja ? 'Motivo de la baja (requerido)...' : 'Notas sobre el cambio de estado...'}
                    registration={register('observaciones')}
                />

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={cambiarEstado.isPending}
                        className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={cambiarEstado.isPending}
                        className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-all duration-300 disabled:opacity-70 ${esDeBaja ? 'bg-rose-600 hover:brightness-110' : 'bg-brand-primary hover:shadow-glow hover:brightness-105'
                            }`}
                    >
                        {cambiarEstado.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {esDeBaja ? 'Dar de baja' : 'Confirmar cambio'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};