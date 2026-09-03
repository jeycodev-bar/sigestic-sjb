// web/src/features/inventario/components/AsignarUsuarioModal.tsx
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, UserCheck, UserMinus, AlertCircle, AlertTriangle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAsignarUsuario } from '../hooks/useInventario';
import { api } from '../../../config/axios';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { ActivoDetalle } from '../../../types';

const schema = z.object({ usuario_id: z.string() });
type FormValues = z.infer<typeof schema>;

interface UsuarioConArea {
    id: string;
    nombre: string;
    email: string;
    rol: string;
    area_id: string | null;
    area: { id: string; nombre: string } | null;
}

const ROL_LABEL: Record<string, string> = {
    ADMINISTRADOR: 'Administrador',
    TECNICO: 'Técnico TIC',
    SOLICITANTE: 'Funcionario',
};

interface Props {
    isOpen: boolean;
    onClose: () => void;
    activo: ActivoDetalle | null;
}

export const AsignarUsuarioModal = ({ isOpen, onClose, activo }: Props) => {
    const asignar = useAsignarUsuario();
    const [advertencia, setAdvertencia] = useState<string | null>(null);

    const { data: usuarios = [], isLoading: loadingUsuarios, isError: errorUsuarios } = useQuery({
        queryKey: ['usuarios-para-asignar'],
        queryFn: async (): Promise<UsuarioConArea[]> => {
            const r = await api.get<{ success: boolean; data: UsuarioConArea[] }>('/usuarios/para-asignar');
            return r.data.data ?? [];
        },
        enabled: isOpen && !!activo,
        staleTime: 1000 * 60 * 5,
    });

    const { register, control, handleSubmit } = useForm<FormValues>({
        resolver: zodResolver(schema),
        // defaultValues: { usuario_id: '' },
        defaultValues: { usuario_id: activo?.usuario_asignado?.id ?? '' },
    });

    const usuarioIdSeleccionado = useWatch({ control, name: 'usuario_id' });

    // useEffect(() => {
    //     if (!isOpen) return;
    //     reset({ usuario_id: activo?.usuario_asignado?.id ?? '' });
    // }, [activo?.id, activo?.usuario_asignado?.id, isOpen, reset]);

    const usuariosDelArea = usuarios.filter((u) => u.area_id === activo?.area_id);
    const usuariosOtrasAreas = usuarios.filter((u) => u.area_id !== activo?.area_id);
    const usuarioSeleccionado = usuarios.find((u) => u.id === usuarioIdSeleccionado);
    const esAreaDiferente = !!usuarioSeleccionado && !!activo && usuarioSeleccionado.area_id !== activo.area_id;

    if (!isOpen || !activo) return null;

    const handleClose = () => { setAdvertencia(null); onClose() };

    const onSubmit = (data: FormValues) => {
        const usuarioId = data.usuario_id === '' ? null : data.usuario_id;
        setAdvertencia(null);

        asignar.mutate(
            { activoId: activo.id, usuarioId },
            {
                // NOTA: idealmente el tipo de retorno de useAsignarUsuario ya debería
                // declarar { activo, advertencia } en su definición (useInventario.ts),
                // así este onSuccess recibe el tipo correcto sin necesitar un cast acá.
                onSuccess: (respuesta) => {
                    if (respuesta.advertencia) {
                        setAdvertencia(respuesta.advertencia);
                    } else {
                        handleClose();
                    }
                },
            }
        );
    };

    const handleDesasignar = () => {
        asignar.mutate({ activoId: activo.id, usuarioId: null }, { onSuccess: handleClose });
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo="Asignar responsable" icono={UserCheck}>
            <div className="p-5 space-y-4">
                {advertencia && (
                    <div className="flex items-start gap-2 p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Asignación realizada con observación</p>
                            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">{advertencia}</p>
                            <button type="button" onClick={handleClose} className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400 underline">
                                Entendido, cerrar
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1">Equipo</p>
                    <p className="text-sm font-semibold text-text-main">{activo.marca} {activo.modelo}</p>
                    <p className="text-xs font-mono text-text-muted mt-0.5">{activo.codigo_patrimonial}</p>
                    <p className="text-xs text-text-muted mt-1">
                        Área del equipo: <span className="font-medium text-text-main">{activo.area?.nombre ?? '—'}</span>
                    </p>
                </div>

                {activo.usuario_asignado && (
                    <div className="flex items-center justify-between p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                        <div>
                            <p className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-0.5">Responsable actual</p>
                            <p className="text-sm font-semibold text-text-main">{activo.usuario_asignado.nombre}</p>
                            <p className="text-xs text-text-muted">{activo.usuario_asignado.email}</p>
                        </div>
                        <button
                            type="button"
                            onClick={handleDesasignar}
                            disabled={asignar.isPending}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 border border-rose-500/30 rounded-md hover:bg-rose-500/10 disabled:opacity-50 transition-colors"
                        >
                            <UserMinus className="h-3.5 w-3.5" />
                            Remover
                        </button>
                    </div>
                )}

                {esAreaDiferente && (
                    <div className="flex items-start gap-2 p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700 dark:text-amber-400">
                            Este usuario pertenece al área{' '}
                            <span className="font-semibold">{usuarioSeleccionado?.area?.nombre ?? 'otra área'}</span>,
                            diferente al área del equipo. Puedes continuar, pero verifica que la asignación sea correcta.
                        </p>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {loadingUsuarios ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-text-muted">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Cargando usuarios...
                        </div>
                    ) : errorUsuarios ? (
                        <div className="flex items-center gap-2 py-4 text-sm text-rose-500">
                            <AlertCircle className="h-4 w-4" />
                            Error al cargar los usuarios. Intenta de nuevo.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <label className="flex items-center gap-3 p-3 rounded-lg border border-ui-border cursor-pointer hover:bg-surface-muted transition-colors has-[:checked]:border-brand-primary/40 has-[:checked]:bg-brand-primary/5">
                                <input type="radio" value="" {...register('usuario_id')} className="accent-brand-primary focus:ring-brand-primary" />
                                <p className="text-sm text-text-placeholder italic">Sin responsable asignado</p>
                            </label>

                            {usuariosDelArea.length > 0 && (
                                <GrupoUsuarios
                                    titulo={`Área del equipo — ${activo.area?.nombre ?? ''}`}
                                    colorIndicador="bg-emerald-500"
                                    usuarios={usuariosDelArea}
                                    register={register}
                                    esAreaDiferente={false}
                                />
                            )}

                            {usuariosDelArea.length === 0 && !loadingUsuarios && (
                                <div className="p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                                    <p className="text-xs text-amber-700 dark:text-amber-400">
                                        No hay usuarios activos registrados en el área{' '}
                                        <span className="font-semibold">{activo.area?.nombre ?? '—'}</span>.
                                    </p>
                                </div>
                            )}

                            {usuariosOtrasAreas.length > 0 && (
                                <GrupoUsuariosColapsable count={usuariosOtrasAreas.length} usuarios={usuariosOtrasAreas} register={register} />
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={asignar.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={asignar.isPending || loadingUsuarios}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                        >
                            {asignar.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            {usuarioIdSeleccionado === '' ? 'Confirmar sin responsable' : 'Confirmar asignación'}
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};

interface GrupoUsuariosProps {
    titulo: string;
    colorIndicador: string;
    usuarios: UsuarioConArea[];
    register: ReturnType<typeof useForm<FormValues>>['register'];
    esAreaDiferente: boolean;
}

const GrupoUsuarios = ({ titulo, colorIndicador, usuarios, register, esAreaDiferente }: GrupoUsuariosProps) => (
    <div>
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full inline-block ${colorIndicador}`} />
            {titulo}
        </p>
        <div className="space-y-1.5">
            {usuarios.map((u) => <FilaUsuarioRadio key={u.id} usuario={u} register={register} esAreaDiferente={esAreaDiferente} />)}
        </div>
    </div>
);

interface GrupoUsuariosColapsableProps {
    count: number;
    usuarios: UsuarioConArea[];
    register: ReturnType<typeof useForm<FormValues>>['register'];
}

const GrupoUsuariosColapsable = ({ count, usuarios, register }: GrupoUsuariosColapsableProps) => {
    const [expandido, setExpandido] = useState(false);

    return (
        <div>
            <button
                type="button"
                onClick={() => setExpandido((v) => !v)}
                className="text-xs font-semibold text-text-placeholder uppercase tracking-wide mb-2 flex items-center gap-1.5 hover:text-text-muted transition-colors"
            >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 inline-block" />
                Otras áreas ({count})
                <span className="ml-1">{expandido ? '▲' : '▼'}</span>
            </button>
            {expandido && (
                <div className="space-y-1.5">
                    {usuarios.map((u) => <FilaUsuarioRadio key={u.id} usuario={u} register={register} esAreaDiferente={true} />)}
                </div>
            )}
        </div>
    );
};

interface FilaUsuarioRadioProps {
    usuario: UsuarioConArea;
    register: ReturnType<typeof useForm<FormValues>>['register'];
    esAreaDiferente: boolean;
}

const FilaUsuarioRadio = ({ usuario, register, esAreaDiferente }: FilaUsuarioRadioProps) => (
    <label className={`
        flex items-center gap-3 p-3 rounded-lg border cursor-pointer
        hover:bg-surface-muted transition-colors
        has-[:checked]:border-brand-primary/40 has-[:checked]:bg-brand-primary/5
        ${esAreaDiferente ? 'border-amber-500/30 bg-amber-500/5' : 'border-ui-border'}
    `}>
        <input type="radio" value={usuario.id} {...register('usuario_id')} className="accent-brand-primary focus:ring-brand-primary flex-shrink-0" />
        <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-main truncate">{usuario.nombre}</p>
            <p className="text-xs text-text-placeholder truncate">{usuario.email}</p>
            {esAreaDiferente && usuario.area && (
                <div className="flex items-center gap-1 mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Área: {usuario.area.nombre}</span>
                </div>
            )}
        </div>
        <span className="flex-shrink-0 text-xs font-medium text-text-muted bg-surface-muted px-2 py-0.5 rounded">
            {ROL_LABEL[usuario.rol] ?? usuario.rol}
        </span>
    </label>
);