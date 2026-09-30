// web/src/features/dashboard/components/GraficaCategorias.tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Rectangle, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { PALETA_GENERICA } from '../constants';
import { EmptyChart } from './EmptyChart';
import type { TicketsPorCategoria } from '../api/dashboard.api';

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
                <Bar
                    dataKey="cantidad"
                    radius={[0, 4, 4, 0]}
                    shape={(props) => <Rectangle {...props} fill={PALETA_GENERICA[props.index % PALETA_GENERICA.length] ?? '#3b82f6'} />}
                />
            </BarChart>
        </ResponsiveContainer>
    );
};