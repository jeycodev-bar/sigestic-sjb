// web/src/components/layout/Header.tsx
import { useRef, useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { LogOut, Bell, ChevronDown, Mail, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Capitaliza la primera letra de cada palabra. */
const toTitleCase = (str: string) =>
    str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

/** Etiqueta legible para el rol. */
const ROL_LABEL: Record<string, string> = {
    ADMINISTRADOR: 'Administrador',
    TECNICO: 'Técnico TIC',
    SOLICITANTE: 'Solicitante',
};

// ─────────────────────────────────────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────────────────────────────────────

export const Header = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fecha actual en formato largo peruano
    const fechaActual = new Date().toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    // Iniciales del avatar
    const iniciales = user?.nombre
        ?.split(' ')
        .slice(0, 2)
        .map((n) => n.charAt(0).toUpperCase())
        .join('') ?? 'U';

    const handleLogout = () => {
        setDropdownOpen(false);
        logout();
        navigate('/login', { replace: true });
    };

    // Cerrar el dropdown al hacer clic fuera
    useEffect(() => {
        if (!dropdownOpen) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [dropdownOpen]);

    // Cerrar con Escape
    useEffect(() => {
        if (!dropdownOpen) return;

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setDropdownOpen(false);
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [dropdownOpen]);

    return (
        <header className="
            sticky top-0 z-10 flex h-16 shrink-0
            items-center justify-between
            border-b border-slate-200
            bg-gradient-radial-soft px-6
            shadow-sm backdrop-blur-md
        ">
            {/* ── Lado izquierdo: fecha ──────────────────────────────── */}
            <div className="flex items-center">
                <time
                    dateTime={new Date().toISOString().split('T')[0]}
                    className="hidden select-none text-sm font-medium capitalize text-slate-500 md:block"
                >
                    {fechaActual}
                </time>
            </div>

            {/* ── Lado derecho: campanita + perfil ──────────────────── */}
            <div className="flex items-center gap-4">

                {/* Notificaciones */}
                <button
                    type="button"
                    aria-label="Notificaciones"
                    className="
                        relative rounded-full p-2
                        text-slate-400
                        transition-colors
                        hover:bg-slate-100 hover:text-slate-600
                        focus-visible:outline focus-visible:outline-2
                        focus-visible:outline-offset-2 focus-visible:outline-blue-500
                    "
                >
                    <Bell className="h-5 w-5" aria-hidden />
                    {/* Badge: solo renderizar si hay notificaciones reales en el futuro */}
                    {/* <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" /> */}
                </button>

                {/* Separador */}
                <div className="h-8 w-px bg-slate-200" aria-hidden />

                {/* ── Dropdown de perfil ──────────────────────────────── */}
                <div ref={dropdownRef} className="relative">

                    {/* Trigger */}
                    <button
                        type="button"
                        onClick={() => setDropdownOpen((prev) => !prev)}
                        aria-expanded={dropdownOpen}
                        aria-haspopup="menu"
                        aria-label="Menú de perfil"
                        className="
                            group flex items-center gap-3
                            rounded-xl px-2 py-1.5
                            transition-colors
                            hover:bg-slate-100
                            focus-visible:outline focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-blue-500
                        "
                    >
                        {/* Texto (oculto en mobile) */}
                        <div className="hidden flex-col items-end sm:flex">
                            <span className="text-sm font-semibold leading-tight text-slate-700 group-hover:text-blue-600 transition-colors">
                                {user?.nombre ? toTitleCase(user.nombre) : 'Usuario'}
                            </span>
                            <span className="text-[11px] leading-tight text-slate-400">
                                {user?.email ?? '—'}
                            </span>
                        </div>

                        {/* Avatar */}
                        <div
                            aria-hidden
                            className="
                                flex h-9 w-9 shrink-0 items-center justify-center
                                rounded-full
                                bg-gradient-to-br from-blue-500 to-indigo-600
                                text-sm font-bold text-white
                                ring-2 ring-white shadow-sm
                            "
                        >
                            {iniciales}
                        </div>

                        {/* Chevron */}
                        <ChevronDown
                            aria-hidden
                            className={`
                                hidden h-4 w-4 text-slate-400
                                transition-transform duration-200 sm:block
                                ${dropdownOpen ? 'rotate-180' : ''}
                            `}
                        />
                    </button>

                    {/* ── Panel desplegable ───────────────────────────── */}
                    {dropdownOpen && (
                        <div
                            role="menu"
                            aria-label="Opciones de perfil"
                            className="
                                absolute right-0 top-[calc(100%+8px)] z-50
                                w-72 origin-top-right
                                animate-[fadeInScale_150ms_ease-out]
                                rounded-2xl border border-slate-200
                                bg-white shadow-xl
                                ring-1 ring-black/5
                            "
                        >
                            {/* Cabecera del menú */}
                            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
                                <div
                                    aria-hidden
                                    className="
                                        flex h-11 w-11 shrink-0 items-center justify-center
                                        rounded-full
                                        bg-gradient-to-br from-blue-500 to-indigo-600
                                        text-base font-bold text-white
                                        ring-2 ring-white shadow-sm
                                    "
                                >
                                    {iniciales}
                                </div>
                                <div className="flex min-w-0 flex-col">
                                    <span className="truncate text-sm font-bold text-slate-800">
                                        {user?.nombre ? toTitleCase(user.nombre) : 'Usuario'}
                                    </span>
                                    <span className="flex items-center gap-1 truncate text-xs text-slate-500">
                                        <Mail className="h-3 w-3 shrink-0" aria-hidden />
                                        {user?.email ?? '—'}
                                    </span>
                                    <span className="flex items-center gap-1 mt-0.5 text-xs font-semibold text-blue-600">
                                        <Shield className="h-3 w-3 shrink-0" aria-hidden />
                                        {ROL_LABEL[user?.rol ?? ''] ?? user?.rol}
                                    </span>
                                </div>
                            </div>

                            {/* Acciones del menú */}
                            <div className="p-2">
                                <button
                                    role="menuitem"
                                    type="button"
                                    onClick={handleLogout}
                                    className="
                                        flex w-full items-center gap-3
                                        rounded-xl px-3 py-2.5
                                        text-sm font-medium text-slate-600
                                        transition-colors
                                        hover:bg-rose-50 hover:text-rose-700
                                        focus-visible:outline focus-visible:outline-2
                                        focus-visible:outline-offset-2 focus-visible:outline-rose-400
                                    "
                                >
                                    <LogOut className="h-4 w-4 shrink-0" aria-hidden />
                                    Cerrar sesión
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};