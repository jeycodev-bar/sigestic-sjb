// web/src/features/dashboard/components/GraficaPrioridad.tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Rectangle, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { COLORES_PRIORIDAD } from '../constants';
import { campoDePayload, esPrioridad } from '../lib/payloadGuards';
import { EmptyChart } from './EmptyChart';
import type { TicketsPorPrioridad } from '../api/dashboard.api';

export const GraficaPrioridad = ({ data }: { data: TicketsPorPrioridad[] }) => {
    const c = useChartColors();
    if (data.length === 0) return <EmptyChart mensaje="Sin datos" />;

    return (
        <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
                <XAxis dataKey="prioridad" tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    cursor={{ fill: c.cursorFill }}
                    formatter={(v) => [v ?? 0, 'tickets']}
                />
                <Bar
                    dataKey="cantidad"
                    radius={[4, 4, 0, 0]}
                    shape={(props) => {
                        const prioridad = campoDePayload(props.payload, 'prioridad');
                        const color = prioridad && esPrioridad(prioridad) ? COLORES_PRIORIDAD[prioridad] : '#94a3b8';
                        return <Rectangle {...props} fill={color} />;
                    }}
                />
            </BarChart>
        </ResponsiveContainer>
    );
};