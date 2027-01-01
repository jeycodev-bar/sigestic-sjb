// web/src/features/usuarios/UsuariosPage.tsx
import { RestablecerPasswordModal } from './components/RestablecerPasswordModal';
import { useState } from 'react';
import {
    Users, Plus, UserRoundCog,
    ShieldUser, Building2, Pencil, KeyRound,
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
import {
    PageHeader, FilterBar, Button, StatusBadge, DataTable,
    type StatusConfigEntry, type DataTableColumn,
} from '../../components/ui';

const ROL_CONFIG: Record<RolUsuario, StatusConfigEntry> = {
    ADMINISTRADOR: { label: 'Administrador', tone: 'indigo', icon: ShieldUser },
    TECNICO: { label: 'Técnico TIC', tone: 'orange', icon: UserRoundCog },
    SOLICITANTE: { label: 'Solicitante', tone: 'blue', icon: Building2 },
};

const COLUMNAS: DataTableColumn[] = [
    { key: 'usuario', label: 'Usuario', minWidth: 'min-w-[240px]' },
    { key: 'rol', label: 'Rol', minWidth: 'min-w-[150px]' },
    { key: 'area', label: 'Área', minWidth: 'min-w-[180px]' },
    { key: 'estado', label: 'Estado', minWidth: 'min-w-[120px]' },
    { key: 'acciones', label: 'Acciones', minWidth: 'min-w-[140px]' },
];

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
    const [usuarioRestablecer, setUsuarioRestablecer] = useState<UsuarioAdmin | null>(null);

    const usuarios = resultado?.data ?? [];
    const paginationMeta = resultado?.pagination ?? null;

    const handleBuscar = () => { actualizarFiltros({ busqueda: busquedaInput.trim() || undefined }); };
    const handleClearBusqueda = () => {
        if (filtros.busqueda) actualizarFiltros({ busqueda: undefined });
        setBusquedaInput('');
    };
    const handleFiltroRol = (rol: RolUsuario | '') => { actualizarFiltros({ rol: rol || undefined }); };
    const handleFiltroActivo = (valor: string) => { actualizarFiltros({ activo: valor === '' ? undefined : valor === 'true' }); };
    const handleLimpiarFiltros = () => { setBusquedaInput(''); limpiarFiltros(); };

    const abrirCrear = () => { setUsuarioEditar(null); setFormOpen(true); };
    const abrirEditar = (usuario: UsuarioAdmin) => { setUsuarioEditar(usuario); setFormOpen(true); };
    const cerrarForm = () => { setFormOpen(false); setUsuarioEditar(null); };

    const hayFiltrosActivos = !!filtros.busqueda || !!filtros.rol || filtros.activo !== undefined;

    return (
        <div className="mx-auto max-w-7xl space-y-8 pb-12 animate-fadeIn">
            {/* FIX (6): mismo PageHeader que el resto de páginas — sin size="lg" —
                para que los 6 módulos compartan exactamente el mismo tamaño de
                ícono, tipografía y espaciado. */}
            <PageHeader
                icon={Users}
                title="Gestión de Usuarios"
                description="Administra las cuentas del personal de la municipalidad y sus niveles de acceso."
                actions={<Button icon={Plus} responsiveWidth onClick={abrirCrear}>Nuevo usuario</Button>}
            />

            {/* FIX (4): el buscador ya no es flex-1 (eso forzaba el salto de línea) —
                usa el mismo ancho fijo "w-full sm:w-64" que Mantenimientos/
                Inventario/Tickets, así los selects y "Filtrar" entran en la misma fila. */}
            <FilterBar
                hasActiveFilters={hayFiltrosActivos}
                onClearFilters={handleLimpiarFiltros}
                isFetching={isFetching && !isLoading}
                fetchingLabel="Sincronizando…"
            >
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda}
                    placeholder="Buscar por nombre o correo electrónico..."
                    ariaLabel="Buscar usuarios"
                    className="w-full sm:w-64 shrink-0"
                />

                <select
                    value={filtros.rol ?? ''}
                    onChange={(e) => { handleFiltroRol(e.target.value as RolUsuario | ''); }}
                    className={`${inputStyles} sm:w-auto sm:min-w-[160px]`}
                    aria-label="Filtrar por rol"
                >
                    <option value="">Todos los roles</option>
                    <option value="SOLICITANTE">Solicitante</option>
                    <option value="TECNICO">Técnico TIC</option>
                    <option value="ADMINISTRADOR">Administrador</option>
                </select>

                <select
                    value={filtros.activo === undefined ? '' : String(filtros.activo)}
                    onChange={(e) => { handleFiltroActivo(e.target.value); }}
                    className={`${inputStyles} sm:w-auto sm:min-w-[160px]`}
                    aria-label="Filtrar por estado"
                >
                    <option value="">Todos los estados</option>
                    <option value="true">Activos</option>
                    <option value="false">Inactivos</option>
                </select>

                <Button size="md" onClick={handleBuscar} className="w-full sm:w-auto shrink-0">
                    Filtrar
                </Button>
            </FilterBar>

            <DataTable
                columns={COLUMNAS}
                data={usuarios}
                keyExtractor={(u) => u.id}
                isLoading={isLoading}
                isError={isError}
                isFetching={isFetching && !isLoading}
                errorTitle="Error de conexión"
                errorMessage="No se pudieron cargar los usuarios. Verifica tu conexión a internet o intenta refrescar la página."
                emptyTitle="No se encontraron usuarios"
                emptyDescription={
                    hayFiltrosActivos
                        ? 'No hay registros que coincidan con los filtros de búsqueda actuales. Intenta modificar tus criterios.'
                        : 'Aún no hay usuarios registrados en el sistema.'
                }
                renderRow={(usuario) => (
                    <FilaUsuario
                        key={usuario.id}
                        usuario={usuario}
                        esUnoMismo={usuario.id === user?.id}
                        onToggleEstado={() => { setUsuarioConfirmar(usuario); }}
                        onEditar={() => { abrirEditar(usuario); }}
                        onRestablecer={() => { setUsuarioRestablecer(usuario); }}
                        isMutating={cambiarEstado.isPending}
                    />
                )}
                footer={
                    paginationMeta && (
                        <Paginador
                            meta={paginationMeta}
                            onCambiarPagina={(p) => { pagination.goToPage(p, paginationMeta.totalPages); }}
                            isLoading={isFetching}
                        />
                    )
                }
            />

            <UsuarioFormModal
                key={isFormOpen ? (usuarioEditar?.id ?? 'nuevo') : 'cerrado'}
                isOpen={isFormOpen}
                onClose={cerrarForm}
                usuarioEditar={usuarioEditar}
            />
            {usuarioRestablecer && (
                <RestablecerPasswordModal usuario={usuarioRestablecer} onClose={() => { setUsuarioRestablecer(null); }} />
            )}
            <ConfirmActionModal
                isOpen={!!usuarioConfirmar}
                onClose={() => { setUsuarioConfirmar(null); }}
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
                        ? `¿Desactivar a "${usuarioConfirmar.nombre}"? No podrá iniciar sesión hasta que lo reactives.`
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
    onRestablecer: () => void;
    isMutating: boolean;
}

const FilaUsuario = ({ usuario, esUnoMismo, onToggleEstado, onEditar, onRestablecer, isMutating }: FilaUsuarioProps) => {
    const accionesUsuario: DropdownItem[] = [
        { label: 'Editar información', icon: Pencil, onClick: onEditar },
        // La propia se cambia desde el menú de perfil
        ...(esUnoMismo ? [] : [{ label: 'Restablecer contraseña', icon: KeyRound, onClick: onRestablecer }]),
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
                <StatusBadge status={usuario.rol} config={ROL_CONFIG} />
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
