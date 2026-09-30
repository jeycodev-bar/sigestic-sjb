// web/src/features/tickets/components/EvaluarTicketModal.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useCerrarTicket } from '../hooks/useTickets';
import { ModalShell } from '../../../components/ui/ModalShell';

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

    const handleClose = () => {
        reset();
        setCalificacion(0);
        setHover(0);
        onClose();
    };

    const onSubmit = (data: { comentario: string }) => {
        if (calificacion === 0) return;
        cerrarTicket.mutate(
            { id: ticketId, calificacion, comentario: data.comentario },
            {
                onSuccess: () => { toast.success('¡Gracias por tu evaluación!'); handleClose(); }
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo="" maxWidth="max-w-md">
            <div className="p-6 text-center">
                <h3 className="text-xl font-bold text-text-main mb-2">¡Ticket Resuelto!</h3>
                <p className="text-sm text-text-muted mb-6">Por favor, califica el servicio brindado por nuestro equipo de soporte.</p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex justify-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                type="button"
                                key={star}
                                className={`${star <= (hover || calificacion) ? 'text-yellow-400' : 'text-text-placeholder'} hover:scale-110 transition-transform`}
                                onClick={() => { setCalificacion(star); }}
                                onMouseEnter={() => { setHover(star); }}
                                onMouseLeave={() => { setHover(0); }}
                            >
                                <Star className="w-10 h-10 fill-current" />
                            </button>
                        ))}
                    </div>
                    {calificacion === 0 && <p className="text-xs text-red-500">Selecciona una calificación</p>}

                    <textarea
                        {...register('comentario')}
                        rows={3}
                        placeholder="Comentarios adicionales (Opcional)..."
                        className="w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary"
                    />

                    <button
                        type="submit"
                        disabled={cerrarTicket.isPending || calificacion === 0}
                        className="w-full flex justify-center items-center px-4 py-2 font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-50"
                    >
                        {cerrarTicket.isPending && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                        Enviar Evaluación y Cerrar
                    </button>
                </form>
            </div>
        </ModalShell>
    );
};