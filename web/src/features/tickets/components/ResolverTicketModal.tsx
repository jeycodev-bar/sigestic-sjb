// web/src/features/tickets/components/ResolverTicketModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useResolverTicket } from '../hooks/useTickets';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import type { Ticket } from '../api/tickets.api';

const MAX_SOLUCION = 2000;

const resolverSchema = z.object({
    solucion_aplicada: z
        .string()
        .min(10, 'Detalla la solución (mínimo 10 caracteres)')
        .max(MAX_SOLUCION, `Máximo ${MAX_SOLUCION} caracteres`),
});

type ResolverFormInputs = z.infer<typeof resolverSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
}

export const ResolverTicketModal = ({ isOpen, onClose, ticket }: Props) => {
    const resolverTicket = useResolverTicket();

    const { register, handleSubmit, control, formState: { errors }, reset } =
        useForm<ResolverFormInputs>({
            resolver: zodResolver(resolverSchema),
            defaultValues: { solucion_aplicada: '' },
        });

    const solucionActual = useWatch({ control, name: 'solucion_aplicada' });

    const handleClose = () => { reset(); onClose(); };

    if (!ticket) return null;

    const onSubmit = (data: ResolverFormInputs) => {
        resolverTicket.mutate(
            { id: ticket.id, solucion_aplicada: data.solucion_aplicada },
            {
                onSuccess: () => {
                    toast.success('Ticket resuelto', { description: ticket.numero_ticket });
                    handleClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo="Resolver Ticket" icono={CheckCircle2} maxWidth="max-w-lg">
            <div className="p-5 space-y-5">
                {/* Contexto del ticket — visible durante toda la resolución para que
                    el técnico no pierda de vista cuál incidencia está atendiendo */}
                <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
                    <p className="text-xs font-mono text-brand-primary mb-1">{ticket.numero_ticket}</p>
                    <p className="text-sm font-semibold text-text-main">{ticket.titulo}</p>
                    <p className="text-xs text-text-muted mt-1.5 line-clamp-3 whitespace-pre-wrap">
                        {ticket.descripcion}
                    </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="flex items-start gap-2.5 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                        <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-700 dark:text-blue-400">
                            El tiempo de atención se calculará automáticamente descontando los períodos en espera registrados.
                        </p>
                    </div>

                    <CampoTextoConContador
                        id="solucion_aplicada"
                        label="Solución aplicada"
                        requerido
                        maxLength={MAX_SOLUCION}
                        valorActual={solucionActual}
                        error={errors.solucion_aplicada?.message}
                        rows={5}
                        placeholder="Describe detalladamente qué acciones realizaste para solucionar el problema..."
                        registration={register('solucion_aplicada')}
                    />

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={resolverTicket.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={resolverTicket.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md shadow-sm hover:brightness-110 transition-all duration-300 disabled:opacity-70"
                        >
                            {resolverTicket.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Confirmar resolución
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};