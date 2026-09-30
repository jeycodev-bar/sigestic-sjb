// web/src/hooks/useCuentaRegresivaBloqueo.ts
import { useState, useEffect, useRef, useCallback } from 'react';

interface BloqueoActivo {
    bloqueado: true;
    segundosRestantes: number;
}

interface BloqueoInactivo {
    bloqueado: false;
    segundosRestantes: null;
}

type EstadoBloqueo = BloqueoActivo | BloqueoInactivo;

export function useCuentaRegresivaBloqueo(): EstadoBloqueo & {
    iniciarBloqueo: (segundos: number) => void;
} {
    const [segundosRestantes, setSegundosRestantes] = useState<number | null>(null);
    const fechaLimiteRef = useRef<number | null>(null);

    const iniciarBloqueo = useCallback((segundos: number) => {
        fechaLimiteRef.current = Date.now() + segundos * 1000;
        setSegundosRestantes(segundos);
    }, []);

    useEffect(() => {
        if (segundosRestantes === null || segundosRestantes <= 0) {
            fechaLimiteRef.current = null;
            return;
        }

        const id = setTimeout(() => {
            const fechaLimite = fechaLimiteRef.current;
            if (fechaLimite === null) return;

            const restante = Math.max(0, Math.ceil((fechaLimite - Date.now()) / 1000));
            setSegundosRestantes(restante);
        }, 1000);

        return () => { clearTimeout(id); };
    }, [segundosRestantes]);

    // Construido con control de flujo, no con un cast ("as"): cada rama
    // devuelve exactamente el shape que le corresponde, así TypeScript
    // infiere solo el discriminated union — sin necesidad de "!" en quien
    // consuma el hook, en este archivo ni en ningún otro futuro.
    if (segundosRestantes !== null && segundosRestantes > 0) {
        return { bloqueado: true, segundosRestantes, iniciarBloqueo };
    }
    return { bloqueado: false, segundosRestantes: null, iniciarBloqueo };
}