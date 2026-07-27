// web/src/components/ui/ContextDropdown.tsx — versión completa corregida
import { useState, useRef, useEffect, useCallback } from 'react';
import { MoreVertical } from 'lucide-react';

export interface DropdownItem {
    label: string;
    icon: React.ElementType;
    onClick: () => void;
    danger?: boolean;
}

interface ContextDropdownProps {
    items: DropdownItem[];
    ariaLabel?: string;
}

export const ContextDropdown = ({
    items,
    ariaLabel = 'Opciones de gestión',
}: ContextDropdownProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const cerrar = useCallback(() => {
        setIsOpen(false);
        // Devuelve el foco al trigger al cerrar — estándar ARIA para menús
        triggerRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                cerrar();
            }
        };

        // Escape cierra el menú — comportamiento estándar
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') cerrar();
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, cerrar]);

    return (
        <div className="relative" ref={menuRef}>
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 transition-colors"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-label={ariaLabel}
            >
                <MoreVertical className="h-4 w-4" aria-hidden />
            </button>

            {isOpen && (
                <div
                    role="menu"
                    aria-label={ariaLabel}
                    className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1 animate-in fade-in slide-in-from-top-1 duration-100"
                >
                    {items.map((item, index) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={index}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    item.onClick();
                                    cerrar();
                                }}
                                className={`
                                    w-full flex items-center gap-2.5
                                    px-3 py-2 text-xs font-medium
                                    transition-colors text-left
                                    focus-visible:outline-none focus-visible:bg-slate-50
                                    ${item.danger
                                        ? 'text-rose-600 hover:bg-rose-50'
                                        : 'text-slate-700 hover:bg-slate-50'
                                    }
                                `}
                            >
                                <Icon
                                    className={`h-3.5 w-3.5 flex-shrink-0 ${item.danger ? 'text-rose-500' : 'text-slate-400'
                                        }`}
                                    aria-hidden
                                />
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};