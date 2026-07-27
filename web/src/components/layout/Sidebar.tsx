// web/src/components/layout/Sidebar.tsx
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext'; // <-- NUEVO: Importamos el contexto
import {
    LayoutDashboard, Ticket, MonitorSmartphone,
    Settings, Wrench, Users, MapPin, Zap, FileText,
    Moon, Sun // <-- NUEVO: Importamos los iconos
} from 'lucide-react';
import logoMuni from '../../assets/logo_muni_sjb.webp';

// ─────────────────────────────────────────────────────────────────────────────
// Tipos & configuración de menú
// ─────────────────────────────────────────────────────────────────────────────

type Rol = 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';

interface MenuItem {
    name: string;
    href: string;
    Icon: React.ElementType;
    roles: Rol[];
}

const MENU_ITEMS: MenuItem[] = [
    {
        name: 'Dashboard',
        href: '/',
        Icon: LayoutDashboard,
        roles: ['SOLICITANTE', 'TECNICO', 'ADMINISTRADOR'],
    },
    {
        name: 'Mis Tickets',
        href: '/tickets',
        Icon: Ticket,
        roles: ['SOLICITANTE'],
    },
    {
        name: 'Gestión de Tickets',
        href: '/tickets',
        Icon: Ticket,
        roles: ['TECNICO', 'ADMINISTRADOR'],
    },
    {
        name: 'Inventario TIC',
        href: '/inventario',
        Icon: MonitorSmartphone,
        roles: ['TECNICO', 'ADMINISTRADOR'],
    },
    {
        name: 'Mantenimientos',
        href: '/mantenimientos',
        Icon: Wrench,
        roles: ['TECNICO', 'ADMINISTRADOR'],
    },
    {
        name: 'Usuarios',
        href: '/usuarios',
        Icon: Users,
        roles: ['ADMINISTRADOR'],
    },
    {
        name: 'Configuración',
        href: '/configuracion',
        Icon: Settings,
        roles: ['ADMINISTRADOR'],
    },
    {
        name: 'Reportes',
        href: '/reportes',
        Icon: FileText,
        roles: ['ADMINISTRADOR'],
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Capitaliza todas las palabras: "GERENCIA DE SISTEMAS" → "Gerencia De Sistemas" */
const toTitleCase = (str: string) =>
    str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

// ─────────────────────────────────────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────────────────────────────────────

export const Sidebar = () => {
    const { user } = useAuth();
    const { tema, toggleTema } = useTheme(); // <-- NUEVO: Llamamos al hook de tema

    const filteredMenu = MENU_ITEMS.filter(
        (item) => user && item.roles.includes(user.rol as Rol)
    );

    // Área del usuario: puede venir como string o como objeto {nombre: string}
    // Adaptamos ambos casos para máxima robustez.
    const areaNombre: string | null =
        user?.area
            ? typeof user.area === 'string'
                ? user.area
                : (user.area as { nombre?: string }).nombre ?? null
            : null;

    return (
        <aside className="
            flex h-full w-64 flex-col
            border-r border-slate-800/60
            bg-gradient-radial-top text-slate-300
            shadow-xl shadow-slate-900/20
            transition-all duration-300
            z-20
        ">

            {/* ── Logo & título ───────────────────────────────────────── */}
            <div className="
                flex h-16 shrink-0 items-center gap-3
                border-b border-slate-800/60
                bg-[#0B1120]/55 px-5 backdrop-blur-md
            ">
                <img
                    src={logoMuni}
                    alt="Logo Municipalidad SJB"
                    className="h-12 w-12 object-contain drop-shadow-[0_0_10px_rgba(59,130,246,0.7)]"
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="flex flex-col">
                    <span className="text-[15px] font-bold leading-tight tracking-wide text-slate-100">
                        SIGETIC
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-blue-400">
                        SJB Enterprise
                    </span>
                </div>
            </div>

            {/* ── Navegación ─────────────────────────────────────────── */}
            <nav
                aria-label="Menú principal"
                className="
                    flex-1 space-y-1 overflow-y-auto
                    px-3 py-5
                    scrollbar-thin scrollbar-thumb-slate-800/50 scrollbar-track-transparent
                "
            >
                {filteredMenu.map((item) => (
                    <NavLink
                        key={`${item.name}-${item.href}`}
                        to={item.href}
                        end={item.href === '/'}
                        className={({ isActive }) => `
                            group relative flex items-center gap-3
                            overflow-hidden rounded-lg px-3 py-2.5
                            text-sm font-medium
                            transition-all duration-200 ease-in-out
                            ${isActive
                                ? 'bg-blue-500/10 text-cyan-400'
                                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                            }
                        `}
                    >
                        {({ isActive }) => (
                            <>
                                {/* Indicador lateral activo */}
                                {isActive && (
                                    <span
                                        aria-hidden
                                        className="
                                            absolute left-0 top-0
                                            h-full w-0.5
                                            rounded-r-full
                                            bg-green-300
                                            shadow-[0_0_8px_rgba(134,239,172,0.6)]
                                        "
                                    />
                                )}

                                <item.Icon
                                    aria-hidden
                                    className={`
                                        h-5 w-5 shrink-0 transition-colors duration-200
                                        ${isActive
                                            ? 'text-blue-400'
                                            : 'text-slate-500 group-hover:text-slate-400'
                                        }
                                    `}
                                />

                                <span className="truncate">{item.name}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* ── Footer: área del usuario + versión ─────────────────── */}
            <div className="
                mt-auto flex flex-col gap-3
                border-t border-slate-800/60
                bg-slate-900/20 p-4
            ">
                {/* Contexto del usuario: área a la que pertenece */}
                {user && (
                    <div className="
                        flex items-center gap-3
                        rounded-xl border border-slate-700/50
                        bg-slate-800/30 p-3
                        backdrop-blur-sm
                    ">
                        <div className="
                            flex h-9 w-9 shrink-0 items-center justify-center
                            rounded-full
                            border border-blue-500/20 bg-blue-500/10
                            text-blue-400
                        ">
                            <MapPin className="h-4 w-4" aria-hidden />
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Área asignada
                            </span>
                            <span className="truncate text-[13px] font-semibold text-slate-200">
                                {areaNombre
                                    ? toTitleCase(areaNombre)
                                    : 'Sin área asignada'}
                            </span>
                        </div>
                    </div>
                )}

                {/* <-- NUEVO: Botón de cambio de tema --> */}
                <button
                    onClick={toggleTema}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 rounded-md hover:bg-slate-800/40 hover:text-slate-200 transition-colors"
                    title={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                >
                    {tema === 'dark'
                        ? <Sun className="h-4 w-4 text-yellow-500" />
                        : <Moon className="h-4 w-4 text-slate-400" />
                    }
                    <span>{tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
                </button>

                {/* Versión y crédito */}
                <div className="flex items-center justify-between px-1 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1.5">
                        <Zap className="h-3 w-3 text-amber-500/70" aria-hidden />
                        v1.0.0
                    </span>
                    <span className="cursor-default transition-colors hover:text-slate-400">
                        By Jacobs Dev
                    </span>
                </div>
            </div>
        </aside>
    );
};