// web/src/features/dashboard/components/GraficaEstado.tsx
import { PieChart, Pie, Sector, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useChartColors } from '../hooks/useChartColors';
import { COLORES_ESTADO, ETIQUETA_ESTADO } from '../constants';
import { campoDePayload, esEstadoTicket } from '../lib/payloadGuards';
import type { TicketsPorEstado } from '../api/dashboard.api';

function etiquetaEstado(valor: unknown): string {
    const clave = String(valor);
    return esEstadoTicket(clave) ? ETIQUETA_ESTADO[clave] : clave;
}

export const GraficaEstado = ({ data, altura }: { data: TicketsPorEstado[]; altura: number }) => {
    const c = useChartColors();

    return (
        <ResponsiveContainer width="100%" height={altura}>
            <PieChart>
                <Pie
                    data={data}
                    dataKey="cantidad"
                    nameKey="estado"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={2}
                    shape={(props) => {
                        const estado = campoDePayload(props.payload, 'estado');
                        const color = estado && esEstadoTicket(estado) ? COLORES_ESTADO[estado] : '#94a3b8';
                        return <Sector {...props} fill={color} />;
                    }}
                />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', backgroundColor: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, fontSize: 13 }}
                    formatter={(v, name) => [`${String(v ?? 0)} tickets`, etiquetaEstado(name)]}
                />
                <Legend
                    iconSize={8}
                    iconType="circle"
                    formatter={(value) => <span style={{ fontSize: 11, color: c.axisText }}>{etiquetaEstado(value)}</span>}
                />
            </PieChart>
        </ResponsiveContainer>
    );
};