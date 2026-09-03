// web/src/hooks/useBodyScrollLock.ts
import { useEffect } from 'react';

let lockCount = 0;

/**
 * Bloquea el scroll del body mientras `activo` es true. Usa un contador
 * global en vez de togglear el estilo directamente, para soportar múltiples
 * overlays montados a la vez (ej. Lightbox abierto sobre un modal) sin que
 * uno desbloquee el scroll que otro todavía necesita.
 */
export function useBodyScrollLock(activo: boolean) {
    useEffect(() => {
        if (!activo) return;

        lockCount += 1;
        document.body.style.overflow = 'hidden';

        return () => {
            lockCount -= 1;
            if (lockCount === 0) document.body.style.overflow = '';
        };
    }, [activo]);
}