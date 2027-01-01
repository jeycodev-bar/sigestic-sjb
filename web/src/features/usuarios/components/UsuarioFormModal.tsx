// web/src/features/usuarios/components/UsuarioFormModal.tsx
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useCrearUsuario, useActualizarUsuario } from '../hooks/useUsuarios';
import { useAreas } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { UsuarioAdmin } from '../api/usuarios.api';
import { vacioAIndefinido } from '../../../utils/formulario.util';
import { CampoPassword } from '../../../components/ui/CampoPassword';
import { problemaPassword } from '../../../lib/password';

const construirSchema = (esEdicion: boolean) => z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    email: z.email('Correo inválido'),
    password: esEdicion ? z.string().optional() : z.string().superRefine((valor, ctx) => {
        const problema = problemaPassword(valor);
        if (problema) ctx.addIssue({ code: 'custom', message: problema });
    }),
    rol: z.enum(['SOLICITANTE', 'TECNICO', 'ADMINISTRADOR']),
    area_id: z.string().optional(),
});

type FormValues = z.infer<ReturnType<typeof construirSchema>>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    usuarioEditar?: UsuarioAdmin | null;
}

const ROL_DESCRIPCION: Record<string, string> = {
    SOLICITANTE: 'Puede crear y consultar sus propios tickets',
    TECNICO: 'Gestiona tickets e inventario TIC',
    ADMINISTRADOR: 'Acceso total al sistema y reportes',
};

const getInputClass = (hasError: boolean) =>
    `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
    } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`;

