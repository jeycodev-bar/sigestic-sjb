// web/src/components/layout/Header.tsx
import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, ChevronDown, Mail, Shield, Sun, Moon } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import { CampanaNotificaciones } from '../ui/CampanaNotificaciones';

import { toTitleCase, obtenerIniciales } from '../../lib/text';
import { formatearFechaLarga } from '../../utils/formato.util';
// ─── Utilidades ─────────────────────────────────────────────────────────────

const ROL_LABEL: Readonly<Record<string, string>> = {
    ADMINISTRADOR: 'Administrador',
    TECNICO: 'Técnico TIC',
    SOLICITANTE: 'Solicitante',
};

// ─── Subcomponente: Menú de Perfil ──────────────────────────────────────────

const MenuPerfil = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const iniciales = useMemo(() => obtenerIniciales(user?.nombre), [user?.nombre]);

    const handleLogout = useCallback(() => {
        setIsOpen(false);
        logout();
        toast.success('Sesión cerrada correctamente');
        navigate('/login', { replace: true });
    }, [logout, navigate]);

    const toggleMenu = useCallback(() => { setIsOpen((prev) => !prev); }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (isOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                onClick={toggleMenu}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="
                    group flex items-center gap-2 rounded-lg px-3 py-2
                    transition-all duration-300
                    hover:bg-surface-hover/80
                    focus-visible:outline focus-visible:outline-2
                    focus-visible:outline-offset-2 focus-visible:outline-brand-primary
                "
            >
                <div className="hidden flex-col items-end sm:flex">
                    <span className="text-sm font-semibold leading-tight text-text-main transition-colors group-hover:text-brand-primary">
                        {user?.nombre ? toTitleCase(user.nombre) : 'Usuario'}
                    </span>
                    <span className="text-[11px] leading-tight text-text-muted font-medium">
                        {user?.email ?? '—'}
                    </span>
                </div>

                <div
                    aria-hidden="true"
                    // className="
                    //     flex h-9 w-9 shrink-0 items-center justify-center
                    //     rounded-full bg-gradient-to-br from-brand-primary to-brand-accent
                    //     text-sm font-bold text-white
                    //     shadow-glow ring-2 ring-brand-primary/30
                    //     transition-transform duration-300 group-hover:scale-105
                    // "
                    className="
                        profile-avatar
                        size-10
                        text-sm
                        cursor-pointer
                        transition-transform
                        duration-300
                        hover:scale-105
                    "
                >
                    {iniciales}
                </div>

                <ChevronDown
                    aria-hidden="true"
                    className={`hidden h-4 w-4 text-text-muted transition-transform duration-300 sm:block ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                />
            </button>

            {isOpen && (
                <div
                    role="menu"
                    className="
                        absolute right-0 top-[calc(100%+8px)] w-72 origin-top-right
                        animate-[fadeInScale_150ms_ease-out]
                        bg-gradient-surface border border-ui-border rounded-lg shadow-elegant
                        flex flex-col z-50 overflow-hidden
                    "
                >
                    <div className="flex items-center gap-3 border-b border-ui-divider px-4 py-3 bg-surface-muted/20">
                        <div
                            aria-hidden="true"
                            className="
                                flex h-11 w-11 shrink-0 items-center justify-center
                                rounded-full bg-gradient-to-br from-brand-primary to-brand-accent
                                text-base font-bold text-white shadow-glow ring-2 ring-brand-primary/30
                                hover:scale-105
                            "
                        // className="flex items-center transition-all duration-300 ease-in-out shrink-0 w-full rounded-md
                        // text-white bg-gradient-to-r from-brand-primary to-brand-accent shadow-glow hover:shadow-glowAccent"
                        >
                            {iniciales}
                        </div>
                        <div className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-bold text-text-main">
                                {user?.nombre ? toTitleCase(user.nombre) : 'Usuario'}
                            </span>
                            <span className="flex items-center gap-1 truncate text-xs text-text-muted">
                                <Mail className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                                {user?.email ?? '—'}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-brand-primary">
                                <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
                                {user?.rol ? (ROL_LABEL[user.rol] ?? user.rol) : '—'}
                            </span>
                        </div>
                    </div>

                    <div className="p-2 bg-surface-muted/10">
                        <button
                            role="menuitem"
                            type="button"
                            onClick={() => { setIsOpen(false); navigate('/cambiar-contrasena'); }}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-main hover:bg-surface-hover"
                        >
                            <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Cambiar contraseña
                        </button>
                        <button
                            role="menuitem"
                            type="button"
                            onClick={handleLogout}
                            className="
                                flex w-full items-center gap-2 rounded-md px-3 py-2 
                                text-sm font-medium text-warning
                                transition-all duration-200
                                hover:bg-brand-primary/25 hover:text-warning-strong
                                focus-visible:outline focus-visible:outline-2
                                focus-visible:outline-offset-2 focus-visible:outline-brand-primary
                            "
                        >
                            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── Componente Principal: Header ───────────────────────────────────────────

export const Header = () => {
    const { esDark, toggleTema } = useTheme();

    const fechaActual = useMemo(() => formatearFechaLarga(), []);

    return (
        <header
            className="
                sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between
                border-b border-ui-divider
                bg-surface-main/80 px-6
                shadow-elegant backdrop-blur-xl
                transition-all duration-300
            "
        >
            {/* Lado izquierdo: Fecha */}
            <div className="flex items-center">
                <time
                    dateTime={new Date().toISOString().split('T')[0]}
                    className="hidden select-none text-sm font-medium capitalize text-text-muted md:block tracking-wide"
                >
                    {fechaActual}
                </time>
            </div>

            {/* Lado derecho: Controles */}
            <div className="flex items-center gap-4">
                {/* Botón de Theme Toggle */}
                <button
                    onClick={toggleTema}
                    className="
                        flex h-9 w-9 items-center justify-center
                        rounded-full text-text-muted
                        hover:bg-surface-hover hover:text-brand-primary
                        transition-all duration-300
                        focus:outline-none focus:ring-2 focus:ring-brand-primary/50
                    "
                    aria-label="Alternar tema"
                    title={esDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                >
                    {esDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>

                <CampanaNotificaciones />

                {/* Separador visual */}
                <div className="h-8 w-[1px] bg-ui-divider rounded-full transition-colors duration-300" aria-hidden="true" />

                <MenuPerfil />
            </div>
        </header>
    );
};