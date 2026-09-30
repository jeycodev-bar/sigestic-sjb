// web/src/features/dashboard/components/GraficaTendencia.tsx
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import type { TicketsPorMes } from '../api/dashboard.api';

/**
 * Antes era un LineChart con azul genérico (#3b82f6), sin relación con la
 * identidad de marca del resto del sistema. Es la única gráfica que
 * representa el pulso general de toda la mesa de ayuda — la que más
 * merece llevar el color de marca — así que pasa a AreaChart con
 * degradado dorado (patrón estándar de "hero trend chart": Stripe,
 * Vercel, Linear). El resto de gráficas categóricas se queda en su
 * paleta genérica: no todo debe ser dorado, o pierde jerarquía.
 */
export const GraficaTendencia = ({ data }: { data: TicketsPorMes[] }) => {
    const c = useChartColors();

    return (
        <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <defs>
                    <linearGradient id="tendenciaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={c.brand} stopOpacity={0.28} />
                        <stop offset="100%" stopColor={c.brand} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    formatter={(v) => [v ?? 0, 'tickets creados']}
                    labelFormatter={(label) => `Mes: ${label}`}
                />
                <Area
                    type="monotone"
                    dataKey="cantidad"
                    stroke={c.brand}
                    strokeWidth={2.5}
                    fill="url(#tendenciaFill)"
                    dot={{ r: 3.5, fill: c.brand, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
};