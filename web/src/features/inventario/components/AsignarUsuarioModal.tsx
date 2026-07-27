// web/src/features/inventario/components/AsignarUsuarioModal.tsx
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Loader2, X, UserCheck, UserMinus,
    AlertCircle, AlertTriangle,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAsignarUsuario } from '../hooks/useInventario';
import { api } from '../../../config/axios';
import type { ActivoDetalle } from '../../../types';

// ── Schema ────────────────────────────────────────────────────────────────────
const schema = z.object({
    usuario_id: z.string(),
});

type FormValues = z.infer<typeof schema>;

// ── Tipos locales ─────────────────────────────────────────────────────────────
interface UsuarioConArea {
    id: string;
    nombre: string;
    email: string;
    rol: string;
    area_id: string | null;
    area: { id: string; nombre: string } | null;
}

// Tipo de la respuesta real del backend al asignar
// El servicio devuelve { activo, advertencia } pero el hook tipifica como Activo
interface RespuestaAsignacion {
    activo: ActivoDetalle;
    advertencia: string | null;
}

const ROL_LABEL: Record<string, string> = {
    ADMINISTRADOR: 'Administrador',
    TECNICO: 'Técnico TIC',
    SOLICITANTE: 'Funcionario',
};

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
    isOpen: boolean;
    onClose: () => void;
    activo: ActivoDetalle | null;
}

