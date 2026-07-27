// web/src/features/tickets/components/CambiarEstadoModal.tsx
import { useState } from 'react';
import { Loader2, X, Clock, XCircle } from 'lucide-react';
import { usePonerEnEspera, useCancelarTicket } from '../hooks/useTickets';
import type { Ticket } from '../../../types';

type Accion = 'espera' | 'cancelar';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
    accion: Accion;
}

const CONFIG: Record<Accion, {
    titulo: string;
    placeholder: string;
    label: string;
    icon: typeof Clock;
    btnClass: string;
}> = {
    espera: {
        titulo: 'Poner en Espera',
        placeholder: 'Ej: Esperando llegada de repuesto, esperando respuesta del usuario...',
        label: 'Motivo del bloqueo',
        icon: Clock,
        btnClass: 'bg-amber-500 hover:bg-amber-600',
    },
    cancelar: {
        titulo: 'Cancelar Ticket',
        placeholder: 'Explica por qué se cancela este ticket...',
        label: 'Motivo de cancelación',
        icon: XCircle,
        btnClass: 'bg-red-600 hover:bg-red-700',
    },
};

export const CambiarEstadoModal = ({ isOpen, onClose, ticket, accion }: Props) => {
    const [motivo, setMotivo] = useState('');

    const enEspera = usePonerEnEspera(ticket?.id ?? '');
    const cancelar = useCancelarTicket(ticket?.id ?? '');

    const mutation = accion === 'espera' ? enEspera : cancelar;
    const conf = CONFIG[accion];
    const Icon = conf.icon;

    if (!isOpen || !ticket) return null;

    const handleConfirmar = () => {
        if (!motivo.trim()) return;

        mutation.mutate(
            { id: ticket.id, motivo: motivo.trim() },
            {
                onSuccess: () => {
                    setMotivo('');
                    onClose();
                },
            }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex items-center gap-2 p-5 border-b">
                    <Icon className="h-5 w-5 text-gray-600" />
                    <h3 className="text-lg font-semibold text-gray-900">{conf.titulo}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-xs font-mono text-blue-600 mb-0.5">
                            {ticket.numero_ticket}
                        </p>
                        <p className="text-sm text-gray-800 line-clamp-2">{ticket.titulo}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {conf.label} <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                            rows={3}
                            placeholder={conf.placeholder}
                            className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                        {motivo.trim().length === 0 && motivo.length > 0 && (
                            <p className="mt-1 text-xs text-red-500">
                                El motivo no puede estar vacío
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={mutation.isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmar}
                            disabled={!motivo.trim() || mutation.isPending}
                            className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md disabled:opacity-70 transition-colors ${conf.btnClass}`}
                        >
                            {mutation.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};