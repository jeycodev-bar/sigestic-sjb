// web/src/context/ThemeContext.tsx
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

// ── Tipos ─────────────────────────────────────────────────────────────────
type Tema = 'light' | 'dark';

interface ThemeContextValue {
    tema: Tema;
    toggleTema: () => void;
    setTemaExplicito: (tema: Tema) => void;
    esDark: boolean;
}

const STORAGE_KEY = 'sigestic-tema' as const;
const MEDIA_QUERY = '(prefers-color-scheme: dark)' as const;

const ThemeContext = createContext<ThemeContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeContextValue => {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
    return ctx;
};

const leerTemaInicial = (): Tema => {
    const guardado = localStorage.getItem(STORAGE_KEY) as Tema | null;
    if (guardado === 'light' || guardado === 'dark') return guardado;
    return window.matchMedia(MEDIA_QUERY).matches ? 'dark' : 'light';
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    // El script inline en index.html ya aplicó la clase correcta al montar;
    // este estado solo sincroniza React con lo que el DOM ya refleja.
    const [tema, setTema] = useState<Tema>(leerTemaInicial);

    // Sincroniza el DOM y el storage cuando el tema cambia desde React.
    useEffect(() => {
        document.documentElement.classList.toggle('dark', tema === 'dark');
        localStorage.setItem(STORAGE_KEY, tema);
    }, [tema]);

    // Reacciona a cambios de preferencia del SO en tiempo real, mientras
    // el usuario no haya fijado una preferencia manual explícita.
    useEffect(() => {
        const mq = window.matchMedia(MEDIA_QUERY);

        const handler = (e: MediaQueryListEvent) => {
            const tieneOverrideManual = localStorage.getItem(STORAGE_KEY) !== null;
            if (!tieneOverrideManual) {
                setTema(e.matches ? 'dark' : 'light');
            }
        };

        mq.addEventListener('change', handler);
        return () => { mq.removeEventListener('change', handler); };
    }, []);

    const toggleTema = useCallback(() => {
        setTema((t) => (t === 'light' ? 'dark' : 'light'));
    }, []);

    const setTemaExplicito = useCallback((nuevoTema: Tema) => {
        setTema(nuevoTema);
    }, []);

    const value = useMemo<ThemeContextValue>(
        () => ({ tema, toggleTema, setTemaExplicito, esDark: tema === 'dark' }),
        [tema, toggleTema, setTemaExplicito]
    );

    return (
        // <ThemeContext.Provider
        //     value={{ tema, toggleTema, setTemaExplicito, esDark: tema === 'dark' }}
        // >
        //     {children}
        // </ThemeContext.Provider>
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};