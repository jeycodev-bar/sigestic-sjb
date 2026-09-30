// web/src/components/ui/ContextDropdown.tsx
import { useState, useRef, useCallback } from 'react';
import { MoreVertical } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';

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
        triggerRef.current?.focus();
    }, []);

    useClickOutside(menuRef, isOpen, cerrar);

    return (
        <div className="relative" ref={menuRef}>
            <button
                ref={triggerRef}
                type="button"
                onClick={() => { setIsOpen((v) => !v); }}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-primary transition-colors"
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
                    className="absolute right-0 mt-1 w-52 bg-surface-main border border-ui-border rounded-lg shadow-elegant z-30 py-1 animate-fadeInScale"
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
                                    focus-visible:outline-none focus-visible:bg-surface-hover
                                    ${item.danger
                                        ? 'text-rose-600 hover:bg-rose-500/10'
                                        : 'text-text-main hover:bg-surface-hover'
                                    }
                                `}
                            >
                                <Icon
                                    className={`h-3.5 w-3.5 flex-shrink-0 ${item.danger ? 'text-rose-500' : 'text-text-muted'}`}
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