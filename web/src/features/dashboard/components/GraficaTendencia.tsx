// web/src/features/dashboard/components/GraficaTendencia.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import type { TicketsPorMes } from '../../../types';

export const GraficaTendencia = ({ data }: { data: TicketsPorMes[] }) => {
    const c = useChartColors();

    return (
        <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    formatter={(v) => [v ?? 0, 'tickets creados']}
                    labelFormatter={(label) => `Mes: ${label}`}
                />
                <Line type="monotone" dataKey="cantidad" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 6 }} />
            </LineChart>
        </ResponsiveContainer>
    );
};