// web/src/components/ui/IconoActivoConLightbox.tsx
import { useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { Lightbox } from './Lightbox';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export interface ActivoIconoMinimo {
    id: string;
    marca: string;
    modelo: string;
    codigo_patrimonial: string;
    imagen_url?: string | null;
}

interface Props {
    activo: ActivoIconoMinimo | null | undefined;
    iconoFallback: React.ElementType;
    containerClassName?: string;
    iconoClassName?: string;
}

export const IconoActivoConLightbox = ({
    activo,
    iconoFallback: IconoFallback,
    containerClassName = 'h-14 w-14 rounded-xl bg-brand-primary/10',
    iconoClassName = 'h-7 w-7 text-brand-primary',
}: Props) => {
    const [lightboxAbierto, setLightboxAbierto] = useState(false);

    // Guard explícito sobre `activo` mismo (no sobre un derivado como
    // `activo?.imagen_url`) — esto es lo que permite a TypeScript angostar
    // el tipo de `activo` a `ActivoIconoMinimo` (sin null/undefined) en todo
    // el resto del componente, eliminando los errores de "posiblemente null".
    if (!activo || !activo.imagen_url) {
        return (
            <div className={`flex items-center justify-center flex-shrink-0 ${containerClassName}`}>
                <IconoFallback className={iconoClassName} />
            </div>
        );
    }

    const imagenUrl = `${API_BASE}${activo.imagen_url}`;

    return (
        <>
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    setLightboxAbierto(true);
                }}
                // className={`group relative flex items-center justify-center flex-shrink-0 overflow-hidden 
                //     transition-all duration-200 hover:opacity-90 outline outline-2 outline-ui-border outline-offset-2
                //     hover:outline-brand-primary hover:scale-105 ${containerClassName}`}
                className={`group relative flex items-center justify-center flex-shrink-0 overflow-hidden 
                    transition-all duration-200 hover:scale-105 hover:opacity-90 hover:outline-brand-primary 
                    outline outline-2 outline-ui-border outline-offset-2
                    transform-gpu backface-hidden will-change-transform
                    ${containerClassName}`}
                aria-label={`Ampliar imagen de ${activo.marca} ${activo.modelo}`}
            >
                <img
                    src={imagenUrl}
                    alt={`${activo.marca} ${activo.modelo}`}
                    className="h-full w-full object-cover"
                    draggable={false}
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/30 group-hover:opacity-100">
                    <ZoomIn className="h-5 w-5 text-white" />
                </span>
            </button>

            <Lightbox
                isOpen={lightboxAbierto}
                src={imagenUrl}
                alt={`${activo.marca} ${activo.modelo} — ${activo.codigo_patrimonial}`}
                onClose={() => setLightboxAbierto(false)}
            />
        </>
    );
};