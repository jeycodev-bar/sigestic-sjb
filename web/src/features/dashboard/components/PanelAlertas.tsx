// web/src/features/dashboard/components/PanelAlertas.tsx
import { Bell, XCircle, AlertTriangle, Info } from 'lucide-react';
import type { AlertaOperativa } from '../api/dashboard.api';

const ALERTA_CONFIG = {
    critico: { icon: XCircle, className: 'bg-rose-500/5 border-rose-500/20 text-rose-700 dark:text-rose-400' },
    advertencia: { icon: AlertTriangle, className: 'bg-amber-500/5 border-amber-500/20 text-amber-700 dark:text-amber-400' },
    info: { icon: Info, className: 'bg-blue-500/5 border-blue-500/20 text-blue-700 dark:text-blue-400' },
} as const;

export const PanelAlertas = ({ alertas }: { alertas: AlertaOperativa[] }) => (
    <div className="space-y-2">
        <div className="flex items-center gap-1.5 mb-2">
            <Bell className="h-3.5 w-3.5 text-text-muted" />
            <h2 className="text-xs font-semibold text-text-muted tracking-wide">
                Alertas operativas que requieren atención inmediata
            </h2>
        </div>
        {alertas.map((alerta, i) => {
            const conf = ALERTA_CONFIG[alerta.tipo];
            const Icon = conf.icon;
            return (
                <div
                    key={i}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border-double border-2
                    ${conf.className}`}>
                    <Icon className="h-6 w-6 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{alerta.titulo}</p>
                        <p className="text-xs mt-0.5 opacity-80">{alerta.detalle}</p>
                    </div>
                    <span className="flex-shrink-0 text-xl font-bold tabular-nums">{alerta.cantidad}</span>
                </div>
            );
        })}
    </div>
);