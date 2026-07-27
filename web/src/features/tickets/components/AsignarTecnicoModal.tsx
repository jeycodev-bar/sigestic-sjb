// web/src/features/tickets/components/AsignarTecnicoModal.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, UserCheck } from 'lucide-react';
import { useAsignarTecnico } from '../hooks/useTickets';
import { useTecnicos } from '../../catalogos/hooks/useCatalogos';
import type { Ticket } from '../../../types';

const schema = z.object({
    tecnico_id: z.string().min(1, 'Selecciona un técnico'),
});

type FormValues = z.infer<typeof schema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
}

export const AsignarTecnicoModal = ({ isOpen, onClose, ticket }: Props) => {
    const asignar = useAsignarTecnico(ticket?.id ?? '');
    const { data: tecnicos = [] } = useTecnicos();

    const { register, handleSubmit, formState: { errors }, reset } =
        useForm<FormValues>({ resolver: zodResolver(schema) });

    if (!isOpen || !ticket) return null;

    const onSubmit = (data: FormValues) => {
        asignar.mutate(
            { id: ticket.id, tecnico_id: data.tecnico_id },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="flex items-center gap-2 p-5 border-b">
                    <UserCheck className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">
                        Asignar Técnico
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5">
                    {/* Info del ticket */}
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-xs font-mono text-blue-600 mb-0.5">
                            {ticket.numero_ticket}
                        </p>
                        <p className="text-sm font-medium text-gray-900 line-clamp-2">
                            {ticket.titulo}
                        </p>
                        {ticket.tecnico && (
                            <p className="text-xs text-gray-500 mt-1">
                                Actualmente: {ticket.tecnico.nombre}
                            </p>
                        )}
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Técnico <span className="text-red-500">*</span>
                            </label>
                            <select
                                {...register('tecnico_id')}
                                className={`block w-full rounded-md border ${errors.tecnico_id ? 'border-red-500' : 'border-gray-300'
                                    } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500`}
                            >
                                <option value="">Seleccionar técnico...</option>
                                {tecnicos.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.nombre}
                                    </option>
                                ))}
                            </select>
                            {errors.tecnico_id && (
                                <p className="mt-1 text-xs text-red-500">
                                    {errors.tecnico_id.message}
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-2 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={asignar.isPending}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={asignar.isPending}
                                className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70"
                            >
                                {asignar.isPending && (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                )}
                                Asignar
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};