// web/src/features/usuarios/UsuariosPage.tsx
import { useState } from 'react';
import {
    Users, Plus, Loader2, AlertCircle, UserRoundCog,
    Inbox, FilterX, ShieldUser, Building2, Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUsuarios, useCambiarEstadoUsuario } from './hooks/useUsuarios';
import { UsuarioFormModal } from './components/UsuarioFormModal';
import { Paginador } from '../../components/ui/Paginador';
import { ContextDropdown, type DropdownItem } from '../../components/ui/ContextDropdown';
import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';
import { useAuth } from '../../hooks/useAuth';
import { useFiltrosPaginados } from '../../hooks/useFiltrosPaginados';
import type { RolUsuario } from '../../types';
import type { FiltrosUsuario, UsuarioAdmin } from './api/usuarios.api';
import { InputBusqueda } from '../../components/ui/InputBusqueda';

const ROL_CONFIG: Record<RolUsuario, { label: string; icon: typeof ShieldUser; className: string }> = {
    ADMINISTRADOR: { label: 'Administrador', icon: ShieldUser, className: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20' },
    TECNICO: { label: 'Técnico TIC', icon: UserRoundCog, className: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20' },
    SOLICITANTE: { label: 'Solicitante', icon: Building2, className: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20' },
};

const COLUMNAS = [
    { label: 'Usuario', minWidth: 'min-w-[240px]' },
    { label: 'Rol', minWidth: 'min-w-[150px]' },
    { label: 'Área', minWidth: 'min-w-[180px]' },
    { label: 'Estado', minWidth: 'min-w-[120px]' },
    { label: 'Acciones', minWidth: 'min-w-[140px]' },
] as const;

const inputStyles = "block w-full rounded-xl border border-ui-border bg-surface-muted/50 px-3.5 py-2.5 text-sm text-text-main transition-all focus:border-brand-primary focus:bg-surface-main focus:ring-4 focus:ring-brand-primary/10 hover:border-ui-border hover:bg-surface-muted outline-none cursor-pointer";

type FiltrosPropiosUsuario = Omit<FiltrosUsuario, 'page' | 'limit'>;

export const UsuariosPage = () => {
    const { user } = useAuth();
    const { filtros, actualizarFiltros, limpiarFiltros, pagination } =
        useFiltrosPaginados<FiltrosPropiosUsuario>({}, { initialLimit: 20 });

    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setFormOpen] = useState(false);
    const [usuarioEditar, setUsuarioEditar] = useState<UsuarioAdmin | null>(null);

    const [usuarioConfirmar, setUsuarioConfirmar] = useState<UsuarioAdmin | null>(null);

    const { data: resultado, isLoading, isFetching, isError } = useUsuarios(filtros);
    const cambiarEstado = useCambiarEstadoUsuario();

    const usuarios = resultado?.data ?? [];
    const paginationMeta = resultado?.pagination ?? null;

    const handleBuscar = () => actualizarFiltros({ busqueda: busquedaInput.trim() || undefined });
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };
    const handleFiltroRol = (rol: RolUsuario | '') => actualizarFiltros({ rol: rol || undefined });
    const handleFiltroActivo = (valor: string) => actualizarFiltros({ activo: valor === '' ? undefined : valor === 'true' });
    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    // const handleToggleEstado = (usuario: UsuarioAdmin) =>
    //     cambiarEstado.mutate(
    //         { id: usuario.id, activo: !usuario.activo },
    //         { onSuccess: () => toast.success(`Usuario ${!usuario.activo ? 'activado' : 'desactivado'}`, { description: usuario.nombre }) }
    //     );

    const abrirCrear = () => { setUsuarioEditar(null); setFormOpen(true); };
    const abrirEditar = (usuario: UsuarioAdmin) => { setUsuarioEditar(usuario); setFormOpen(true); };
    const cerrarForm = () => { setFormOpen(false); setUsuarioEditar(null); };

    const hayFiltrosActivos = !!filtros.busqueda || !!filtros.rol || filtros.activo !== undefined;

    return (
        <div className="mx-auto max-w-7xl space-y-8 pb-12 animate-fadeIn">

            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-col gap-1.5">
                    <h1 className="text-3xl font-extrabold text-text-main tracking-tight flex items-center gap-3">
                        <div className="p-2.5 bg-brand-primary/10 rounded-xl">
                            <Users className="h-7 w-7 text-brand-primary" />
                        </div>
                        Gestión de Usuarios
                    </h1>
                    <p className="text-base text-text-muted max-w-2xl ml-1">
                        Administra las cuentas del personal de la municipalidad y sus niveles de acceso.
                    </p>
                </div>
                <button
                    onClick={abrirCrear}
                    // className="group relative inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:shadow-glow hover:brightness-105 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary w-full sm:w-auto justify-center"
                    className="btn flex items-center justify-center gap-2 px-5 py-2.5 font-medium 
                    hover:scale-105 text-sm w-full sm:w-auto"
                >
                    <Plus className="h-5 w-5 group-hover:scale-110 transition-transform" aria-hidden />
                    Nuevo usuario
                </button>
            </header>

            <section aria-label="Filtros de búsqueda" className="flex flex-col xl:flex-row items-center gap-4 rounded-2xl border border-ui-border bg-surface-main p-5 shadow-sm">
                <div className="flex-1 w-full min-w-0">
                    <InputBusqueda
                        value={busquedaInput}
                        onChange={setBusquedaInput}
                        onBuscar={handleBuscar}
                        onClear={handleClearBusqueda}
                        placeholder="Buscar por nombre o correo electrónico..."
                        ariaLabel="Buscar usuarios"
                        className="w-full"
                    />
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full xl:w-auto">
                    <div className="flex-1 sm:flex-none relative min-w-[160px]">
                        <select value={filtros.rol ?? ''} onChange={(e) => handleFiltroRol(e.target.value as RolUsuario | '')} className={inputStyles} aria-label="Filtrar por rol">
                            <option value="">Todos los roles</option>
                            <option value="SOLICITANTE">Solicitante</option>
                            <option value="TECNICO">Técnico TIC</option>
                            <option value="ADMINISTRADOR">Administrador</option>
                        </select>
                    </div>

                    <div className="flex-1 sm:flex-none relative min-w-[160px]">
                        <select value={filtros.activo === undefined ? '' : String(filtros.activo)} onChange={(e) => handleFiltroActivo(e.target.value)} className={inputStyles} aria-label="Filtrar por estado">
                            <option value="">Todos los estados</option>
                            <option value="true">Activos</option>
                            <option value="false">Inactivos</option>
                        </select>
                    </div>

                    <button
                        onClick={handleBuscar}
                        className="flex-1 sm:flex-none rounded-xl bg-brand-primary px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:shadow-glow hover:brightness-105 active:scale-[0.98]"
                    >
                        Filtrar
                    </button>
                </div>

                <div className="flex items-center gap-4 w-full xl:w-auto xl:ml-2 justify-between xl:justify-start">
                    {hayFiltrosActivos ? (
                        <button
                            onClick={handleLimpiarFiltros}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-600 hover:text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2 rounded-lg transition-colors"
                            title="Limpiar filtros"
                        >
                            <FilterX className="h-4 w-4" />
                            <span className="hidden sm:inline">Limpiar</span>
                        </button>
                    ) : (
                        <div className="hidden xl:block w-[88px]" />
                    )}

                    {isFetching && !isLoading && (
                        <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary bg-brand-primary/10 px-3 py-2 rounded-lg">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Sincronizando...</span>
                        </div>
                    )}
                </div>
            </section>

            {isLoading && (
                <div role="status" aria-label="Cargando usuarios" className="flex flex-col h-64 items-center justify-center gap-4 rounded-2xl border border-ui-border bg-surface-main shadow-sm animate-fadeIn">
                    <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
                    <p className="text-sm font-medium text-text-muted">Cargando base de usuarios...</p>
                </div>
            )}

            {isError && (
                <div role="alert" className="flex items-start gap-4 p-5 bg-rose-500/5 rounded-2xl border border-rose-500/20 text-rose-800 dark:text-rose-400 shadow-sm animate-fadeInScale">
                    <AlertCircle className="h-6 w-6 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                        <p className="text-sm font-bold">Error de conexión</p>
                        <p className="text-sm mt-1 text-rose-700/90 dark:text-rose-400/90">
                            No se pudieron cargar los usuarios. Verifica tu conexión a internet o intenta refrescar la página.
                        </p>
                    </div>
                </div>
            )}

            {!isLoading && !isError && (
                <section className="bg-surface-main rounded-2xl border border-ui-border shadow-sm overflow-hidden animate-fadeIn">
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm divide-y divide-ui-divider">
                            <thead className="sticky top-0 z-10">
                                <tr>
                                    {COLUMNAS.map((col) => (
                                        <th key={col.label} scope="col" className={`${col.minWidth} px-6 py-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider bg-surface-main/95 backdrop-blur-sm border-b border-ui-border`}>
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ui-divider">
                                {usuarios.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-6 py-20">
                                            <div className="flex flex-col items-center justify-center text-center">
                                                <div className="h-16 w-16 rounded-full bg-surface-muted border-2 border-dashed border-ui-border flex items-center justify-center mb-4">
                                                    <Inbox className="h-8 w-8 text-text-placeholder" />
                                                </div>
                                                <h3 className="text-lg font-bold text-text-main mb-1">No se encontraron usuarios</h3>
                                                <p className="text-sm text-text-muted max-w-sm">
                                                    {hayFiltrosActivos
                                                        ? 'No hay registros que coincidan con los filtros de búsqueda actuales. Intenta modificar tus criterios.'
                                                        : 'Aún no hay usuarios registrados en el sistema.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    usuarios.map((usuario) => (
                                        <FilaUsuario
                                            key={usuario.id}
                                            usuario={usuario}
                                            esUnoMismo={usuario.id === user?.id}
                                            // onToggleEstado={() => handleToggleEstado(usuario)}
                                            onToggleEstado={() => setUsuarioConfirmar(usuario)}
                                            onEditar={() => abrirEditar(usuario)}
                                            isMutating={cambiarEstado.isPending}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {paginationMeta && usuarios.length > 0 && (
                        <div className="border-t border-ui-border bg-surface-muted px-6 py-4">
                            <Paginador
                                meta={paginationMeta}
                                onCambiarPagina={(p) => pagination.goToPage(p, paginationMeta?.totalPages)}
                                isLoading={isFetching}
                            />
                        </div>
                    )}
                </section>
            )}

            <UsuarioFormModal
                key={isFormOpen ? (usuarioEditar?.id ?? 'nuevo') : 'cerrado'}
                isOpen={isFormOpen}
                onClose={cerrarForm}
                usuarioEditar={usuarioEditar}
            />
            <ConfirmActionModal
                isOpen={!!usuarioConfirmar}
                onClose={() => setUsuarioConfirmar(null)}
                onConfirm={() => {
                    if (!usuarioConfirmar) return;
                    cambiarEstado.mutate(
                        { id: usuarioConfirmar.id, activo: !usuarioConfirmar.activo },
                        {
                            onSuccess: () => {
                                toast.success(`Usuario ${!usuarioConfirmar.activo ? 'activado' : 'desactivado'}`, { description: usuarioConfirmar.nombre });
                                setUsuarioConfirmar(null);
                            },
                        }
                    );
                }}
                titulo={usuarioConfirmar?.activo ? 'Desactivar usuario' : 'Activar usuario'}
                mensaje={
                    usuarioConfirmar?.activo
                        ? `¿Desactivar a "${usuarioConfirmar?.nombre}"? No podrá iniciar sesión hasta que lo reactives.`
                        : `¿Activar a "${usuarioConfirmar?.nombre}" nuevamente?`
                }
                isPending={cambiarEstado.isPending}
                variante={usuarioConfirmar?.activo ? 'danger' : 'default'}
                labelConfirmar={usuarioConfirmar?.activo ? 'Desactivar' : 'Activar'}
            />
        </div>
    );
};

interface FilaUsuarioProps {
    usuario: UsuarioAdmin;
    esUnoMismo: boolean;
    onToggleEstado: () => void;
    onEditar: () => void;
    isMutating: boolean;
}

const FilaUsuario = ({ usuario, esUnoMismo, onToggleEstado, onEditar, isMutating }: FilaUsuarioProps) => {
    const rolConf = ROL_CONFIG[usuario.rol];
    const RolIcon = rolConf.icon;

    const accionesUsuario: DropdownItem[] = [
        { label: 'Editar información', icon: Pencil, onClick: onEditar },
        // "Restablecer contraseña" y "Eliminar usuario" se agregan cuando
        // esas acciones estén implementadas en el backend.
    ];

    return (
        <tr className="group transition-colors duration-150 hover:bg-surface-rowHover">
            <td className="px-6 py-4 align-middle">
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-text-main group-hover:text-brand-primary transition-colors">
                        {usuario.nombre}
                    </span>
                    <span className="mt-0.5 text-xs text-text-muted">{usuario.email}</span>
                </div>
            </td>

            <td className="px-6 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${rolConf.className}`}>
                    <RolIcon className="h-3.5 w-3.5" aria-hidden />
                    {rolConf.label}
                </span>
            </td>

            <td className="px-6 py-4 align-middle whitespace-nowrap">
                {usuario.area?.nombre ? (
                    <span className="text-sm font-medium text-text-main">{usuario.area.nombre}</span>
                ) : (
                    <span className="text-text-placeholder font-bold">—</span>
                )}
            </td>

            <td className="px-6 py-4 align-middle whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5">
                        {usuario.activo && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-40" />
                        )}
                        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${usuario.activo ? 'bg-emerald-500' : 'bg-surface-hover'}`} />
                    </span>
                    <span className={`text-sm font-semibold ${usuario.activo ? 'text-text-main' : 'text-text-muted'}`}>
                        {usuario.activo ? 'Activo' : 'Inactivo'}
                    </span>
                </div>
            </td>

            {/* Acciones: para uno mismo, ni el switch ni el dropdown de gestión tienen
                sentido (no podés autodesactivarte ni autoeditarte el rol desde acá) —
                mostrar una insignia en vez de controles que "no responden" visualmente. */}
            <td className="px-6 py-4 align-middle whitespace-nowrap">
                {esUnoMismo ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-muted text-text-muted border border-ui-border">
                        Tú
                    </span>
                ) : (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onToggleEstado}
                            disabled={isMutating}
                            role="switch"
                            aria-checked={usuario.activo}
                            title={usuario.activo ? 'Desactivar usuario' : 'Activar usuario'}
                            className={`
                                relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent
                                transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-main
                                disabled:opacity-50 disabled:cursor-not-allowed
                                ${usuario.activo ? 'bg-emerald-500 hover:brightness-110' : 'bg-surface-hover hover:bg-ui-border'}
                            `}
                        >
                            <span className="sr-only">{usuario.activo ? 'Desactivar usuario' : 'Activar usuario'}</span>
                            <span
                                aria-hidden="true"
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${usuario.activo ? 'translate-x-5' : 'translate-x-0'}`}
                            />
                        </button>
                        <ContextDropdown items={accionesUsuario} ariaLabel={`Más acciones para ${usuario.nombre}`} />
                    </div>
                )}
            </td>
        </tr>
    );
};