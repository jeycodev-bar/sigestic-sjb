// web/src/components/ui/Lightbox.tsx
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface LightboxProps {
    isOpen: boolean;
    src: string | null;
    alt?: string;
    onClose: () => void;
}

export const Lightbox = ({ isOpen, src, alt = 'Vista ampliada', onClose }: LightboxProps) => {
    useBodyScrollLock(isOpen);
    const cerrarBotonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => { document.removeEventListener('keydown', handleKeyDown); };
    }, [isOpen, onClose]);

    // Mueve el foco al botón de cierre al abrir — patrón de gestión de foco
    // recomendado por WAI-ARIA Authoring Practices para diálogos modales.
    // Usar un ref + efecto en vez del atributo JSX `autoFocus` logra lo
    // mismo sin disparar jsx-a11y/no-autofocus (que existe para prevenir
    // el abuso de autoFocus en formularios/páginas, no para diálogos modales
    // donde mover el foco al abrir es correcto).
    useEffect(() => {
        if (isOpen) cerrarBotonRef.current?.focus();
    }, [isOpen]);

    if (!isOpen || !src) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn">
            {/* Backdrop puramente decorativo — aria-hidden lo excluye del
                árbol de accesibilidad, así que el clic-para-cerrar no
                necesita equivalente de teclado acá: Escape (arriba) y el
                botón de cerrar ya cubren esa vía. */}
            <div
                className="absolute inset-0 bg-black/90 backdrop-blur-sm"
                aria-hidden="true"
                onClick={onClose}
            />

            <div role="dialog" aria-modal="true" aria-label={alt} className="relative z-10 flex items-center justify-center">
                <button
                    ref={cerrarBotonRef}
                    type="button"
                    onClick={onClose}
                    className="
                        absolute top-4 right-4 z-10 flex items-center justify-center
                        h-10 w-10 rounded-full bg-white/10 hover:bg-white/25
                        text-white transition-colors duration-150
                        focus-visible:outline focus-visible:outline-2 focus-visible:outline-white
                    "
                    aria-label="Cerrar vista ampliada"
                >
                    <X className="h-6 w-6" />
                </button>

                <img
                    src={src}
                    alt={alt}
                    className="max-w-[90vw] max-h-[90vh] object-contain border-2 border-brand-primary rounded-lg shadow-2xl animate-fadeInScale"
                    draggable={false}
                />
            </div>
        </div>,
        document.body
    );
};