// web/src/features/tickets/components/EvaluarTicketModal.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, X, Star } from 'lucide-react';
import { useCerrarTicket } from '../hooks/useTickets';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticketId: string;
}

export const EvaluarTicketModal = ({ isOpen, onClose, ticketId }: Props) => {
    const cerrarTicket = useCerrarTicket();
    const [calificacion, setCalificacion] = useState(0);
    const [hover, setHover] = useState(0);

    const { register, handleSubmit, reset } = useForm<{ comentario: string }>();

    if (!isOpen) return null;

    const onSubmit = (data: { comentario: string }) => {
        if (calificacion === 0) return; // Validación simple

        cerrarTicket.mutate({
            id: ticketId,
            calificacion,
            comentario: data.comentario
        }, {
            onSuccess: () => {
                reset();
                setCalificacion(0);
                onClose();
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden p-6 text-center">
                <div className="flex justify-end mb-2">
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">¡Ticket Resuelto!</h3>
                <p className="text-sm text-gray-500 mb-6">Por favor, califica el servicio brindado por nuestro equipo de soporte.</p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Sistema de Estrellas */}
                    <div className="flex justify-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                type="button"
                                key={star}
                                className={`${star <= (hover || calificacion) ? 'text-yellow-400' : 'text-gray-300'} hover:scale-110 transition-transform`}
                                onClick={() => setCalificacion(star)}
                                onMouseEnter={() => setHover(star)}
                                onMouseLeave={() => setHover(0)}
                            >
                                <Star className="w-10 h-10 fill-current" />
                            </button>
                        ))}
                    </div>
                    {calificacion === 0 && <p className="text-xs text-red-500">Selecciona una calificación</p>}

                    <div>
                        <textarea
                            {...register('comentario')}
                            rows={3}
                            placeholder="Comentarios adicionales (Opcional)..."
                            className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={cerrarTicket.isPending || calificacion === 0}
                        className="w-full flex justify-center items-center px-4 py-2 font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                    >
                        {cerrarTicket.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : null}
                        Enviar Evaluación y Cerrar
                    </button>
                </form>
            </div>
        </div>
    );
};