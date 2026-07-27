//web/src/components/ui/InputBusqueda.tsx
import { useRef } from 'react';
import { Search, X } from 'lucide-react';

interface InputBusquedaProps {
    value: string;
    onChange: (value: string) => void;
    onBuscar: () => void;
    // Callback opcional — se llama cuando el usuario limpia con X o Escape.
    // Si no se pasa, la X solo borra el texto (comportamiento mínimo correcto).
    // El módulo que usa este componente decide qué hacer: petición, reset, etc.
    onClear?: () => void;
    placeholder?: string;
    ariaLabel?: string;
    className?: string;
}

export const InputBusqueda = ({
    value,
    onChange,
    onBuscar,
    onClear,
    placeholder = 'Buscar...',
    ariaLabel = 'Campo de búsqueda',
    className = '',
}: InputBusquedaProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleLimpiar = () => {
        onChange('');
        inputRef.current?.focus();
        // Delega la decisión al módulo padre — el componente no sabe qué hacer
        onClear?.();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') onBuscar();
        if (e.key === 'Escape') {
            handleLimpiar();
            inputRef.current?.blur();
        }
    };

    return (
        <label
            className={`
                flex flex-1 min-w-56 items-center gap-2.5
                rounded-xl border border-slate-300 bg-white
                px-3.5 py-2.5 transition-colors cursor-text
                focus-within:border-blue-500 focus-within:ring-4
                focus-within:ring-blue-100
                ${className}
            `}
        >
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />

            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                aria-label={ariaLabel}
            />

            {value.length > 0 && (
                <button
                    type="button"
                    onClick={handleLimpiar}
                    aria-label="Limpiar búsqueda"
                    className="
                        flex items-center justify-center
                        h-5 w-5 rounded-full shrink-0
                        text-slate-400 hover:text-slate-700
                        hover:bg-slate-100 transition-colors
                        focus-visible:outline focus-visible:outline-2
                        focus-visible:outline-blue-500
                    "
                >
                    <X className="h-3.5 w-3.5" aria-hidden />
                </button>
            )}
        </label>
    );
};