export const UsuarioFormModal = ({ isOpen, onClose, usuarioEditar }: Props) => {
    const crearUsuario = useCrearUsuario();
    const actualizarUsuario = useActualizarUsuario();
    const { data: areas = [] } = useAreas();

    const [advertencia, setAdvertencia] = useState<string | null>(null);
    const [activosAfectados, setActivosAfectados] = useState<{ id: string; codigo_patrimonial: string; descripcion: string }[]>([]);

    const esEdicion = !!usuarioEditar;
    const isPending = esEdicion ? actualizarUsuario.isPending : crearUsuario.isPending;
    const schema = useMemo(() => construirSchema(esEdicion), [esEdicion]);

    const { register, handleSubmit, control, formState: { errors }, reset } =
        useForm<FormValues>({
            resolver: zodResolver(schema),
            defaultValues: usuarioEditar
                ? {
                    nombre: usuarioEditar.nombre,
                    email: usuarioEditar.email,
                    password: '',
                    rol: usuarioEditar.rol,
                    area_id: usuarioEditar.area?.id ?? '',
                }
                : { rol: 'SOLICITANTE' },
        });

    const rolSeleccionado = useWatch({ control, name: 'rol' });

    const handleClose = () => {
        setAdvertencia(null);
        setActivosAfectados([]);
        onClose();
    };

    const onSubmit = (data: FormValues) => {
        // if (esEdicion && usuarioEditar) {
        if (esEdicion) {
            actualizarUsuario.mutate(
                {
                    id: usuarioEditar.id,
                    data: {
                        nombre: data.nombre,
                        email: data.email,
                        rol: data.rol,
                        // area_id: data.area_id || undefined,
                        area_id: vacioAIndefinido(data.area_id),
                    },
                },
                {
                    onSuccess: (respuesta) => {
                        if (respuesta.advertencia) {
                            setAdvertencia(respuesta.advertencia);
                            setActivosAfectados(respuesta.activosAfectados);
                        } else {
                            toast.success('Usuario actualizado', { description: data.nombre });
                            reset();
                            handleClose();
                        }
                    },
                }
            );
        } else {
            // crearUsuario.mutate(
            //     {
            //         nombre: data.nombre,
            //         email: data.email,
            //         password: data.password!,
            //         rol: data.rol,
            //         area_id: data.area_id || undefined,
            //     },
            //     {
            //         onSuccess: () => {
            //             toast.success('Usuario registrado', { description: data.nombre });
            //             reset();
            //             handleClose();
            //         },
            //     }
            // );

            if (!data.password) {
                // No debería ocurrir: el schema exige password (mínimo 8 caracteres)
                // cuando esEdicion=false, pero construirSchema() decide el tipo con un
                // ternario en runtime — TypeScript no puede discriminarlo estáticamente,
                // así que FormValues['password'] queda como string | undefined siempre.
                // Se valida en runtime en vez de forzarlo con `!`.
                toast.error('La contraseña es obligatoria para crear un usuario.');
                return;
            }
            crearUsuario.mutate(
                {
                    nombre: data.nombre,
                    email: data.email,
                    password: data.password,
                    rol: data.rol,
                    area_id: vacioAIndefinido(data.area_id),
                },
                {
                    onSuccess: () => {
                        toast.success('Usuario registrado', { description: data.nombre });
                        reset();
                        handleClose();
                    },
                }
            );

        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleClose}
            titulo={esEdicion ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
            maxWidth="max-w-lg"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                {advertencia && (
                    <div className="flex items-start gap-2 p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Usuario actualizado con observación</p>
                            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">{advertencia}</p>
                            {activosAfectados.length > 0 && (
                                <ul className="mt-2 space-y-0.5">
                                    {activosAfectados.map((a) => (
                                        <li key={a.id} className="text-xs text-amber-700 dark:text-amber-400 font-mono">
                                            [{a.codigo_patrimonial}] {a.descripcion}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <button type="button" onClick={handleClose} className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400 underline">
                                Entendido, cerrar
                            </button>
                        </div>
                    </div>
                )}

                <div>
                    <label htmlFor="usuario-nombre" className="block text-sm font-medium text-text-muted">
                        Nombre completo <span className="text-red-500">*</span>
                    </label>
                    <input id="usuario-nombre" {...register('nombre')} placeholder="Ej. Juan Pérez García" className={getInputClass(!!errors.nombre)} />
                    {errors.nombre && <p className="mt-1 text-xs text-red-500">{errors.nombre.message}</p>}
                </div>

                <div>
                    <label htmlFor="usuario-email" className="block text-sm font-medium text-text-muted">
                        Correo electrónico <span className="text-red-500">*</span>
                    </label>
                    <input id="usuario-email" type="email" {...register('email')} placeholder="usuario@municipalidadsjb.gob.pe" className={getInputClass(!!errors.email)} />
                    {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                </div>

                {!esEdicion && (
                    <div>
                        <label htmlFor="usuario-password" className="block text-sm font-medium text-text-muted">
                            Contraseña temporal <span className="text-red-500">*</span>
                        </label>
                        <CampoPassword id="usuario-password" autoComplete="new-password" {...register('password')} placeholder="Temporal, mínimo 12 caracteres" className={getInputClass(!!errors.password)} />
                        {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
                    </div>
                )}

                <div>
                    <label htmlFor="usuario-rol" className="block text-sm font-medium text-text-muted">
                        Rol <span className="text-red-500">*</span>
                    </label>
                    <select id="usuario-rol" {...register('rol')} className={getInputClass(false)}>
                        <option value="SOLICITANTE">Solicitante</option>
                        <option value="TECNICO">Técnico TIC</option>
                        <option value="ADMINISTRADOR">Administrador</option>
                    </select>
                    {/* {rolSeleccionado && <p className="mt-1 text-xs text-text-muted">{ROL_DESCRIPCION[rolSeleccionado]}</p>} */}
                    <p className="mt-1 text-xs text-text-muted">{ROL_DESCRIPCION[rolSeleccionado]}</p>
                </div>

                <div>
                    <label htmlFor="usuario-area-id" className="block text-sm font-medium text-text-muted">Área de trabajo</label>
                    <select id="usuario-area-id" {...register('area_id')} className={getInputClass(false)}>
                        <option value="">Sin área asignada</option>
                        {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                    </select>
                </div>

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={handleClose}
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
                        {esEdicion ? 'Guardar cambios' : 'Registrar usuario'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};