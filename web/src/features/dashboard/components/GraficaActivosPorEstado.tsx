// web/src/features/dashboard/components/GraficaActivosPorEstado.tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Rectangle, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { COLORES_ACTIVO, ETIQUETA_ACTIVO } from '../constants';
import { campoDePayload, esEstadoActivo } from '../lib/payloadGuards';
import { EmptyChart } from './EmptyChart';
import type { ActivosPorEstado } from '../api/dashboard.api';

export const GraficaActivosPorEstado = ({ data }: { data: ActivosPorEstado[] }) => {
    const c = useChartColors();
    if (data.length === 0) return <EmptyChart mensaje="No hay activos registrados" />;

    const dataConEtiqueta = data.map((e) => ({ ...e, estadoLabel: ETIQUETA_ACTIVO[e.estado] }));

    return (
        <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dataConEtiqueta} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
                <XAxis dataKey="estadoLabel" tick={{ fontSize: 11, fill: c.axisText }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: c.axisText }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    cursor={{ fill: c.cursorFill }}
                    formatter={(v) => [v ?? 0, 'equipos']}
                />
                <Bar
                    dataKey="cantidad"
                    radius={[4, 4, 0, 0]}
                    shape={(props) => {
                        const estado = campoDePayload(props.payload, 'estado');
                        const color = estado && esEstadoActivo(estado) ? COLORES_ACTIVO[estado] : '#94a3b8';
                        return <Rectangle {...props} fill={color} />;
                    }}
                />
            </BarChart>
        </ResponsiveContainer>
    );
};