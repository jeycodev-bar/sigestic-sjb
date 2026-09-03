// web/src/components/ui/CampoTextoConContador.tsx
import type { UseFormRegisterReturn } from 'react-hook-form';

interface Props {
    id?: string;
    label: string;
    requerido?: boolean;
    maxLength: number;
    valorActual: string;
    error?: string;
    rows?: number;
    placeholder?: string;
    // Spread directo de {...register('campo')} — evitamos el forwardRef
    // manual porque register() ya trae su propio ref, y mezclarlo con un
    // forwardRef propio agrega complejidad sin beneficio real acá.
    registration: UseFormRegisterReturn;
}

/**
 * Textarea con contador de caracteres en vivo — límite reforzado en dos
 * capas: `maxLength` nativo del navegador (no deja tipear de más) + el
 * conteo visual que cambia de color según cuán cerca está del límite.
 * El límite real de validación sigue siendo el del schema de zod; este
 * componente es solo la capa de UX, no reemplaza la validación.
 */
export const CampoTextoConContador = ({
    id, label, requerido, maxLength, valorActual, error, rows = 3, placeholder, registration,
}: Props) => {
    const restante = maxLength - valorActual.length;
    const critico = restante <= Math.min(20, Math.round(maxLength * 0.1));
    const excedido = restante < 0;

    return (
        <div>
            <div className="flex items-center justify-between mb-1">
                <label htmlFor={id} className="block text-sm font-medium text-text-muted">
                    {label} {requerido && <span className="text-red-500">*</span>}
                </label>
                <span
                    className={`text-xs tabular-nums ${excedido ? 'text-red-500 font-semibold' : critico ? 'text-amber-600 dark:text-amber-400' : 'text-text-placeholder'
                        }`}
                >
                    {valorActual.length}/{maxLength}
                </span>
            </div>
            <textarea
                id={id}
                rows={rows}
                maxLength={maxLength}
                placeholder={placeholder}
                {...registration}
                className={`block w-full rounded-md border ${error ? 'border-red-500' : 'border-ui-border'
                    } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary resize-none transition-colors`}
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
};