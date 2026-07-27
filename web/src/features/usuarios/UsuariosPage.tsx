// web/src/features/usuarios/UsuarioPage.tsx
import { useState } from 'react';
import {
    Users, Plus, Filter, Loader2, AlertCircle,
    CheckCircle2, XCircle, Shield, Wrench, User,
    Inbox, FilterX,
} from 'lucide-react';
import { useUsuarios, useCambiarEstadoUsuario } from './hooks/useUsuarios';
import { UsuarioFormModal } from './components/UsuarioFormModal';
import { Paginador } from '../../components/ui/Paginador';
import type { RolUsuario } from '../../types';
import type { FiltrosUsuario, UsuarioAdmin } from './api/usuarios.api';

import { InputBusqueda } from '../../components/ui/InputBusqueda';

// ── Constantes de presentación ────────────────────────────────────────────────
const ROL_CONFIG: Record<RolUsuario, {
    label: string;
    icon: typeof Shield;
    className: string;
}> = {
    ADMINISTRADOR: {
        label: 'Administrador',
        icon: Shield,
        className: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    TECNICO: {
        label: 'Técnico TIC',
        icon: Wrench,
        className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    SOLICITANTE: {
        label: 'Solicitante',
        icon: User,
        className: 'bg-gray-50 text-gray-700 border-gray-200',
    },
};

const COLUMNAS = [
    { label: 'Usuario', minWidth: 'min-w-[220px]' },
    { label: 'Rol', minWidth: 'min-w-[140px]' },
    { label: 'Área', minWidth: 'min-w-[160px]' },
    { label: 'Estado', minWidth: 'min-w-[100px]' },
    { label: 'Acciones', minWidth: 'min-w-[100px]' },
] as const;

// ── Componente principal ──────────────────────────────────────────────────────
export const UsuariosPage = () => {
    const [filtros, setFiltros] = useState<FiltrosUsuario>({
        page: 1, limit: 20,
    });
    const [busquedaInput, setBusquedaInput] = useState('');
    const [isFormOpen, setFormOpen] = useState(false);

    const {
        data: resultado,
        isLoading,
        isFetching,
        isError,
    } = useUsuarios(filtros);

    const cambiarEstado = useCambiarEstadoUsuario();

    const usuarios = resultado?.data ?? [];
    const pagination = resultado?.pagination;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleBuscar = () => {
        setFiltros((prev) => ({
            ...prev,
            busqueda: busquedaInput.trim() || undefined,
            page: 1,
        }));
    };

    const handleClearBusqueda = () => {
        // Caso A: Si el backend ya tenía un filtro de búsqueda activo, lo removemos y refrescamos
        if (filtros.busqueda) {
            setFiltros((prev) => ({
                ...prev,
                busqueda: undefined, // Elimina el parámetro de los filtros
                page: 1,            // Reinicia siempre a la primera página
            }));
        }
        // Caso B: Si filtros.busqueda era undefined, no hace nada (evita llamadas innecesarias)
    };

    const handleFiltroRol = (rol: RolUsuario | '') => {
        setFiltros((prev) => ({ ...prev, rol: rol || undefined, page: 1 }));
    };

    const handleFiltroActivo = (valor: string) => {
        setFiltros((prev) => ({
            ...prev,
            // Conversión explícita — el select devuelve strings
            activo: valor === '' ? undefined : valor === 'true',
            page: 1,
        }));
    };

    const handleLimpiarFiltros = () => {
        setBusquedaInput('');
        setFiltros({ page: 1, limit: 20 });
    };

    const handleToggleEstado = (usuario: UsuarioAdmin) => {
        cambiarEstado.mutate({ id: usuario.id, activo: !usuario.activo });
    };

    // Condición correcta: verificar cada campo individualmente
    const hayFiltrosActivos =
        !!filtros.busqueda ||
        !!filtros.rol ||
        filtros.activo !== undefined;

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="space-y-6">

            {/* Encabezado */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <Users className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Gestión de Usuarios
                        </h1>
                        <p className="text-sm text-slate-500">
                            Administra las cuentas del personal de la municipalidad
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => setFormOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                    <Plus className="h-4 w-4" aria-hidden />
                    Nuevo usuario
                </button>
            </header>

            {/* Barra de filtros */}
            <section
                aria-label="Filtros de búsqueda"
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                {/* Búsqueda por texto */}
                {/* <label className="flex flex-1 min-w-56 items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 transition-colors focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                    <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <input
                        type="search"
                        value={busquedaInput}
                        onChange={(e) => setBusquedaInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
                        placeholder="Buscar por nombre o correo..."
                        className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                        aria-label="Buscar usuarios"
                    />
                </label> */}
                <InputBusqueda
                    value={busquedaInput}
                    onChange={setBusquedaInput}
                    onBuscar={handleBuscar}
                    onClear={handleClearBusqueda} // 👈 Pasamos el nuevo handler aquí
                    placeholder="Buscar por nombre o correo..."
                    ariaLabel="Buscar usuarios"
                    className="w-full sm:w-64"
                />

                {/* Filtro de rol */}
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    <select
                        value={filtros.rol ?? ''}
                        onChange={(e) => handleFiltroRol(e.target.value as RolUsuario | '')}
                        className="rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        aria-label="Filtrar por rol"
                    >
                        <option value="">Todos los roles</option>
                        <option value="SOLICITANTE">Solicitante</option>
                        <option value="TECNICO">Técnico TIC</option>
                        <option value="ADMINISTRADOR">Administrador</option>
                    </select>
                </div>

                {/* Filtro de estado */}
                <select
                    value={filtros.activo === undefined ? '' : String(filtros.activo)}
                    onChange={(e) => handleFiltroActivo(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    aria-label="Filtrar por estado"
                >
                    <option value="">Todos los estados</option>
                    <option value="true">Activos</option>
                    <option value="false">Inactivos</option>
                </select>

                {/* Buscar */}
                <button
                    onClick={handleBuscar}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                    Buscar
                </button>

                {/* Limpiar filtros */}
                {hayFiltrosActivos && (
                    <button
                        onClick={handleLimpiarFiltros}
                        className="flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-800 transition-colors"
                        title="Limpiar filtros"
                    >
                        <FilterX className="h-4 w-4" />
                        Limpiar
                    </button>
                )}

                {/* Indicador de sincronización */}
                {isFetching && !isLoading && (
                    <span className="ml-auto text-xs text-blue-500 flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Actualizando...
                    </span>
                )}
            </section>

            {/* Estado: cargando */}
            {isLoading && (
                <div
                    role="status"
                    aria-label="Cargando usuarios"
                    className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                    <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                </div>
            )}

            {/* Estado: error */}
            {isError && (
                <div
                    role="alert"
                    className="flex h-48 items-center justify-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 text-red-700"
                >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p className="text-sm font-medium">
                        Error al cargar los usuarios. Verifica tu conexión.
                    </p>
                </div>
            )}

            {/* Tabla */}
            {!isLoading && !isError && (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50">
                                    {COLUMNAS.map((col) => (
                                        <th
                                            key={col.label}
                                            scope="col"
                                            className={`${col.minWidth} px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {usuarios.length === 0 ? (
                                    <tr>
                                        <td colSpan={COLUMNAS.length} className="px-5 py-16">
                                            <div className="flex flex-col items-center justify-center gap-3 text-center">
                                                <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center">
                                                    <Inbox className="h-6 w-6 text-gray-400" />
                                                </div>
                                                <p className="text-sm font-medium text-gray-900">
                                                    No se encontraron usuarios
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {hayFiltrosActivos
                                                        ? 'Intenta con otros filtros o limpia la búsqueda.'
                                                        : 'No hay usuarios registrados aún.'
                                                    }
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    usuarios.map((usuario) => (
                                        <FilaUsuario
                                            key={usuario.id}
                                            usuario={usuario}
                                            onToggleEstado={() => handleToggleEstado(usuario)}
                                            isMutating={cambiarEstado.isPending}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginador reutilizable */}
                    {pagination && (
                        <div className="border-t border-slate-200 bg-slate-50 px-5">
                            <Paginador
                                paginaActual={pagination.page}
                                totalPaginas={pagination.totalPages}
                                totalRegistros={pagination.total}
                                limite={pagination.limit}
                                onCambiarPagina={(p) =>
                                    setFiltros((prev) => ({ ...prev, page: p }))
                                }
                                isLoading={isFetching}
                            />
                        </div>
                    )}
                </section>
            )}

            {/* Modal */}
            <UsuarioFormModal
                isOpen={isFormOpen}
                onClose={() => setFormOpen(false)}
            />
        </div>
    );
};

// ── Subcomponente: fila de la tabla ───────────────────────────────────────────

interface FilaUsuarioProps {
    usuario: UsuarioAdmin;
    onToggleEstado: () => void;
    isMutating: boolean;
}

const FilaUsuario = ({
    usuario, onToggleEstado, isMutating,
}: FilaUsuarioProps) => {
    const rolConf = ROL_CONFIG[usuario.rol];
    const RolIcon = rolConf.icon;

    return (
        <tr className="group transition-colors hover:bg-slate-50">

            {/* Usuario: nombre + email */}
            <td className="px-5 py-4 align-middle">
                <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {usuario.nombre}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{usuario.email}</p>
            </td>

            {/* Rol */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${rolConf.className}`}>
                    <RolIcon className="h-3 w-3" aria-hidden />
                    {rolConf.label}
                </span>
            </td>

            {/* Área */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <span className="text-sm text-slate-600">
                    {usuario.area?.nombre ?? (
                        <span className="text-slate-300">—</span>
                    )}
                </span>
            </td>

            {/* Estado */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                {usuario.activo ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                        Activo
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                        <XCircle className="h-4 w-4" aria-hidden />
                        Inactivo
                    </span>
                )}
            </td>

            {/* Acciones */}
            <td className="px-5 py-4 align-middle whitespace-nowrap">
                <button
                    onClick={onToggleEstado}
                    disabled={isMutating}
                    className={`
                        text-xs font-semibold transition-colors
                        disabled:opacity-50 disabled:cursor-not-allowed
                        ${usuario.activo
                            ? 'text-red-500 hover:text-red-700'
                            : 'text-green-600 hover:text-green-800'
                        }
                    `}
                >
                    {usuario.activo ? 'Desactivar' : 'Activar'}
                </button>
            </td>
        </tr>
    );
};