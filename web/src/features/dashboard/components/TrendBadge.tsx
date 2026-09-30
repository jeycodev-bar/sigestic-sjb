// web/src/features/dashboard/components/TrendBadge.tsx
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * Calcula la variación real entre los dos últimos puntos de tendenciaMeses
 * — no es un dato inventado, sale del mismo arreglo que ya alimenta
 * GraficaTendencia. Se muestra junto al título de esa tarjeta para dar
 * contexto de "¿subió o bajó respecto al mes anterior?", no solo la forma
 * de la curva. Sin datos de comparación válidos (menos de 2 meses, o el
 * mes anterior en 0), no se renderiza nada — mejor ausente que engañoso.
 */
interface TrendBadgeProps {
    data: { cantidad: number }[];
}

export const TrendBadge = ({ data }: TrendBadgeProps) => {
    if (data.length < 2) return null;

    const actual = data[data.length - 1].cantidad;
    const anterior = data[data.length - 2].cantidad;
    if (anterior === 0) return null;

    const variacion = ((actual - anterior) / anterior) * 100;
    const esNeutro = Math.abs(variacion) < 1;
    const esPositivo = variacion > 0;
    const Icon = esNeutro ? Minus : esPositivo ? TrendingUp : TrendingDown;

    // Más tickets creados no es "bueno" ni "malo" por sí solo (puede ser
    // una campaña de soporte proactivo o un incidente masivo) — se
    // mantiene en tono neutro salvo un salto pronunciado (+25%), que sí
    // amerita mirar de cerca.
    const tone = !esNeutro && esPositivo && variacion > 25
        ? 'text-rose-700 dark:text-rose-400 bg-rose-500/10'
        : 'text-text-muted bg-surface-muted';

    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>
            <Icon className="h-3 w-3" aria-hidden />
            {esNeutro ? 'Sin cambios' : `${esPositivo ? '+' : ''}${variacion.toFixed(0)}% vs. mes anterior`}
        </span>
    );
};