// ── Componente ────────────────────────────────────────────────────────────────
export const AsignarUsuarioModal = ({ isOpen, onClose, activo }: Props) => {
    const asignar = useAsignarUsuario();
    const [advertencia, setAdvertencia] = useState<string | null>(null);

    // queryKey estable — no depende de isOpen para evitar re-fetches innecesarios.
    // enabled: isOpen && !!activo controla cuándo se ejecuta.
    const {
        data: usuarios = [],
        isLoading: loadingUsuarios,
        isError: errorUsuarios,
    } = useQuery({
        queryKey: ['usuarios-para-asignar'],
        queryFn: async (): Promise<UsuarioConArea[]> => {
            // Endpoint específico — accesible por técnico y admin
            // Ya no recibe paginación, devuelve el listado completo para el modal
            const r = await api.get<{ success: boolean; data: UsuarioConArea[] }>(
                '/usuarios/para-asignar'
            );
            return r.data.data ?? [];
        },
        enabled: isOpen && !!activo,
        staleTime: 1000 * 60 * 5,
    });

    const { register, control, handleSubmit, reset } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { usuario_id: '' },
    });

    const usuarioIdSeleccionado = useWatch({ control, name: 'usuario_id' });

    // Reset sincronizado al abrir el modal o cambiar el activo seleccionado
    // SOLUCIÓN: Solo sincronizamos con la librería externa (RHF).
    // Eliminamos setAdvertencia(null) de aquí para evitar renderizados en cascada (React Compiler).
    useEffect(() => {
        if (!isOpen) return;
        reset({ usuario_id: activo?.usuario_asignado?.id ?? '' });
    }, [activo?.id, activo?.usuario_asignado?.id, isOpen, reset]);

    // ── Cálculos derivados — antes del early return ───────────────────────────
    const usuariosDelArea = usuarios.filter((u) => u.area_id === activo?.area_id);
    const usuariosOtrasAreas = usuarios.filter((u) => u.area_id !== activo?.area_id);

    const usuarioSeleccionado = usuarios.find((u) => u.id === usuarioIdSeleccionado);
    const esAreaDiferente =
        !!usuarioSeleccionado &&
        !!activo &&
        usuarioSeleccionado.area_id !== activo.area_id;

    // Early return siempre después de todos los hooks
    if (!isOpen || !activo) return null;

    // ── Handlers ──────────────────────────────────────────────────────────────

    // La advertencia se limpia correctamente al cerrar el modal de forma manual
    const handleClose = () => {
        setAdvertencia(null);
        onClose();
    };

    const onSubmit = (data: FormValues) => {
        const usuarioId = data.usuario_id === '' ? null : data.usuario_id;

        // Limpiamos la advertencia previa antes del nuevo intento
        setAdvertencia(null);

        asignar.mutate(
            { activoId: activo.id, usuarioId },
            {
                onSuccess: (rawRespuesta) => {
                    const respuesta = rawRespuesta as unknown as RespuestaAsignacion;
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
        asignar.mutate(
            { activoId: activo.id, usuarioId: null },
            { onSuccess: handleClose }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">

                {/* Header */}
                <div className="flex items-center gap-2 p-5 border-b flex-shrink-0">
                    <UserCheck className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">
                        Asignar responsable
                    </h3>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto flex-1">

                    {/* Advertencia post-asignación */}
                    {advertencia && (
                        <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                            <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-amber-800">
                                    Asignación realizada con observación
                                </p>
                                <p className="text-xs text-amber-700 mt-0.5">{advertencia}</p>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="mt-2 text-xs font-medium text-amber-700 underline"
                                >
                                    Entendido, cerrar
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Info del activo */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">
                            Equipo
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                            {activo.marca} {activo.modelo}
                        </p>
                        <p className="text-xs font-mono text-gray-400 mt-0.5">
                            {activo.codigo_patrimonial}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            Área del equipo:{' '}
                            <span className="font-medium">{activo.area?.nombre ?? '—'}</span>
                        </p>
                    </div>

                    {/* Responsable actual */}
                    {activo.usuario_asignado && (
                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                            <div>
                                <p className="text-xs font-medium text-blue-600 uppercase tracking-wide mb-0.5">
                                    Responsable actual
                                </p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {activo.usuario_asignado.nombre}
                                </p>
                                <p className="text-xs text-gray-500">
                                    {activo.usuario_asignado.email}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleDesasignar}
                                disabled={asignar.isPending}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-50 transition-colors"
                            >
                                <UserMinus className="h-3.5 w-3.5" />
                                Remover
                            </button>
                        </div>
                    )}

                    {/* Advertencia área diferente — reactiva */}
                    {esAreaDiferente && (
                        <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                            <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700">
                                Este usuario pertenece al área{' '}
                                <span className="font-semibold">
                                    {usuarioSeleccionado?.area?.nombre ?? 'otra área'}
                                </span>
                                , diferente al área del equipo. Puedes continuar, pero
                                verifica que la asignación sea correcta.
                            </p>
                        </div>
                    )}

                    {/* Lista de usuarios */}
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        {loadingUsuarios ? (
                            <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Cargando usuarios...
                            </div>
                        ) : errorUsuarios ? (
                            <div className="flex items-center gap-2 py-4 text-sm text-red-500">
                                <AlertCircle className="h-4 w-4" />
                                Error al cargar los usuarios. Intenta de nuevo.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {/* Sin responsable */}
                                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50">
                                    <input
                                        type="radio"
                                        value=""
                                        {...register('usuario_id')}
                                        className="text-blue-600 focus:ring-blue-500"
                                    />
                                    <p className="text-sm text-gray-400 italic">
                                        Sin responsable asignado
                                    </p>
                                </label>

                                {/* Usuarios del mismo área */}
                                {usuariosDelArea.length > 0 && (
                                    <GrupoUsuarios
                                        titulo={`Área del equipo — ${activo.area?.nombre ?? ''}`}
                                        colorIndicador="bg-green-500"
                                        usuarios={usuariosDelArea}
                                        register={register}
                                        esAreaDiferente={false}
                                    />
                                )}

                                {/* Sin usuarios en el área */}
                                {usuariosDelArea.length === 0 && !loadingUsuarios && (
                                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
                                        <p className="text-xs text-amber-700">
                                            No hay usuarios activos registrados en el área{' '}
                                            <span className="font-semibold">
                                                {activo.area?.nombre ?? '—'}
                                            </span>
                                            .
                                        </p>
                                    </div>
                                )}

                                {/* Usuarios de otras áreas — colapsable */}
                                {usuariosOtrasAreas.length > 0 && (
                                    <GrupoUsuariosColapsable
                                        count={usuariosOtrasAreas.length}
                                        usuarios={usuariosOtrasAreas}
                                        register={register}
                                    />
                                )}
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-2 border-t">
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={asignar.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={asignar.isPending || loadingUsuarios}
                                className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70 transition-colors"
                            >
                                {asignar.isPending && (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                )}
                                {usuarioIdSeleccionado === ''
                                    ? 'Confirmar sin responsable'
                                    : 'Confirmar asignación'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

// ── Subcomponentes ────────────────────────────────────────────────────────────

interface GrupoUsuariosProps {
    titulo: string;
    colorIndicador: string;
    usuarios: UsuarioConArea[];
    register: ReturnType<typeof useForm<FormValues>>['register'];
    esAreaDiferente: boolean;
}

const GrupoUsuarios = ({
    titulo, colorIndicador, usuarios, register, esAreaDiferente,
}: GrupoUsuariosProps) => (
    <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full inline-block ${colorIndicador}`} />
            {titulo}
        </p>
        <div className="space-y-1.5">
            {usuarios.map((u) => (
                <FilaUsuarioRadio
                    key={u.id}
                    usuario={u}
                    register={register}
                    esAreaDiferente={esAreaDiferente}
                />
            ))}
        </div>
    </div>
);

interface GrupoUsuariosColapsableProps {
    count: number;
    usuarios: UsuarioConArea[];
    register: ReturnType<typeof useForm<FormValues>>['register'];
}

const GrupoUsuariosColapsable = ({
    count, usuarios, register,
}: GrupoUsuariosColapsableProps) => {
    const [expandido, setExpandido] = useState(false);

    return (
        <div>
            <button
                type="button"
                onClick={() => setExpandido((v) => !v)}
                className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5 hover:text-gray-600 transition-colors"
            >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 inline-block" />
                Otras áreas ({count})
                <span className="ml-1">{expandido ? '▲' : '▼'}</span>
            </button>
            {expandido && (
                <div className="space-y-1.5">
                    {usuarios.map((u) => (
                        <FilaUsuarioRadio
                            key={u.id}
                            usuario={u}
                            register={register}
                            esAreaDiferente={true}
                        />
                    ))}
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

const FilaUsuarioRadio = ({
    usuario, register, esAreaDiferente,
}: FilaUsuarioRadioProps) => (
    <label className={`
        flex items-center gap-3 p-3 rounded-lg border cursor-pointer
        hover:bg-gray-50 transition-colors
        has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50
        ${esAreaDiferente ? 'border-amber-200 bg-amber-50/30' : 'border-gray-200'}
    `}>
        <input
            type="radio"
            value={usuario.id}
            {...register('usuario_id')}
            className="text-blue-600 focus:ring-blue-500 flex-shrink-0"
        />
        <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 truncate">
                {usuario.nombre}
            </p>
            <p className="text-xs text-gray-400 truncate">{usuario.email}</p>

            {esAreaDiferente && usuario.area && (
                <div className="flex items-center gap-1 mt-0.5 text-xs text-amber-600">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span className="truncate">
                        Área: {usuario.area.nombre}
                    </span>
                </div>
            )}
        </div>
        <span className="flex-shrink-0 text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
            {ROL_LABEL[usuario.rol] ?? usuario.rol}
        </span>
    </label>
);