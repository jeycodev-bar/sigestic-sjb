// web/src/features/dashboard/components/GraficaEstado.tsx
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { COLORES_ESTADO, ETIQUETA_ESTADO } from '../constants';
import type { TicketsPorEstado } from '../../../types';

export const GraficaEstado = ({ data, altura }: { data: TicketsPorEstado[]; altura: number }) => {
    const c = useChartColors();

    return (
        <ResponsiveContainer width="100%" height={altura}>
            <PieChart>
                <Pie data={data} dataKey="cantidad" nameKey="estado" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={2}>
                    {data.map((e) => (
                        <Cell key={e.estado} fill={COLORES_ESTADO[e.estado] ?? '#94a3b8'} />
                    ))}
                </Pie>
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    formatter={(v, name) => [`${v ?? 0} tickets`, ETIQUETA_ESTADO[String(name)] ?? String(name)]}
                />
                <Legend
                    iconSize={8}
                    iconType="circle"
                    formatter={(value) => <span style={{ fontSize: 11, color: c.axisText }}>{ETIQUETA_ESTADO[value] ?? value}</span>}
                />
            </PieChart>
        </ResponsiveContainer>
    );
};