// web/src/features/dashboard/components/PanelMantenimientos.tsx
import { Calendar } from 'lucide-react';
import { formatearFechaCorta } from '../../../utils/formato.util';
import type { MantenimientoProximo } from '../api/dashboard.api';

interface Props {
    mantenimientos: MantenimientoProximo[];
    soloMios: boolean;
}

export const PanelMantenimientos = ({ mantenimientos, soloMios }: Props) => (
    <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
        <div className="flex items-start justify-between gap-2 px-5 py-4 border-b border-ui-divider">
            <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-brand-primary" />
                <div>
                    <h3 className="text-sm font-semibold text-text-main">Mantenimientos próximos</h3>
                    <p className="text-xs text-text-muted mt-0.5">
                        {soloMios
                            ? 'Mantenimientos asignados a ti en los próximos 7 días'
                            : 'Todos los mantenimientos programados en los próximos 7 días'}
                    </p>
                </div>
            </div>
            <span className="text-xs font-medium text-text-muted bg-surface-muted px-2 py-0.5 rounded-full flex-shrink-0">
                Próximos 7 días
            </span>
        </div>
        <div className="divide-y divide-ui-divider">
            {mantenimientos.map((m) => (
                <div key={m.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className={`
                        h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold
                        ${m.diasRestantes === 0
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            : m.diasRestantes <= 2
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }
                    `}>
                        {m.diasRestantes === 0 ? 'Hoy' : `${m.diasRestantes}d`}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text-main truncate">{m.equipo}</p>
                        <p className="text-xs text-text-muted truncate">{m.descripcion}</p>
                        <p className="text-xs text-text-muted mt-0.5">Técnico: {m.tecnico}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                        <p className="text-xs font-medium text-text-muted">{formatearFechaCorta(m.fechaProgramada)}</p>
                        {m.diasRestantes === 0 && (
                            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-0.5">¡Programado para hoy!</p>
                        )}
                    </div>
                </div>
            ))}
        </div>
    </div>
);