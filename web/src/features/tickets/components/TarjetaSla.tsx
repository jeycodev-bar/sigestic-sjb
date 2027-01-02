import type { EstadoSla, RelojSla } from '@sigetic/contratos';
import { Timer } from 'lucide-react';
import { formatearFechaHora } from '../../../utils/formato.util';

const ESTADO: Record<EstadoSla, { texto: string; clase: string }> = {
    EN_CURSO: { texto: 'En plazo', clase: 'text-text-main' },
    VENCIDO: { texto: 'Vencido', clase: 'text-red-600 font-semibold' },
    PAUSADO: { texto: 'En pausa', clase: 'text-text-muted' },
    CUMPLIDO: { texto: 'Cumplido', clase: 'text-emerald-600' },
    INCUMPLIDO: { texto: 'Incumplido', clase: 'text-red-600 font-semibold' },
    ANULADO: { texto: 'No aplica', clase: 'text-text-muted' },
};

const duracion = (min: number) => (min < 60 ? `${String(min)} min` : `${String(+(min / 60).toFixed(1))} h`);

export const TarjetaSla = ({ relojes }: { relojes: RelojSla[] }) => {
    if (relojes.length === 0) return null;
    return (
        <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
                <Timer className="h-5 w-5 text-text-muted" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-text-main">Plazos de atención (horas hábiles)</h2>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
                {relojes.map((r) => (
                    <div key={r.metrica} className="rounded-lg bg-surface-muted p-3 text-sm">
                        <dt className="text-xs text-text-muted">
                            {r.metrica === 'RESPUESTA' ? 'Primera respuesta' : 'Resolución'} · {duracion(r.objetivo_min)}
                        </dt>
                        <dd className={ESTADO[r.estado].clase}>{ESTADO[r.estado].texto}</dd>
                        {(r.estado === 'EN_CURSO' || r.estado === 'VENCIDO') && r.vence_en && (
                            <dd className="text-xs text-text-muted">Vence: {formatearFechaHora(r.vence_en)}</dd>
                        )}
                    </div>
                ))}
            </dl>
        </div>
    );
};
