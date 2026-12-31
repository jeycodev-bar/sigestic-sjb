import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { Impacto, TipoTicket, Urgencia } from '@sigetic/contratos';
import { ModalShell } from '../../../components/ui/ModalShell';
import { useServicios } from '../../catalogos/hooks/useCatalogos';
import { useClasificarTicket } from '../hooks/useTickets';
import type { Ticket } from '../api/tickets.api';
import { OPCIONES_IMPACTO, OPCIONES_URGENCIA } from '../utils/clasificacion';

const campo = 'mt-1 block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm';

interface Props {
    ticket: Ticket;
    onClose: () => void;
}

export const ReclasificarTicketModal = ({ ticket, onClose }: Props) => {
    const clasificar = useClasificarTicket();
    const [tipo, setTipo] = useState<TipoTicket>(ticket.tipo);
    const [impacto, setImpacto] = useState<Impacto | ''>(ticket.impacto ?? '');
    const [urgencia, setUrgencia] = useState<Urgencia | ''>(ticket.urgencia ?? '');
    const [motivo, setMotivo] = useState('');
    const [servicioId, setServicioId] = useState(ticket.servicio_id ?? '');
    const { data: servicios = [] } = useServicios();
    // Un servicio desactivado no puede volver a elegirse
    const servicioValido = servicios.some((s) => s.id === servicioId);

    const completo = motivo.trim().length >= 10 && (tipo === 'SOLICITUD' ? servicioValido : impacto !== '' && urgencia !== '');

    const guardar = () => {
        clasificar.mutate(
            {
                id: ticket.id,
                tipo,
                motivo,
                ...(tipo === 'SOLICITUD' && { servicio_id: servicioId }),
                ...(tipo === 'INCIDENTE' && impacto && { impacto }),
                ...(tipo === 'INCIDENTE' && urgencia && { urgencia }),
            },
            { onSuccess: onClose }
        );
    };

    return (
        <ModalShell isOpen onClose={onClose} titulo="Reclasificar ticket" icono={SlidersHorizontal}>
            <div className="p-5 space-y-4 text-sm text-text-main">
                <label className="block">
                    Tipo
                    <select value={tipo} onChange={(e) => { setTipo(e.target.value as TipoTicket); }} className={campo}>
                        <option value="INCIDENTE">Incidente</option>
                        <option value="SOLICITUD">Solicitud</option>
                    </select>
                </label>

                {tipo === 'INCIDENTE' && (
                    <>
                        <label className="block">
                            ¿A quién afecta?
                            <select value={impacto} onChange={(e) => { setImpacto(e.target.value as Impacto); }} className={campo}>
                                <option value="">Seleccione...</option>
                                {OPCIONES_IMPACTO.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                            </select>
                        </label>
                        <label className="block">
                            ¿Cuánto afecta al trabajo?
                            <select value={urgencia} onChange={(e) => { setUrgencia(e.target.value as Urgencia); }} className={campo}>
                                <option value="">Seleccione...</option>
                                {OPCIONES_URGENCIA.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                            </select>
                        </label>
                    </>
                )}

                {tipo === 'SOLICITUD' && (
                    <label className="block">
                        Servicio
                        <select value={servicioValido ? servicioId : ''} onChange={(e) => { setServicioId(e.target.value); }} className={campo}>
                            <option value="">Seleccione...</option>
                            {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                        </select>
                    </label>
                )}

                <label className="block">
                    Motivo del cambio
                    <textarea value={motivo} onChange={(e) => { setMotivo(e.target.value); }} rows={3} maxLength={500} className={campo} />
                </label>

                {clasificar.isError && <p className="text-xs text-red-500">No se pudo reclasificar el ticket.</p>}

                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="rounded-md border border-ui-border px-4 py-2">
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={guardar}
                        disabled={!completo || clasificar.isPending}
                        className="rounded-md bg-brand-primary px-4 py-2 font-medium text-white disabled:opacity-60"
                    >
                        Guardar
                    </button>
                </div>
            </div>
        </ModalShell>
    );
};
