// web/src/components/layout/Sidebar.tsx
import React, { useState, useMemo, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
    LayoutDashboard, Ticket, MonitorSmartphone,
    Settings, Wrench, Users, MapPin, Zap, FileText,
    ChevronRight, Menu, X
} from 'lucide-react';
import logoMuni from '../../assets/logo_muni_sjb.webp';
import { toTitleCase } from '../../lib/text';

// ─────────────────────────────────────────────────────────────────────────────
// Tipos & Configuración de menú
// ─────────────────────────────────────────────────────────────────────────────

type Rol = 'SOLICITANTE' | 'TECNICO' | 'ADMINISTRADOR';

interface MenuItem {
    name: string;
    href: string;
    Icon: React.ElementType;
    roles: Rol[];
}

const MENU_ITEMS: MenuItem[] = [
    { name: 'Dashboard', href: '/', Icon: LayoutDashboard, roles: ['SOLICITANTE', 'TECNICO', 'ADMINISTRADOR'] },
    { name: 'Mis Tickets', href: '/tickets', Icon: Ticket, roles: ['SOLICITANTE'] },
    { name: 'Gestión de Tickets', href: '/tickets', Icon: Ticket, roles: ['TECNICO', 'ADMINISTRADOR'] },
    { name: 'Inventario TIC', href: '/inventario', Icon: MonitorSmartphone, roles: ['TECNICO', 'ADMINISTRADOR'] },
    { name: 'Mantenimientos', href: '/mantenimientos', Icon: Wrench, roles: ['TECNICO', 'ADMINISTRADOR'] },
    { name: 'Usuarios', href: '/usuarios', Icon: Users, roles: ['ADMINISTRADOR'] },
    { name: 'Configuración', href: '/configuracion', Icon: Settings, roles: ['ADMINISTRADOR'] },
    { name: 'Reportes', href: '/reportes', Icon: FileText, roles: ['ADMINISTRADOR'] },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

// const toTitleCase = (str: string) =>
//     str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

// ─────────────────────────────────────────────────────────────────────────────
// Componente Principal
// ─────────────────────────────────────────────────────────────────────────────

export const Sidebar: React.FC = () => {
    const { user } = useAuth();

    // Estados de UI
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    // ─── Handlers
    const handleNavigation = useCallback(() => {
        if (isMobileOpen) setIsMobileOpen(false);
    }, [isMobileOpen]);

    const toggleSidebar = useCallback(() => {
        setIsCollapsed(prev => !prev);
    }, []);

    // ─── Memoización de Datos
    const filteredMenu = useMemo(() => {
        return MENU_ITEMS.filter((item) => user && item.roles.includes(user.rol));
    }, [user]);

    const areaNombre = useMemo(() => {
        if (!user?.area) return null;
        return typeof user.area === 'string'
            ? user.area
            : (user.area as { nombre?: string }).nombre ?? null;
    }, [user]);

    // ─── Clases Dinámicas Comunes
    const textWrapperClass = `whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out flex-1 ${isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[200px] opacity-100 ml-3'
        }`;

    return (
        <>
            {/* ── Botón Flotante para Móviles ── */}
            <button
                onClick={() => { setIsMobileOpen(true); }}
                className="md:hidden fixed top-4 left-4 z-40 p-2 rounded-lg bg-surface-main border border-ui-border shadow-sm text-text-main hover:bg-surface-hover transition-colors"
                aria-label="Abrir menú"
            >
                <Menu className="w-6 h-6" />
            </button>

            {/* ── Overlay oscuro para Móviles ── */}
            {isMobileOpen && (
                <div
                    className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity"
                    onClick={() => { setIsMobileOpen(false); }}
                    aria-hidden="true"
                />
            )}

            {/* ── Sidebar Principal ── */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-50 flex h-full flex-col flex-shrink-0
                    border-r border-ui-border bg-gradient-menu text-text-main shadow-elegant
                    transition-[width,transform] duration-300 ease-in-out
                    w-64 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
                    md:relative md:translate-x-0 ${isCollapsed ? 'md:w-20' : 'md:w-64'}
                `}
            >
                {/* ── Botón de Toggle (Desktop UI) ── */}
                {/* Se ubica fuera del div 'overflow-hidden' para poder sobresalir en el límite */}
                <button
                    onClick={toggleSidebar}
                    aria-label={isCollapsed ? 'Expandir panel' : 'Colapsar panel'}
                    className={`
                        hidden md:flex absolute z-50 items-center justify-center
                        transition-all duration-300 ease-in-out cursor-pointer
                        ${isCollapsed
                            ? 'top-6 -right-3.5 h-7 w-7 rounded-full border border-ui-border bg-surface-main shadow-md text-text-muted hover:text-brand-primary hover:border-brand-primary'
                            : 'top-4 right-4 h-8 w-8 rounded-md text-text-muted hover:bg-surface-hover hover:text-text-main'
                        }
                    `}
                >
                    {isCollapsed ? <ChevronRight size={16} /> : <Menu size={20} />}
                </button>

                {/* ── CONTENEDOR INTERNO ESTRICTO (Fix para el bug de ancho) ── */}
                <div className="flex flex-col h-full w-full overflow-x-hidden">

                    {/* Botón de Cierre (Móvil) */}
                    <button
                        onClick={() => { setIsMobileOpen(false); }}
                        className="md:hidden absolute right-4 top-5 text-text-muted hover:text-text-main transition-colors z-50 p-1 rounded-md hover:bg-surface-hover"
                        aria-label="Cerrar menú"
                    >
                        <X size={20} />
                    </button>

                    {/* ── Logo & Título ── */}
                    <div className={`
                        flex h-16 shrink-0 items-center border-b border-ui-divider bg-surface-main/40 backdrop-blur-md relative
                        transition-all duration-300 ease-in-out
                        ${isCollapsed ? 'justify-center px-0' : 'px-5'}
                    `}>
                        <img
                            src={logoMuni}
                            alt="Logo Municipalidad SJB"
                            className={`object-contain drop-shadow-md transition-all duration-300 ease-in-out shrink-0 ${isCollapsed ? 'h-8 w-8' : 'h-10 w-10'}`}
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                        <div className={`flex flex-col whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out ${isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[140px] opacity-100 ml-3'}`}>
                            <span className="text-[15px] font-bold leading-tight tracking-wide text-text-main">
                                SIGESTIC
                            </span>
                            <span className="text-[11px] font-medium uppercase tracking-wider text-brand-accent">
                                SJB Enterprise
                            </span>
                        </div>
                    </div>

                    {/* ── Navegación ── */}
                    <nav
                        aria-label="Menú principal"
                        className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5 scrollbar-thin-app"
                    >
                        {filteredMenu.map((item) => (
                            <NavLink
                                key={`${item.name}-${item.href}`}
                                to={item.href}
                                end={item.href === '/'}
                                onClick={handleNavigation}
                                title={isCollapsed ? item.name : undefined}
                                className={({ isActive }) => `
                                    group relative flex items-center rounded-lg py-2.5
                                    text-sm font-medium transition-all duration-300 ease-in-out
                                    ${isCollapsed ? 'justify-center px-0' : 'justify-start px-3'}
                                    ${isActive
                                        ? 'bg-text-sidebar/10 text-text-sidebar'
                                        : 'text-text-muted hover:bg-surface-hover hover:text-text-main'
                                    }
                                `}
                            >
                                {({ isActive }) => (
                                    <>
                                        {isActive && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute left-0 top-0 h-full w-0.5 rounded-r-full bg-text-sidebar shadow-glow"
                                            />
                                        )}

                                        <item.Icon
                                            aria-hidden="true"
                                            className={`h-5 w-5 shrink-0 transition-colors duration-200 ${isActive ? 'text-sidebar' : 'text-text-muted group-hover:text-text-main'
                                                }`}
                                        />

                                        <span className={textWrapperClass}>
                                            {item.name}
                                        </span>
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>

                    {/* ── Footer ── */}
                    <div className={`mt-auto flex flex-col gap-3 border-t border-ui-divider bg-surface-muted/20 transition-all duration-300 ease-in-out ${isCollapsed ? 'p-2 items-center' : 'p-4'}`}>

                        {user && (
                            <div
                                className={`flex items-center rounded-xl border border-ui-border bg-surface-main/50 backdrop-blur-sm shadow-sm transition-all duration-300 ease-in-out w-full ${isCollapsed ? 'justify-center p-1.5' : 'justify-start p-3'}`}
                                title={isCollapsed ? (areaNombre ? toTitleCase(areaNombre) : 'Sin área asignada') : undefined}
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-accent/20 bg-brand-accent/10 text-brand-accent">
                                    <MapPin className="h-4 w-4" aria-hidden="true" />
                                </div>

                                <div className={`flex flex-col min-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-3'}`}>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                        Área asignada
                                    </span>
                                    <span className="truncate text-[13px] font-semibold text-text-main">
                                        {areaNombre ? toTitleCase(areaNombre) : 'Sin área asignada'}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Footer / Versión */}
                        <div className={`flex items-center text-[11px] font-medium text-text-on-brand w-full transition-all duration-300 ease-in-out ${isCollapsed ? 'justify-center' : 'justify-between px-1'}`}>
                            <span className="flex items-center" title="v1.0.0">
                                <Zap className="h-3 w-3 text-brand-primary shrink-0" aria-hidden="true" />
                                <span className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[50px] opacity-100 ml-1.5'}`}>
                                    v1.0.0
                                </span>
                            </span>
                            <span className={`cursor-default hover:text-text-muted overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'max-w-0 opacity-0 hidden' : 'max-w-[100px] opacity-100'}`}>
                                By Jacobs Dev
                            </span>
                        </div>
                    </div>

                </div>
            </aside>
        </>
    );
};