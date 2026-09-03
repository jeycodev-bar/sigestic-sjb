// web/src/hooks/useClickOutside.ts
import { useEffect, type RefObject } from 'react';

/**
 * Cierra un elemento flotante (popover, dropdown, menú) al hacer clic fuera
 * de su contenedor o al presionar Escape. Centraliza un patrón que se
 * repetía en Header, CampanaNotificaciones y ContextDropdown.
 */
export function useClickOutside<T extends HTMLElement>(
    ref: RefObject<T | null>,
    activo: boolean,
    onClose: () => void,
) {
    useEffect(() => {
        if (!activo) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                onClose();
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [activo, ref, onClose]);
}