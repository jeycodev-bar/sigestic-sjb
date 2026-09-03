// web/src/components/ui/ModalShell.tsx
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import type { LucideIcon } from 'lucide-react';

interface ModalShellProps {
    isOpen: boolean;
    onClose: () => void;
    titulo: string;
    icono?: LucideIcon;
    children: React.ReactNode;
    maxWidth?: string; // ej. 'max-w-lg' (default 'max-w-md')
}

/** Contenedor base para modales de formulario: backdrop, header con título
 *  y botón de cierre, click-afuera + Escape, y bloqueo de scroll del body.
 *  Reemplaza el chrome que se duplicaba entre AreaFormModal y CategoriaFormModal. */
export const ModalShell = ({
    isOpen,
    onClose,
    titulo,
    icono: Icono,
    children,
    maxWidth = 'max-w-md',
}: ModalShellProps) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useClickOutside(modalRef, isOpen, onClose);
    useBodyScrollLock(isOpen);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-label={titulo}
                className={`bg-surface-main rounded-xl shadow-elegant w-full ${maxWidth} max-h-[90vh] flex flex-col animate-fadeInScale`}
            >
                <div className="flex justify-between items-center p-5 border-b border-ui-divider flex-shrink-0">
                    {/* <h3 className="text-lg font-semibold text-text-main">{titulo}</h3> */}

                    <h3 className="flex items-center gap-2 text-lg font-semibold text-text-main">
                        {Icono && <Icono className="h-5 w-5 text-brand-primary" />}
                        {titulo}
                    </h3>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar modal"
                        className="p-1.5 text-text-muted hover:text-text-main rounded-full hover:bg-surface-hover transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="overflow-y-auto flex-1 scrollbar-thin-app">
                    {children}
                </div>
                {/* {children} */}
            </div>
        </div>,
        document.body
    );
};