// web/src/context/ThemeContext.tsx
import { createContext, useContext, useEffect, useState } from 'react';

// ── Tipos ─────────────────────────────────────────────────────────────────────
type Tema = 'light' | 'dark';

interface ThemeContextValue {
    tema: Tema;
    toggleTema: () => void;
    esDark: boolean;
}

const STORAGE_KEY = 'sigetic-tema' as const;

// El contexto es PRIVADO al módulo — nunca se exporta directamente.
// El único contrato público es el hook useTheme y el componente ThemeProvider.
const ThemeContext = createContext<ThemeContextValue | null>(null);

// ── Hook — se exporta desde aquí mismo ───────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeContextValue => {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
    return ctx;
};

// ── Proveedor ─────────────────────────────────────────────────────────────────
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const [tema, setTema] = useState<Tema>(() => {
        const guardado = localStorage.getItem(STORAGE_KEY) as Tema | null;
        if (guardado === 'light' || guardado === 'dark') return guardado;
        return window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
    });

    useEffect(() => {
        document.documentElement.classList.toggle('dark', tema === 'dark');
        localStorage.setItem(STORAGE_KEY, tema);
    }, [tema]);

    const toggleTema = () => setTema((t) => (t === 'light' ? 'dark' : 'light'));

    return (
        <ThemeContext.Provider value={{ tema, toggleTema, esDark: tema === 'dark' }}>
            {children}
        </ThemeContext.Provider>
    );
};