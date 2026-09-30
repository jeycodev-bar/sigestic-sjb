// web/src/features/tickets/components/AsignarTecnicoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAsignarTecnico } from '../hooks/useTickets';
import { useTecnicos } from '../../catalogos/hooks/useCatalogos';
import { ModalShell } from '../../../components/ui/ModalShell';
import type { Ticket } from '../api/tickets.api';

const schema = z.object({ tecnico_id: z.string().min(1, 'Selecciona un técnico') });
type FormValues = z.infer<typeof schema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
    modo: 'asignar' | 'reasignar';
}

export const AsignarTecnicoModal = ({ isOpen, onClose, ticket, modo }: Props) => {
    const asignar = useAsignarTecnico();
    const { data: tecnicos = [] } = useTecnicos(isOpen);
    const { register, handleSubmit, formState: { errors }, reset } = useForm<FormValues>({ resolver: zodResolver(schema) });

    if (!ticket) return null;

    const onSubmit = (data: FormValues) => {
        const tecnico = tecnicos.find((t) => t.id === data.tecnico_id);
        asignar.mutate({ id: ticket.id, tecnico_id: data.tecnico_id },
            {
                onSuccess: () => {
                    toast.success(modo === 'reasignar' ? 'Técnico reasignado' : 'Técnico asignado', { description: tecnico?.nombre });
                    reset();
                    onClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={onClose} titulo={modo === 'reasignar' ? 'Reasignar Técnico' : 'Asignar Técnico'} icono={UserCheck}>
            <div className="p-5">
                <div className="mb-4 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                    <p className="text-xs font-mono text-blue-600 dark:text-blue-400 mb-0.5">{ticket.numero_ticket}</p>
                    <p className="text-sm font-medium text-text-main line-clamp-2">{ticket.titulo}</p>
                    {ticket.tecnico && <p className="text-xs text-text-muted mt-1">Actualmente: {ticket.tecnico.nombre}</p>}
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label htmlFor="ticket-asignar-tecnico" className="block text-sm font-medium text-text-muted mb-1">
                            Técnico <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="ticket-asignar-tecnico"
                            {...register('tecnico_id')}
                            className={`block w-full rounded-md border ${errors.tecnico_id ? 'border-red-500' : 'border-ui-border'
                                } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary`}
                        >
                            <option value="">Seleccionar técnico...</option>
                            {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                        </select>
                        {errors.tecnico_id && <p className="mt-1 text-xs text-red-500">{errors.tecnico_id.message}</p>}
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={asignar.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={asignar.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-brand-primary rounded-md shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 disabled:opacity-70"
                        >
                            {asignar.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            {modo === 'reasignar' ? 'Reasignar' : 'Asignar'}
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};