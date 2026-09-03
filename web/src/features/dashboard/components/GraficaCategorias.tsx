// web/src/features/dashboard/components/GraficaCategorias.tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { PALETA_GENERICA } from '../constants';
import { EmptyChart } from './EmptyChart';
import type { TicketsPorCategoria } from '../../../types';

export const GraficaCategorias = ({ data }: { data: TicketsPorCategoria[] }) => {
    const c = useChartColors();
    if (data.length === 0) return <EmptyChart mensaje="Sin datos" />;

    return (
        <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="categoria" width={120} tick={{ fontSize: 11, fill: c.axisText }} axisLine={false} tickLine={false} />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    cursor={{ fill: c.cursorFill }}
                    formatter={(v) => [v ?? 0, 'tickets']}
                />
                <Bar dataKey="cantidad" radius={[0, 4, 4, 0]}>
                    {data.map((_, i) => (
                        <Cell key={i} fill={PALETA_GENERICA[i % PALETA_GENERICA.length] ?? '#3b82f6'} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
};